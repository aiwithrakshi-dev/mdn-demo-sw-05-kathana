/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { Router } from "express";
import { parse as parseCsv } from "csv-parse/sync";
const execFileAsync = promisify(execFile);
import { and, desc, eq, gt, inArray, isNull } from "drizzle-orm";
import { getDb, schema } from "../db/client";
import {
  apiError,
  requireOrg,
  requirePlatformAdmin,
  requireRole,
  writeAudit,
  type AuthedRequest,
} from "./middleware";
import {
  enqueueRenderJob,
  getWorkerStats,
  recomputeHookStatsForOrg,
  renderEvents,
  runScheduledJob,
} from "../worker/queue";
import { AUDIO_DIR, ensureMediaDirs, EXPORTS_DIR, RENDERS_DIR } from "../../../render/renderer";
import { extractVariantCodeFromAdName, formatExportFilename, inferAdsManagerColumnMap } from "../domain/naming";
import { generateScriptsForLanguage } from "../domain/scriptGenerator";
import { generateToken, sha256 } from "../lib/crypto";
import { seedAll } from "../db/seed";
import { CreateBatchSchema, QueueRenderSchema, ReviewCommentSchema } from "../../../shared/schemas";
import { APP_NAME, APP_VERSION, CREDIT, type BrandCategory, type LanguageCode } from "../../../shared/credits";

export const deliveryRouter = Router();
export const publicApiRouter = Router();
export const adminRouter = Router();

// ---------------------------------------------------------------------------
// Public Media & Demo Video Endpoints (HTTP Range Support)
// ---------------------------------------------------------------------------
function streamFileWithRange(req: AuthedRequest, res: any, filePath: string, contentType: string) {
  if (!fs.existsSync(filePath)) return apiError(res, 404, "MEDIA_NOT_FOUND", "Media file not found.");
  const stat = fs.statSync(filePath);
  const range = req.headers.range;
  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader("Cache-Control", "public, max-age=86400");

  if (range) {
    const [startStr, endStr] = range.replace(/bytes=/, "").split("-");
    const start = parseInt(startStr, 10);
    const end = endStr ? parseInt(endStr, 10) : stat.size - 1;
    res.writeHead(206, {
      "Content-Range": `bytes ${start}-${end}/${stat.size}`,
      "Content-Length": end - start + 1,
      "Content-Type": contentType,
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
  } else {
    res.writeHead(200, {
      "Content-Length": stat.size,
      "Content-Type": contentType,
    });
    fs.createReadStream(filePath).pipe(res);
  }
}

publicApiRouter.get("/media/renders/:filename", (req, res) => {
  const safe = path.basename(req.params.filename);
  const full = path.join(RENDERS_DIR, safe);
  const ext = path.extname(safe).toLowerCase();
  const mime = ext === ".mp4" ? "video/mp4" : ext === ".vtt" ? "text/vtt" : ext === ".png" ? "image/png" : "application/octet-stream";
  streamFileWithRange(req, res, full, mime);
});

publicApiRouter.get("/media/audio/:filename", (req, res) => {
  const safe = path.basename(req.params.filename);
  const full = path.join(AUDIO_DIR, safe);
  const ext = path.extname(safe).toLowerCase();
  const mime = ext === ".wav" ? "audio/wav" : ext === ".webm" ? "audio/webm" : "audio/mpeg";
  streamFileWithRange(req, res, full, mime);
});

publicApiRouter.get("/media/demo-video/:filename", (req, res) => {
  const safe = path.basename(req.params.filename);
  const full = path.resolve(process.cwd(), "demo-video/output", safe);
  const ext = path.extname(safe).toLowerCase();
  const mime =
    ext === ".mp4"
      ? "video/mp4"
      : ext === ".webm"
        ? "video/webm"
        : ext === ".vtt"
          ? "text/vtt"
          : ext === ".webp"
            ? "image/webp"
            : "application/octet-stream";
  streamFileWithRange(req, res, full, mime);
});

publicApiRouter.get("/demo-video", async (_req, res) => {
  const db = getDb();
  const [row] = await db.select().from(schema.demoVideo).orderBy(desc(schema.demoVideo.id)).limit(1);
  return res.json({ demoVideo: row || null, appVersion: APP_VERSION });
});

publicApiRouter.post("/demo-video/play", async (_req, res) => {
  const db = getDb();
  await db.insert(schema.usageEvents).values({ kind: "demo_video_play", amount: 1, meta: {} });
  return res.json({ ok: true });
});

// Public showcase for Landing Page (5 real language renders + interactive demo hooks)
publicApiRouter.get("/public/showcase", async (_req, res) => {
  const db = getDb();
  const [demoOrg] = await db.select().from(schema.organizations).where(eq(schema.organizations.slug, "kesari-creative"));
  if (!demoOrg) return res.json({ renders: [], hooks: [], learningSample: [] });

  const orgRenders = await db
    .select()
    .from(schema.renders)
    .where(and(eq(schema.renders.orgId, demoOrg.id), eq(schema.renders.status, "approved")))
    .limit(40);
  const orgScripts = await db.select().from(schema.scripts).where(eq(schema.scripts.orgId, demoOrg.id)).limit(50);
  const scriptById = new Map(orgScripts.map((s) => [s.id, s]));

  const seenLang = new Set<string>();
  const fiveLangRenders = [];
  for (const r of orgRenders) {
    const sc = scriptById.get(r.scriptId);
    if (!sc || seenLang.has(sc.language) || !r.filePath) continue;
    seenLang.add(sc.language);
    fiveLangRenders.push({
      id: r.id,
      language: sc.language,
      variantCode: sc.variantCode,
      hookArchetype: sc.hookArchetype,
      aspectRatio: r.aspectRatio,
      hookLine: sc.lines[0]?.text || "",
      videoUrl: `/api/v1/media/renders/${r.filePath}`,
      thumbnailUrl: r.thumbnailPath ? `/api/v1/media/renders/${r.thumbnailPath}` : null,
      captionsUrl: r.captionsPath ? `/api/v1/media/renders/${r.captionsPath}` : null,
    });
  }

  const hooks = await db.select().from(schema.hookArchetypes).limit(10);
  const stats = await db.select().from(schema.hookStats).where(eq(schema.hookStats.orgId, demoOrg.id)).limit(6);

  return res.json({
    renders: fiveLangRenders,
    hooks,
    learningSample: stats,
  });
});

// ---------------------------------------------------------------------------
// Public Client Review Portal (/api/v1/review/:token) — NO ACCOUNT REQUIRED
// ---------------------------------------------------------------------------
publicApiRouter.get("/review/:token", async (req, res) => {
  const db = getDb();
  const tokenHash = sha256(req.params.token);
  const [link] = await db
    .select()
    .from(schema.reviewLinks)
    .where(and(eq(schema.reviewLinks.tokenHash, tokenHash), isNull(schema.reviewLinks.revokedAt), gt(schema.reviewLinks.expiresAt, new Date())));

  if (!link) return apiError(res, 404, "INVALID_REVIEW_LINK", "This review link is invalid, revoked, or expired.");

  await db.update(schema.reviewLinks).set({ views: link.views + 1 }).where(eq(schema.reviewLinks.id, link.id));

  const [batch] = await db.select().from(schema.batches).where(eq(schema.batches.id, link.batchId));
  if (!batch) return apiError(res, 404, "BATCH_NOT_FOUND", "Batch not found.");
  const [brand] = await db.select().from(schema.brands).where(eq(schema.brands.id, batch.brandId));

  const batchRenders =
    batch.renderIds.length > 0
      ? await db.select().from(schema.renders).where(and(eq(schema.renders.orgId, link.orgId), inArray(schema.renders.id, batch.renderIds)))
      : [];
  const scriptIds = batchRenders.map((r) => r.scriptId);
  const batchScripts =
    scriptIds.length > 0 ? await db.select().from(schema.scripts).where(inArray(schema.scripts.id, scriptIds)) : [];
  const scriptMap = new Map(batchScripts.map((s) => [s.id, s]));

  const comments =
    batch.renderIds.length > 0
      ? await db.select().from(schema.reviewComments).where(inArray(schema.reviewComments.renderId, batch.renderIds))
      : [];
  const renderApprovals =
    batch.renderIds.length > 0
      ? await db.select().from(schema.approvals).where(inArray(schema.approvals.renderId, batch.renderIds))
      : [];

  return res.json({
    batch: { id: batch.id, name: batch.name, status: batch.status },
    brand: brand ? { name: brand.name, kit: brand.kit, disclosures: brand.disclosures } : null,
    renders: batchRenders.map((r) => {
      const sc = scriptMap.get(r.scriptId);
      return {
        id: r.id,
        aspectRatio: r.aspectRatio,
        status: r.status,
        durationMs: r.durationMs,
        lockedImmutable: r.lockedImmutable,
        videoUrl: r.filePath ? `/api/v1/media/renders/${r.filePath}` : null,
        thumbnailUrl: r.thumbnailPath ? `/api/v1/media/renders/${r.thumbnailPath}` : null,
        captionsUrl: r.captionsPath ? `/api/v1/media/renders/${r.captionsPath}` : null,
        variantCode: sc?.variantCode || "",
        language: sc?.language || "en",
        hookLine: sc?.lines[0]?.text || "",
        comments: comments.filter((c) => c.renderId === r.id),
        approvals: renderApprovals.filter((a) => a.renderId === r.id),
      };
    }),
  });
});

publicApiRouter.post("/review/:token/comments", async (req, res) => {
  const parsed = ReviewCommentSchema.safeParse(req.body);
  if (!parsed.success) return apiError(res, 400, "VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid comment.");

  const db = getDb();
  const [link] = await db
    .select()
    .from(schema.reviewLinks)
    .where(and(eq(schema.reviewLinks.tokenHash, sha256(req.params.token)), isNull(schema.reviewLinks.revokedAt), gt(schema.reviewLinks.expiresAt, new Date())));
  if (!link) return apiError(res, 404, "INVALID_REVIEW_LINK", "Review link expired or invalid.");

  const [batch] = await db.select().from(schema.batches).where(eq(schema.batches.id, link.batchId));
  if (!batch || !batch.renderIds.includes(parsed.data.renderId)) {
    return apiError(res, 404, "NOT_FOUND", "Render is not part of this review batch.");
  }

  const [ins] = await db.insert(schema.reviewComments).values({
    orgId: link.orgId,
    renderId: parsed.data.renderId,
    author: parsed.data.author,
    timecodeMs: parsed.data.timecodeMs,
    body: parsed.data.body,
  });
  const [comment] = await db.select().from(schema.reviewComments).where(eq(schema.reviewComments.id, Number(ins.insertId)));
  return res.status(201).json({ comment });
});

publicApiRouter.post("/review/:token/approve", async (req, res) => {
  const renderId = Number(req.body?.renderId);
  const author = String(req.body?.author || "Brand Client").trim();
  const decision = req.body?.decision === "changes_requested" ? "changes_requested" : "approved";
  const note = String(req.body?.note || "").trim();

  const db = getDb();
  const [link] = await db
    .select()
    .from(schema.reviewLinks)
    .where(and(eq(schema.reviewLinks.tokenHash, sha256(req.params.token)), isNull(schema.reviewLinks.revokedAt), gt(schema.reviewLinks.expiresAt, new Date())));
  if (!link) return apiError(res, 404, "INVALID_REVIEW_LINK", "Review link expired or invalid.");

  const [batch] = await db.select().from(schema.batches).where(eq(schema.batches.id, link.batchId));
  if (!batch || !batch.renderIds.includes(renderId)) {
    return apiError(res, 404, "NOT_FOUND", "Render not in this batch.");
  }

  await db.insert(schema.approvals).values({
    orgId: link.orgId,
    renderId,
    approvedBy: author,
    viaReviewLink: true,
    decision,
    note,
  });

  if (decision === "approved") {
    await db
      .update(schema.renders)
      .set({ status: "approved", lockedImmutable: true })
      .where(eq(schema.renders.id, renderId));
  }

  // Check if all renders in batch are approved
  const batchRenders = await db.select().from(schema.renders).where(inArray(schema.renders.id, batch.renderIds));
  if (batchRenders.every((r) => r.status === "approved" || r.status === "exported")) {
    await db.update(schema.batches).set({ status: "approved" }).where(eq(schema.batches.id, batch.id));
  }

  await writeAudit({ orgId: link.orgId, action: `client.${decision}`, entityType: "render", entityId: renderId, details: { author, batchId: batch.id } });
  return res.json({ ok: true, decision, lockedImmutable: decision === "approved" });
});

// ---------------------------------------------------------------------------
// Authenticated Delivery, Results, Learning, Settings Routes
// ---------------------------------------------------------------------------
deliveryRouter.use(requireOrg);

// Renders & SSE Stream
deliveryRouter.get("/renders", async (req: AuthedRequest, res) => {
  const db = getDb();
  const status = req.query.status as string | undefined;
  let rows = await db
    .select()
    .from(schema.renders)
    .where(and(eq(schema.renders.orgId, req.orgId!), isNull(schema.renders.deletedAt)))
    .orderBy(desc(schema.renders.id))
    .limit(100);

  if (status && status !== "all") rows = rows.filter((r) => r.status === status);

  const scriptIds = Array.from(new Set(rows.map((r) => r.scriptId)));
  const relScripts = scriptIds.length > 0 ? await db.select().from(schema.scripts).where(inArray(schema.scripts.id, scriptIds)) : [];
  const sMap = new Map(relScripts.map((s) => [s.id, s]));

  return res.json({
    renders: rows.map((r) => ({
      ...r,
      variantCode: sMap.get(r.scriptId)?.variantCode || "",
      language: sMap.get(r.scriptId)?.language || "en",
      hookArchetype: sMap.get(r.scriptId)?.hookArchetype || "",
      videoUrl: r.filePath ? `/api/v1/media/renders/${r.filePath}` : null,
      thumbnailUrl: r.thumbnailPath ? `/api/v1/media/renders/${r.thumbnailPath}` : null,
      captionsUrl: r.captionsPath ? `/api/v1/media/renders/${r.captionsPath}` : null,
    })),
  });
});

deliveryRouter.get("/renders/stream", (req: AuthedRequest, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const channel = `org:${req.orgId}`;
  const listener = (payload: unknown) => {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };
  renderEvents.on(channel, listener);
  const heartbeat = setInterval(() => res.write(": ping\n\n"), 20000);

  req.on("close", () => {
    clearInterval(heartbeat);
    renderEvents.off(channel, listener);
  });
});

deliveryRouter.post("/renders", requireRole(["owner", "creative_lead", "editor"]), async (req: AuthedRequest, res) => {
  const parsed = QueueRenderSchema.safeParse(req.body);
  if (!parsed.success) return apiError(res, 400, "VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid render request.");

  const db = getDb();
  const [org] = await db.select().from(schema.organizations).where(eq(schema.organizations.id, req.orgId!));
  const createdRenders = [];

  for (const tlId of parsed.data.timelineIds) {
    const [tl] = await db
      .select()
      .from(schema.timelines)
      .where(and(eq(schema.timelines.id, tlId), eq(schema.timelines.orgId, req.orgId!)));
    if (!tl) continue;
    const [script] = await db.select().from(schema.scripts).where(eq(schema.scripts.id, tl.scriptId));
    if (!script) continue;

    // Consent invariant pre-check before queuing
    if (tl.presenterId) {
      const [presenter] = await db.select().from(schema.presenters).where(eq(schema.presenters.id, tl.presenterId));
      if (presenter && presenter.kind === "creator_footage") {
        const [consent] = presenter.consentId
          ? await db.select().from(schema.consents).where(eq(schema.consents.id, presenter.consentId))
          : [];
        if (!consent || consent.revokedAt || new Date(consent.expiresOn) < new Date() || !consent.brandIds.includes(script.brandId)) {
          return apiError(res, 409, "CONSENT_REQUIRED", "Creator footage render blocked: valid, non-revoked consent covering this brand is required.");
        }
      }
    }

    for (const ratio of parsed.data.aspectRatios) {
      const [ins] = await db.insert(schema.renders).values({
        orgId: req.orgId!,
        timelineId: tl.id,
        scriptId: script.id,
        brandId: script.brandId,
        aspectRatio: ratio,
        status: "queued",
        framesDone: 0,
        framesTotal: script.durationS * 30,
        durationMs: script.durationS * 1000,
        watermark: org?.watermarkOn ?? true,
        aiLabelIncluded: true,
      });
      const renderId = Number(ins.insertId);
      await enqueueRenderJob(req.orgId!, renderId);
      createdRenders.push({ id: renderId, aspectRatio: ratio, status: "queued" });
    }
  }

  return res.status(201).json({ renders: createdRenders });
});

deliveryRouter.post("/renders/:id/retry", requireRole(["owner", "creative_lead", "editor"]), async (req: AuthedRequest, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const [render] = await db
    .select()
    .from(schema.renders)
    .where(and(eq(schema.renders.id, id), eq(schema.renders.orgId, req.orgId!)));
  if (!render) return apiError(res, 404, "NOT_FOUND", "Render not found.");
  if (render.lockedImmutable) return apiError(res, 409, "IMMUTABLE_RENDER", "Approved renders are locked and cannot be modified.");

  await db.update(schema.renders).set({ status: "queued", framesDone: 0, errorLog: null }).where(eq(schema.renders.id, id));
  await enqueueRenderJob(req.orgId!, id);
  return res.json({ ok: true, status: "queued" });
});

// Batches & ZIP Exports
deliveryRouter.get("/batches", async (req: AuthedRequest, res) => {
  const db = getDb();
  const rows = await db
    .select()
    .from(schema.batches)
    .where(eq(schema.batches.orgId, req.orgId!))
    .orderBy(desc(schema.batches.createdAt));
  return res.json({ batches: rows });
});

deliveryRouter.get("/batches/:id", async (req: AuthedRequest, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const [batch] = await db
    .select()
    .from(schema.batches)
    .where(and(eq(schema.batches.id, id), eq(schema.batches.orgId, req.orgId!)));
  if (!batch) return apiError(res, 404, "NOT_FOUND", "Batch not found.");

  const [brand] = await db.select().from(schema.brands).where(eq(schema.brands.id, batch.brandId));
  const batchRenders =
    batch.renderIds.length > 0
      ? await db.select().from(schema.renders).where(and(eq(schema.renders.orgId, req.orgId!), inArray(schema.renders.id, batch.renderIds)))
      : [];
  const scriptIds = batchRenders.map((r) => r.scriptId);
  const batchScripts = scriptIds.length > 0 ? await db.select().from(schema.scripts).where(inArray(schema.scripts.id, scriptIds)) : [];
  const sMap = new Map(batchScripts.map((s) => [s.id, s]));

  const links = await db
    .select()
    .from(schema.reviewLinks)
    .where(and(eq(schema.reviewLinks.batchId, id), eq(schema.reviewLinks.orgId, req.orgId!), isNull(schema.reviewLinks.revokedAt)));
  const batchExports = await db
    .select()
    .from(schema.exportsTable)
    .where(and(eq(schema.exportsTable.batchId, id), eq(schema.exportsTable.orgId, req.orgId!)))
    .orderBy(desc(schema.exportsTable.createdAt));

  return res.json({
    batch,
    brand,
    renders: batchRenders.map((r) => ({
      ...r,
      variantCode: sMap.get(r.scriptId)?.variantCode || "",
      language: sMap.get(r.scriptId)?.language || "en",
      hookArchetype: sMap.get(r.scriptId)?.hookArchetype || "",
      videoUrl: r.filePath ? `/api/v1/media/renders/${r.filePath}` : null,
      thumbnailUrl: r.thumbnailPath ? `/api/v1/media/renders/${r.thumbnailPath}` : null,
    })),
    reviewLinks: links,
    exports: batchExports,
  });
});

deliveryRouter.post("/batches", requireRole(["owner", "creative_lead", "editor"]), async (req: AuthedRequest, res) => {
  const parsed = CreateBatchSchema.safeParse(req.body);
  if (!parsed.success) return apiError(res, 400, "VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid batch.");
  const db = getDb();
  const [ins] = await db.insert(schema.batches).values({
    orgId: req.orgId!,
    brandId: parsed.data.brandId,
    name: parsed.data.name,
    renderIds: parsed.data.renderIds,
    status: "draft",
  });
  const [batch] = await db.select().from(schema.batches).where(eq(schema.batches.id, Number(ins.insertId)));
  return res.status(201).json({ batch });
});

deliveryRouter.post("/batches/:id/review-links", requireRole(["owner", "creative_lead"]), async (req: AuthedRequest, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const [batch] = await db
    .select()
    .from(schema.batches)
    .where(and(eq(schema.batches.id, id), eq(schema.batches.orgId, req.orgId!)));
  if (!batch) return apiError(res, 404, "NOT_FOUND", "Batch not found.");

  const rawToken = generateToken(24);
  const [ins] = await db.insert(schema.reviewLinks).values({
    orgId: req.orgId!,
    batchId: id,
    tokenHash: sha256(rawToken),
    demoPlainToken: rawToken,
    expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
  });
  await db.update(schema.batches).set({ status: "in_review" }).where(eq(schema.batches.id, id));
  await db.insert(schema.outbox).values({
    orgId: req.orgId!,
    toEmail: String(req.body?.clientEmail || "client@brand.demo"),
    subject: `Review batch: ${batch.name}`,
    body: `Review and approve videos here (no account needed): /review/${rawToken}\n\n${CREDIT.line} (${CREDIT.url})`,
    kind: "review_link",
  });

  return res.status(201).json({ id: Number(ins.insertId), reviewUrl: `/review/${rawToken}`, token: rawToken });
});

deliveryRouter.post("/batches/:id/export", requireRole(["owner", "creative_lead", "editor"]), async (req: AuthedRequest, res) => {
  ensureMediaDirs();
  const db = getDb();
  const id = Number(req.params.id);
  const [batch] = await db
    .select()
    .from(schema.batches)
    .where(and(eq(schema.batches.id, id), eq(schema.batches.orgId, req.orgId!)));
  if (!batch) return apiError(res, 404, "NOT_FOUND", "Batch not found.");

  const [org] = await db.select().from(schema.organizations).where(eq(schema.organizations.id, req.orgId!));
  const [brand] = await db.select().from(schema.brands).where(eq(schema.brands.id, batch.brandId));
  const batchRenders =
    batch.renderIds.length > 0
      ? await db.select().from(schema.renders).where(inArray(schema.renders.id, batch.renderIds))
      : [];
  const scriptIds = batchRenders.map((r) => r.scriptId);
  const batchScripts = scriptIds.length > 0 ? await db.select().from(schema.scripts).where(inArray(schema.scripts.id, scriptIds)) : [];
  const sMap = new Map(batchScripts.map((s) => [s.id, s]));

  const zipName = `kathana_batch_${id}_${Date.now()}.zip`;
  const zipFull = path.join(EXPORTS_DIR, zipName);
  const naming: Array<{ renderId: number; filename: string; variantCode: string }> = [];
  const filesToPack: Array<{ src: string; arcname: string }> = [];

  const creditsContent = `${APP_NAME} Export Manifest\nBatch: ${batch.name}\nBrand: ${brand?.name || ""}\n${CREDIT.line} (${CREDIT.url})\nWatermark: ${CREDIT.watermark}\n`;

  for (const r of batchRenders) {
    const sc = sMap.get(r.scriptId);
    const code = sc?.variantCode || `KTH-V${r.id}`;
    const filename = formatExportFilename({
      convention: org?.namingConvention || "{brand}_{lang}_{hook}_{code}_{ratio}",
      brand: brand?.name || "brand",
      language: sc?.language || "en",
      hook: sc?.hookArchetype || "hook",
      variantCode: code,
      aspectRatio: r.aspectRatio,
    });
    naming.push({ renderId: r.id, filename, variantCode: code });
    if (r.filePath) {
      const mp4Full = path.join(RENDERS_DIR, r.filePath);
      if (fs.existsSync(mp4Full)) filesToPack.push({ src: mp4Full, arcname: filename });
    }
    if (r.captionsPath) {
      const vttFull = path.join(RENDERS_DIR, r.captionsPath);
      if (fs.existsSync(vttFull)) filesToPack.push({ src: vttFull, arcname: filename.replace(/\.mp4$/, ".vtt") });
    }
  }

  const pyScript = [
    "import json, sys, zipfile",
    "zip_path, credits, items_json = sys.argv[1], sys.argv[2], sys.argv[3]",
    "items = json.loads(items_json)",
    "with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zf:",
    "  zf.writestr('CREDITS.txt', credits)",
    "  for it in items:",
    "    zf.write(it['src'], it['arcname'])",
  ].join("\n");
  await execFileAsync("python3", ["-c", pyScript, zipFull, creditsContent, JSON.stringify(filesToPack)]);

  await db.insert(schema.exportsTable).values({
    orgId: req.orgId!,
    batchId: id,
    zipPath: zipName,
    naming,
  });
  await db.update(schema.batches).set({ status: "exported" }).where(eq(schema.batches.id, id));

  return res.status(201).json({
    downloadUrl: `/api/v1/exports/${zipName}`,
    naming,
  });
});

deliveryRouter.get("/exports/:filename", (req: AuthedRequest, res) => {
  const safe = path.basename(req.params.filename);
  const full = path.join(EXPORTS_DIR, safe);
  if (!fs.existsSync(full)) return apiError(res, 404, "NOT_FOUND", "Export archive not found.");
  res.download(full, safe);
});

// ---------------------------------------------------------------------------
// Results Import (CSV + Simulated Meta Sync) & Hook Learning Board
// ---------------------------------------------------------------------------
deliveryRouter.get("/results", async (req: AuthedRequest, res) => {
  const db = getDb();
  const [imports, stats, recs] = await Promise.all([
    db.select().from(schema.adImports).where(eq(schema.adImports.orgId, req.orgId!)).orderBy(desc(schema.adImports.createdAt)),
    db.select().from(schema.hookStats).where(eq(schema.hookStats.orgId, req.orgId!)),
    db.select().from(schema.recommendations).where(eq(schema.recommendations.orgId, req.orgId!)).orderBy(desc(schema.recommendations.createdAt)),
  ]);
  return res.json({ imports, hookStats: stats, recommendations: recs });
});

deliveryRouter.post("/results/import-csv", requireRole(["owner", "creative_lead", "analyst"]), async (req: AuthedRequest, res) => {
  const csvText = String(req.body?.csvText || "").trim();
  const filename = String(req.body?.filename || "ads_manager_upload.csv");
  if (!csvText) return apiError(res, 400, "MISSING_CSV", "Paste or upload a CSV file.");

  let records: Array<Record<string, string>>;
  try {
    records = parseCsv(csvText, { columns: true, skip_empty_lines: true, trim: true });
  } catch (err) {
    return apiError(res, 400, "CSV_PARSE_ERROR", err instanceof Error ? err.message : "Could not parse CSV.");
  }

  if (records.length === 0) return apiError(res, 400, "EMPTY_CSV", "CSV has no data rows.");
  const headers = Object.keys(records[0]);
  const map = req.body?.columnMap || inferAdsManagerColumnMap(headers);

  const db = getDb();
  const orgScripts = await db.select().from(schema.scripts).where(eq(schema.scripts.orgId, req.orgId!));
  const validCodes = new Set(orgScripts.map((s) => s.variantCode.toUpperCase()));

  let matched = 0;
  const unmatched: Array<{ adName: string; spend: number; impressions: number }> = [];

  const [impIns] = await db.insert(schema.adImports).values({
    orgId: req.orgId!,
    source: "ads_manager_csv",
    filename,
    rows: records.length,
    matched: 0,
    unmatched: [],
    columnMap: map,
  });
  const importId = Number(impIns.insertId);

  for (const row of records) {
    const adName = String(row[map.adName] || Object.values(row)[0] || "");
    const code = extractVariantCodeFromAdName(adName);
    const impressions = Math.max(0, Number(String(row[map.impressions] || "0").replace(/,/g, "")) || 0);
    const plays3s = Math.max(0, Number(String(row[map.plays3s] || "0").replace(/,/g, "")) || 0);
    const thruplays = Math.max(0, Number(String(row[map.thruplays] || "0").replace(/,/g, "")) || 0);
    const linkClicks = Math.max(0, Number(String(row[map.linkClicks] || "0").replace(/,/g, "")) || 0);
    const spend = Math.max(0, Number(String(row[map.spend] || "0").replace(/,/g, "")) || 0);
    const results = Math.max(0, Number(String(row[map.results] || "0").replace(/,/g, "")) || 0);

    if (code && validCodes.has(code)) {
      matched++;
      await db.insert(schema.adMetrics).values({
        orgId: req.orgId!,
        importId,
        variantCode: code,
        metricDate: String(row[map.date] || new Date().toISOString().slice(0, 10)).slice(0, 10),
        impressions,
        reach: Math.round(impressions * 0.82),
        plays3s,
        thruplays,
        linkClicks,
        spend,
        results,
        platform: String(row[map.platform] || "Reels"),
        placement: String(row[map.placement] || "Instagram Reels"),
      });
    } else {
      unmatched.push({ adName, spend, impressions });
    }
  }

  await db
    .update(schema.adImports)
    .set({ matched, unmatched })
    .where(eq(schema.adImports.id, importId));

  const recomputed = await recomputeHookStatsForOrg(req.orgId!);
  return res.status(201).json({ importId, rows: records.length, matched, unmatched, recomputed });
});

deliveryRouter.post("/results/simulated-sync", requireRole(["owner", "creative_lead", "analyst"]), async (req: AuthedRequest, res) => {
  const db = getDb();
  const orgScripts = await db.select().from(schema.scripts).where(eq(schema.scripts.orgId, req.orgId!)).limit(12);
  const [impIns] = await db.insert(schema.adImports).values({
    orgId: req.orgId!,
    source: "meta_simulated",
    filename: "Simulated Meta Ads Sync",
    rows: orgScripts.length,
    matched: orgScripts.length,
    unmatched: [],
  });

  const today = new Date().toISOString().slice(0, 10);
  for (let i = 0; i < orgScripts.length; i++) {
    const sc = orgScripts[i];
    const impressions = 6200 + i * 420;
    const rate = sc.hookArchetype.includes("price_reveal") ? 0.42 : 0.28;
    await db.insert(schema.adMetrics).values({
      orgId: req.orgId!,
      importId: Number(impIns.insertId),
      variantCode: sc.variantCode,
      metricDate: today,
      impressions,
      reach: Math.round(impressions * 0.8),
      plays3s: Math.round(impressions * rate),
      thruplays: Math.round(impressions * rate * 0.43),
      linkClicks: Math.round(impressions * 0.021),
      spend: Math.round((impressions / 1000) * 140),
      results: Math.max(2, Math.round(impressions * 0.003)),
      platform: "Reels",
      placement: "Instagram Reels (Simulated)",
    });
  }

  const recomputed = await recomputeHookStatsForOrg(req.orgId!);
  return res.json({ ok: true, simulated: true, matched: orgScripts.length, recomputed });
});

deliveryRouter.post("/learnings/recommendations/:id/create-batch", requireRole(["owner", "creative_lead"]), async (req: AuthedRequest, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const [rec] = await db
    .select()
    .from(schema.recommendations)
    .where(and(eq(schema.recommendations.id, id), eq(schema.recommendations.orgId, req.orgId!)));
  if (!rec) return apiError(res, 404, "NOT_FOUND", "Recommendation not found.");

  const sug = rec.batchSuggestion;
  const [product] = sug.productId
    ? await db.select().from(schema.products).where(eq(schema.products.id, sug.productId))
    : await db.select().from(schema.products).where(eq(schema.products.orgId, req.orgId!)).limit(1);
  if (!product) return apiError(res, 404, "NO_PRODUCT", "No product available for batch.");

  const [brand] = await db.select().from(schema.brands).where(eq(schema.brands.id, product.brandId));
  const facts = await db.select().from(schema.productFacts).where(eq(schema.productFacts.productId, product.id));
  const hooks = await db.select().from(schema.hookArchetypes).where(eq(schema.hookArchetypes.key, sug.hookArchetype));
  const existingCount = (await db.select({ id: schema.scripts.id }).from(schema.scripts)).length;

  const drafts = generateScriptsForLanguage({
    productTitle: product.title,
    brandName: brand?.name || "Brand",
    brandCategory: (brand?.category || "other") as BrandCategory,
    bannedWords: brand?.kit.bannedWords || [],
    price: product.price,
    language: (sug.language || "en") as LanguageCode,
    durationS: 20,
    count: Math.min(10, sug.suggestedCount || 6),
    hooks: hooks.map((h) => ({ key: h.key, name: h.name, patterns: h.patterns })),
    facts: facts.map((f) => ({ id: f.id, text: f.text, kind: f.kind })),
    startVariantNumber: 5000 + existingCount + 1,
  });

  for (const d of drafts) {
    await db.insert(schema.scripts).values({
      orgId: req.orgId!,
      productId: product.id,
      brandId: product.brandId,
      language: d.language,
      hookArchetype: d.hookArchetype,
      angle: d.angle,
      durationS: d.durationS,
      lines: d.lines,
      cta: d.cta,
      status: d.status,
      variantCode: d.variantCode,
      version: 1,
      machineTranslated: d.machineTranslated,
    });
  }

  await db.update(schema.recommendations).set({ appliedAt: new Date() }).where(eq(schema.recommendations.id, id));
  return res.status(201).json({ ok: true, createdCount: drafts.length });
});

// ---------------------------------------------------------------------------
// Activity, Notifications, Settings, Team
// ---------------------------------------------------------------------------
deliveryRouter.get("/activity", async (req: AuthedRequest, res) => {
  const db = getDb();
  const rows = await db
    .select()
    .from(schema.auditLog)
    .where(eq(schema.auditLog.orgId, req.orgId!))
    .orderBy(desc(schema.auditLog.createdAt))
    .limit(60);
  return res.json({ activity: rows });
});

deliveryRouter.get("/notifications", async (req: AuthedRequest, res) => {
  const db = getDb();
  const rows = await db
    .select()
    .from(schema.notifications)
    .where(eq(schema.notifications.orgId, req.orgId!))
    .orderBy(desc(schema.notifications.createdAt))
    .limit(30);
  return res.json({ notifications: rows });
});

deliveryRouter.post("/notifications/read-all", async (req: AuthedRequest, res) => {
  const db = getDb();
  await db.update(schema.notifications).set({ readAt: new Date() }).where(eq(schema.notifications.orgId, req.orgId!));
  return res.json({ ok: true });
});

deliveryRouter.get("/settings", async (req: AuthedRequest, res) => {
  const db = getDb();
  const [org] = await db.select().from(schema.organizations).where(eq(schema.organizations.id, req.orgId!));
  const orgIntegrations = await db.select().from(schema.integrations).where(eq(schema.integrations.orgId, req.orgId!));
  const orgMembers = await db.select().from(schema.memberships).where(eq(schema.memberships.orgId, req.orgId!));
  const userIds = orgMembers.map((m) => m.userId);
  const memberUsers = userIds.length > 0 ? await db.select().from(schema.users).where(inArray(schema.users.id, userIds)) : [];
  const uMap = new Map(memberUsers.map((u) => [u.id, u]));

  return res.json({
    organization: org,
    integrations: orgIntegrations,
    team: orgMembers.map((m) => ({
      id: m.id,
      role: m.role,
      status: m.status,
      name: uMap.get(m.userId)?.name || "",
      email: uMap.get(m.userId)?.email || "",
    })),
  });
});

deliveryRouter.patch("/settings", requireRole(["owner"]), async (req: AuthedRequest, res) => {
  const db = getDb();
  const [org] = await db.select().from(schema.organizations).where(eq(schema.organizations.id, req.orgId!));
  if (!org) return apiError(res, 404, "NOT_FOUND", "Organization not found.");

  await db
    .update(schema.organizations)
    .set({
      name: req.body.name ?? org.name,
      namingConvention: req.body.namingConvention ?? org.namingConvention,
      languages: req.body.languages ?? org.languages,
      onboardingComplete: req.body.onboardingComplete ?? org.onboardingComplete,
    })
    .where(eq(schema.organizations.id, org.id));

  const [updated] = await db.select().from(schema.organizations).where(eq(schema.organizations.id, org.id));
  return res.json({ organization: updated });
});

deliveryRouter.post("/team/invite", requireRole(["owner"]), async (req: AuthedRequest, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const role = req.body?.role || "editor";
  if (!email.includes("@")) return apiError(res, 400, "VALIDATION_ERROR", "Enter a valid email address.");

  const db = getDb();
  const rawToken = generateToken(24);
  await db.insert(schema.invites).values({
    orgId: req.orgId!,
    email,
    role,
    tokenHash: sha256(rawToken),
    invitedBy: req.user!.id,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  const invitePath = `/invite/${rawToken}`;
  await db.insert(schema.outbox).values({
    orgId: req.orgId!,
    toEmail: email,
    subject: "You have been invited to Kathana",
    body: `Join your team on Kathana: ${invitePath}\n\n${CREDIT.line} (${CREDIT.url})`,
    kind: "team_invite",
  });

  return res.status(201).json({
    ok: true,
    demoInviteLink: invitePath,
    demoNotice: "Demo mode: this link would be emailed.",
  });
});

deliveryRouter.post("/settings/reset-demo", requireRole(["owner"]), async (req: AuthedRequest, res) => {
  const db = getDb();
  const [org] = await db.select().from(schema.organizations).where(eq(schema.organizations.id, req.orgId!));
  if (!org?.isDemo) return apiError(res, 403, "NOT_DEMO_ORG", "Only demo workspaces can be reset.");

  await seedAll({ forceResetDemo: true, renderSamples: false });
  return res.json({ ok: true, message: "Demo workspace reset to clean seeded state." });
});

deliveryRouter.get("/settings/export-workspace", requireRole(["owner"]), async (req: AuthedRequest, res) => {
  const db = getDb();
  const [org] = await db.select().from(schema.organizations).where(eq(schema.organizations.id, req.orgId!));
  const orgBrands = await db.select().from(schema.brands).where(eq(schema.brands.orgId, req.orgId!));
  const orgProducts = await db.select().from(schema.products).where(eq(schema.products.orgId, req.orgId!));
  const orgScripts = await db.select().from(schema.scripts).where(eq(schema.scripts.orgId, req.orgId!));

  res.setHeader("Content-Disposition", `attachment; filename="kathana-workspace-${req.orgId}.json"`);
  return res.json({
    exportedAt: new Date().toISOString(),
    credit: CREDIT.line,
    organization: org,
    brands: orgBrands,
    products: orgProducts,
    scripts: orgScripts,
  });
});

// ---------------------------------------------------------------------------
// Platform Admin Console (/api/v1/admin/*)
// ---------------------------------------------------------------------------
adminRouter.use(requirePlatformAdmin);

adminRouter.get("/overview", async (_req, res) => {
  const db = getDb();
  const [orgs, allUsers, hooks, runs, outboxRows, rendersCount] = await Promise.all([
    db.select().from(schema.organizations),
    db.select({ id: schema.users.id, email: schema.users.email, name: schema.users.name, platformRole: schema.users.platformRole, createdAt: schema.users.createdAt }).from(schema.users),
    db.select().from(schema.hookArchetypes),
    db.select().from(schema.jobRuns).orderBy(desc(schema.jobRuns.startedAt)).limit(25),
    db.select().from(schema.outbox).orderBy(desc(schema.outbox.createdAt)).limit(30),
    db.select({ id: schema.renders.id }).from(schema.renders),
  ]);

  return res.json({
    organizations: orgs,
    users: allUsers,
    hooks,
    jobRuns: runs,
    outbox: outboxRows,
    stats: {
      totalOrgs: orgs.length,
      totalUsers: allUsers.length,
      totalRenders: rendersCount.length,
    },
    system: {
      ffmpegAvailable: fs.existsSync("/usr/bin/ffmpeg"),
      chromiumAvailable: fs.existsSync("/usr/bin/chromium"),
      espeakAvailable: fs.existsSync("/usr/bin/espeak-ng"),
      worker: getWorkerStats(),
      appVersion: APP_VERSION,
    },
  });
});

adminRouter.patch("/watermark/:orgId", async (req: AuthedRequest, res) => {
  const orgId = Number(req.params.orgId);
  const watermarkOn = Boolean(req.body?.watermarkOn);
  const db = getDb();
  await db.update(schema.organizations).set({ watermarkOn }).where(eq(schema.organizations.id, orgId));
  await writeAudit({
    orgId,
    userId: req.user!.id,
    action: "admin.watermark_changed",
    entityType: "organization",
    entityId: orgId,
    details: { watermarkOn },
  });
  return res.json({ ok: true, orgId, watermarkOn });
});

adminRouter.patch("/hooks/:id", async (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const db = getDb();
  await db
    .update(schema.hookArchetypes)
    .set({
      active: req.body.active !== undefined ? Boolean(req.body.active) : undefined,
      needsNativeReview: req.body.needsNativeReview !== undefined ? Boolean(req.body.needsNativeReview) : undefined,
    })
    .where(eq(schema.hookArchetypes.id, id));
  return res.json({ ok: true });
});

adminRouter.post("/system/run-job", async (req, res) => {
  const jobName = String(req.body?.jobName || "hook_stats_recompute");
  const result = await runScheduledJob(jobName);
  return res.json(result);
});
