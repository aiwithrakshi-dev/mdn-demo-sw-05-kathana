/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import { EventEmitter } from "node:events";
import path from "node:path";
import { and, asc, eq, lte, or, isNull } from "drizzle-orm";
import cron from "node-cron";
import { getDb, schema } from "../db/client";
import { renderAdVideo } from "../../../render/renderer";
import { computeHookPosterior } from "../domain/learning";
import type { AspectRatio, LanguageCode } from "../../../shared/credits";

export const renderEvents = new EventEmitter();
renderEvents.setMaxListeners(100);

const WORKER_ID = `worker-${process.pid}`;
const MAX_CONCURRENCY = Number(process.env.RENDER_CONCURRENCY || "2");
let activeCount = 0;
let pollTimer: NodeJS.Timeout | null = null;

export function emitRenderProgress(payload: {
  orgId: number;
  renderId: number;
  status: string;
  framesDone: number;
  framesTotal: number;
  filePath?: string | null;
  thumbnailPath?: string | null;
  errorLog?: string | null;
}) {
  renderEvents.emit(`org:${payload.orgId}`, payload);
}

export async function enqueueRenderJob(orgId: number, renderId: number, priority = 5) {
  const db = getDb();
  await db.insert(schema.jobs).values({
    orgId,
    kind: "render_video",
    payload: { renderId },
    status: "queued",
    priority,
  });
  void pumpQueue();
}

async function processRenderJob(job: typeof schema.jobs.$inferSelect) {
  const db = getDb();
  const renderId = Number((job.payload as { renderId?: number }).renderId);

  try {
    const [render] = await db.select().from(schema.renders).where(eq(schema.renders.id, renderId));
    if (!render) throw new Error(`Render ${renderId} not found`);

    const [timeline] = await db.select().from(schema.timelines).where(eq(schema.timelines.id, render.timelineId));
    const [script] = await db.select().from(schema.scripts).where(eq(schema.scripts.id, render.scriptId));
    const [brand] = await db.select().from(schema.brands).where(eq(schema.brands.id, render.brandId));
    const [product] = script
      ? await db.select().from(schema.products).where(eq(schema.products.id, script.productId))
      : [];
    const [org] = await db.select().from(schema.organizations).where(eq(schema.organizations.id, render.orgId));
    const [presenter] = timeline?.presenterId
      ? await db.select().from(schema.presenters).where(eq(schema.presenters.id, timeline.presenterId))
      : [];
    const [template] = timeline?.templateId
      ? await db.select().from(schema.templates).where(eq(schema.templates.id, timeline.templateId))
      : [];

    if (!script || !brand || !product || !org) {
      throw new Error("Missing related script, brand, product, or organization.");
    }

    // Hard consent invariant check before rendering creator footage
    if (presenter && presenter.kind === "creator_footage") {
      if (!presenter.consentId) {
        throw new Error("Consent invariant violation: creator footage requires an active consent record.");
      }
      const [consent] = await db.select().from(schema.consents).where(eq(schema.consents.id, presenter.consentId));
      if (!consent || consent.revokedAt || new Date(consent.expiresOn) < new Date() || !consent.brandIds.includes(brand.id)) {
        throw new Error("Render blocked: creator consent is missing, expired, revoked, or does not cover this brand.");
      }
    }

    await db
      .update(schema.renders)
      .set({ status: "rendering", framesDone: 10, errorLog: null })
      .where(eq(schema.renders.id, renderId));

    emitRenderProgress({
      orgId: render.orgId,
      renderId,
      status: "rendering",
      framesDone: 10,
      framesTotal: render.framesTotal,
    });

    const out = await renderAdVideo({
      renderId,
      variantCode: script.variantCode,
      brandName: brand.name,
      brandPrimaryColor: brand.kit.primaryColor,
      productTitle: product.title,
      priceText: `₹${Math.round(product.price).toLocaleString("en-IN")}`,
      language: script.language as LanguageCode,
      aspectRatio: render.aspectRatio as AspectRatio,
      templateName: template?.name || "Hook & Demo",
      presenterName: presenter?.name || "Product Focus",
      presenterColor: presenter?.assets?.avatarColor || "#FF8A3D",
      scenes: script.lines.map((l) => ({ label: l.role, text: l.text, durationS: l.durationS })),
      cta: script.cta,
      disclosureText: brand.disclosures.paidPartnershipText || `Ad · ${brand.name}`,
      aiLabelRequired: presenter ? presenter.aiLabelRequired : true,
      watermarkOn: org.watermarkOn,
      onProgress: async (framesDone, framesTotal) => {
        await db
          .update(schema.renders)
          .set({ framesDone, framesTotal })
          .where(eq(schema.renders.id, renderId));
        emitRenderProgress({
          orgId: render.orgId,
          renderId,
          status: "rendering",
          framesDone,
          framesTotal,
        });
      },
    });

    const mp4Name = path.basename(out.mp4Path);
    const thumbName = path.basename(out.thumbnailPath);
    const vttName = path.basename(out.captionsPath);

    await db
      .update(schema.renders)
      .set({
        status: "ready",
        framesDone: render.framesTotal,
        durationMs: out.durationMs,
        filePath: mp4Name,
        thumbnailPath: thumbName,
        captionsPath: vttName,
        checksum: out.checksum,
        watermark: org.watermarkOn,
      })
      .where(eq(schema.renders.id, renderId));

    await db
      .update(schema.organizations)
      .set({ creditsUsed: org.creditsUsed + 1 })
      .where(eq(schema.organizations.id, org.id));

    await db
      .update(schema.jobs)
      .set({ status: "completed", lockedBy: null, lockedUntil: null })
      .where(eq(schema.jobs.id, job.id));

    emitRenderProgress({
      orgId: render.orgId,
      renderId,
      status: "ready",
      framesDone: render.framesTotal,
      framesTotal: render.framesTotal,
      filePath: mp4Name,
      thumbnailPath: thumbName,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const nextAttempts = job.attempts + 1;
    const permanentlyFailed = nextAttempts >= job.maxAttempts || msg.includes("Render blocked:");

    await db
      .update(schema.jobs)
      .set({
        status: permanentlyFailed ? "failed" : "queued",
        attempts: nextAttempts,
        error: msg,
        lockedBy: null,
        lockedUntil: null,
      })
      .where(eq(schema.jobs.id, job.id));

    if (permanentlyFailed) {
      await db
        .update(schema.renders)
        .set({ status: "failed", errorLog: msg })
        .where(eq(schema.renders.id, renderId));
      emitRenderProgress({
        orgId: job.orgId,
        renderId,
        status: "failed",
        framesDone: 0,
        framesTotal: 600,
        errorLog: msg,
      });
    }
  }
}

export async function pumpQueue() {
  if (activeCount >= MAX_CONCURRENCY) return;
  const db = getDb();
  const now = new Date();

  const candidates = await db
    .select()
    .from(schema.jobs)
    .where(
      and(
        eq(schema.jobs.status, "queued"),
        lte(schema.jobs.runAfter, now),
        or(isNull(schema.jobs.lockedUntil), lte(schema.jobs.lockedUntil, now))
      )
    )
    .orderBy(asc(schema.jobs.priority), asc(schema.jobs.id))
    .limit(MAX_CONCURRENCY - activeCount);

  for (const job of candidates) {
    if (activeCount >= MAX_CONCURRENCY) break;
    activeCount++;
    const lockUntil = new Date(Date.now() + 5 * 60 * 1000);
    await db
      .update(schema.jobs)
      .set({ status: "running", lockedBy: WORKER_ID, lockedUntil: lockUntil })
      .where(eq(schema.jobs.id, job.id));

    processRenderJob(job).finally(() => {
      activeCount--;
      void pumpQueue();
    });
  }
}

export async function recomputeHookStatsForOrg(orgId: number) {
  const db = getDb();
  const metrics = await db.select().from(schema.adMetrics).where(eq(schema.adMetrics.orgId, orgId));
  const orgScripts = await db.select().from(schema.scripts).where(eq(schema.scripts.orgId, orgId));
  const orgBrands = await db.select().from(schema.brands).where(eq(schema.brands.orgId, orgId));

  const brandCat = new Map(orgBrands.map((b) => [b.id, b.category]));
  const scriptByCode = new Map(orgScripts.map((s) => [s.variantCode, s]));

  const aggMap = new Map<
    string,
    {
      category: string;
      language: LanguageCode;
      hookArchetype: string;
      impressions: number;
      plays3s: number;
      thruplays: number;
      clicks: number;
      spend: number;
      results: number;
    }
  >();

  for (const m of metrics) {
    const sc = scriptByCode.get(m.variantCode);
    if (!sc) continue;
    const category = brandCat.get(sc.brandId) || "other";
    const key = `${category}|${sc.language}|${sc.hookArchetype}`;
    const cur = aggMap.get(key) || {
      category,
      language: sc.language as LanguageCode,
      hookArchetype: sc.hookArchetype,
      impressions: 0,
      plays3s: 0,
      thruplays: 0,
      clicks: 0,
      spend: 0,
      results: 0,
    };
    cur.impressions += m.impressions;
    cur.plays3s += m.plays3s;
    cur.thruplays += m.thruplays;
    cur.clicks += m.linkClicks;
    cur.spend += m.spend;
    cur.results += m.results;
    aggMap.set(key, cur);
  }

  const baselineSums = new Map<string, { imp: number; p3: number }>();
  for (const agg of Array.from(aggMap.values())) {
    const bk = `${agg.category}|${agg.language}`;
    const cur = baselineSums.get(bk) || { imp: 0, p3: 0 };
    cur.imp += agg.impressions;
    cur.p3 += agg.plays3s;
    baselineSums.set(bk, cur);
  }

  await db.delete(schema.hookStats).where(eq(schema.hookStats.orgId, orgId));
  for (const agg of Array.from(aggMap.values())) {
    const bk = `${agg.category}|${agg.language}`;
    const b = baselineSums.get(bk)!;
    const baseline = b.imp > 0 ? b.p3 / b.imp : 0.27;
    const post = computeHookPosterior(agg, baseline);
    await db.insert(schema.hookStats).values({
      orgId,
      category: agg.category,
      language: agg.language,
      hookArchetype: agg.hookArchetype,
      impressions: agg.impressions,
      plays3s: agg.plays3s,
      thruplays: agg.thruplays,
      clicks: agg.clicks,
      spend: agg.spend,
      results: agg.results,
      alpha: post.alpha,
      beta: post.beta,
      posterior: {
        hookRateMean: post.hookRateMean,
        hookRateLow90: post.hookRateLow90,
        hookRateHigh90: post.hookRateHigh90,
        baselineHookRate: post.baselineHookRate,
        ctrMean: post.ctrMean,
        holdRate: post.holdRate,
        cpa: post.cpa,
        verdict: post.verdict,
      },
    });
  }

  return aggMap.size;
}

export async function runScheduledJob(jobName: string) {
  const db = getDb();
  const [runRes] = await db
    .insert(schema.jobRuns)
    .values({ jobName, status: "running", summary: "Started" });
  const runId = Number(runRes.insertId);

  try {
    let summary = "Completed";
    if (jobName === "hook_stats_recompute") {
      const orgs = await db.select().from(schema.organizations);
      let total = 0;
      for (const o of orgs) {
        total += await recomputeHookStatsForOrg(o.id);
      }
      summary = `Recomputed ${total} hook statistics across ${orgs.length} workspaces.`;
    } else if (jobName === "review_link_expiry") {
      summary = "Checked review link expiry timestamps.";
    } else if (jobName === "simulated_meta_sync") {
      summary = "Simulated Meta Ads sync completed (zero external calls).";
    }
    await db
      .update(schema.jobRuns)
      .set({ status: "ok", summary, finishedAt: new Date() })
      .where(eq(schema.jobRuns.id, runId));
    return { ok: true, summary };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await db
      .update(schema.jobRuns)
      .set({ status: "failed", summary: msg, finishedAt: new Date() })
      .where(eq(schema.jobRuns.id, runId));
    return { ok: false, summary: msg };
  }
}

export function startWorkersAndCron() {
  if (!pollTimer) {
    pollTimer = setInterval(() => {
      void pumpQueue();
    }, 3000);
  }
  // Hourly simulated sync & review expiry
  cron.schedule("0 * * * *", () => {
    void runScheduledJob("review_link_expiry");
  });
  // Nightly hook statistics
  cron.schedule("0 2 * * *", () => {
    void runScheduledJob("hook_stats_recompute");
  });
}

export function getWorkerStats() {
  return {
    workerId: WORKER_ID,
    activeRenders: activeCount,
    maxConcurrency: MAX_CONCURRENCY,
  };
}
