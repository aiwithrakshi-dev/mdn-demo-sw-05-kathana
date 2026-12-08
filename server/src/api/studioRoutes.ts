/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import fs from "node:fs";
import path from "node:path";
import { Router } from "express";
import { and, desc, eq, isNull } from "drizzle-orm";
import { getDb, schema } from "../db/client";
import {
  apiError,
  requireOrg,
  requireRole,
  writeAudit,
  type AuthedRequest,
} from "./middleware";
import { assertSafePublicUrl, parseProductHtml } from "../domain/ssrf";
import { DEMO_STORE_PRODUCTS, renderDemoStoreHtml } from "../domain/demoStore";
import { generateScriptsForLanguage } from "../domain/scriptGenerator";
import { encryptSensitive } from "../lib/crypto";
import { AUDIO_DIR, ensureMediaDirs, synthesizeLocalTts } from "../../../render/renderer";
import { evaluateScriptLineClaims } from "../../../shared/languages";
import {
  CreateBrandSchema,
  CreateConsentSchema,
  GenerateScriptsSchema,
  ImportProductUrlSchema,
  OverrideClaimSchema,
} from "../../../shared/schemas";
import type { BrandCategory, LanguageCode } from "../../../shared/credits";

export const studioRouter = Router();
studioRouter.use(requireOrg);

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------
studioRouter.get("/dashboard", async (req: AuthedRequest, res) => {
  const db = getDb();
  const orgId = req.orgId!;

  const [orgScripts, orgRenders, orgBatches, orgStats, orgBrands, orgProducts] = await Promise.all([
    db.select().from(schema.scripts).where(and(eq(schema.scripts.orgId, orgId), isNull(schema.scripts.deletedAt))),
    db.select().from(schema.renders).where(and(eq(schema.renders.orgId, orgId), isNull(schema.renders.deletedAt))),
    db.select().from(schema.batches).where(eq(schema.batches.orgId, orgId)).orderBy(desc(schema.batches.createdAt)),
    db.select().from(schema.hookStats).where(eq(schema.hookStats.orgId, orgId)),
    db.select().from(schema.brands).where(and(eq(schema.brands.orgId, orgId), isNull(schema.brands.deletedAt))),
    db.select().from(schema.products).where(and(eq(schema.products.orgId, orgId), isNull(schema.products.deletedAt))),
  ]);

  const rendersReady = orgRenders.filter((r) => r.status === "ready" || r.status === "approved" || r.status === "exported").length;
  const awaitingApproval = orgBatches.filter((b) => b.status === "in_review").length;
  const winners = orgStats.filter((s) => s.posterior.verdict === "winner");
  const liveQueue = orgRenders.filter((r) => r.status === "queued" || r.status === "rendering").slice(0, 6);

  return res.json({
    kpis: {
      variantsThisWeek: orgScripts.length,
      rendersReady,
      awaitingApproval,
      winningHooks: winners.length,
    },
    counts: {
      brands: orgBrands.length,
      products: orgProducts.length,
      flaggedScripts: orgScripts.filter((s) => s.status === "flagged").length,
    },
    liveQueue,
    learningHighlights: winners.slice(0, 4),
    recentBatches: orgBatches.slice(0, 5),
  });
});

// ---------------------------------------------------------------------------
// Brands
// ---------------------------------------------------------------------------
studioRouter.get("/brands", async (req: AuthedRequest, res) => {
  const db = getDb();
  const rows = await db
    .select()
    .from(schema.brands)
    .where(and(eq(schema.brands.orgId, req.orgId!), isNull(schema.brands.deletedAt)))
    .orderBy(desc(schema.brands.createdAt));
  return res.json({ brands: rows });
});

studioRouter.get("/brands/:id", async (req: AuthedRequest, res) => {
  const db = getDb();
  const [brand] = await db
    .select()
    .from(schema.brands)
    .where(and(eq(schema.brands.id, Number(req.params.id)), eq(schema.brands.orgId, req.orgId!), isNull(schema.brands.deletedAt)));
  if (!brand) return apiError(res, 404, "NOT_FOUND", "Brand not found.");
  const brandProducts = await db
    .select()
    .from(schema.products)
    .where(and(eq(schema.products.brandId, brand.id), eq(schema.products.orgId, req.orgId!), isNull(schema.products.deletedAt)));
  return res.json({ brand, products: brandProducts });
});

studioRouter.post("/brands", requireRole(["owner", "creative_lead"]), async (req: AuthedRequest, res) => {
  const parsed = CreateBrandSchema.safeParse(req.body);
  if (!parsed.success) return apiError(res, 400, "VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid brand data.");
  const db = getDb();
  const [ins] = await db.insert(schema.brands).values({
    orgId: req.orgId!,
    name: parsed.data.name,
    category: parsed.data.category,
    kit: parsed.data.kit || {
      primaryColor: "#FF8A3D",
      secondaryColor: "#161920",
      captionFont: "Baloo 2",
      tone: "Direct, factual, everyday Indian conversational",
      bannedWords: [],
    },
    disclosures: parsed.data.disclosures || {
      paidPartnershipText: `Ad · ${parsed.data.name}`,
      offerTerms: "Prices incl. GST. T&C apply.",
      statutoryLines: [],
    },
    substantiation: parsed.data.substantiation || [],
  });
  const [brand] = await db.select().from(schema.brands).where(eq(schema.brands.id, Number(ins.insertId)));
  await writeAudit({ orgId: req.orgId, userId: req.user!.id, action: "brand.created", entityType: "brand", entityId: brand.id });
  return res.status(201).json({ brand });
});

studioRouter.patch("/brands/:id", requireRole(["owner", "creative_lead"]), async (req: AuthedRequest, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const [existing] = await db
    .select()
    .from(schema.brands)
    .where(and(eq(schema.brands.id, id), eq(schema.brands.orgId, req.orgId!)));
  if (!existing) return apiError(res, 404, "NOT_FOUND", "Brand not found.");

  await db
    .update(schema.brands)
    .set({
      name: req.body.name ?? existing.name,
      category: req.body.category ?? existing.category,
      kit: req.body.kit ?? existing.kit,
      disclosures: req.body.disclosures ?? existing.disclosures,
      substantiation: req.body.substantiation ?? existing.substantiation,
    })
    .where(eq(schema.brands.id, id));
  const [updated] = await db.select().from(schema.brands).where(eq(schema.brands.id, id));
  return res.json({ brand: updated });
});

// ---------------------------------------------------------------------------
// Products & SSRF-protected URL Import
// ---------------------------------------------------------------------------
studioRouter.get("/products", async (req: AuthedRequest, res) => {
  const db = getDb();
  const rows = await db
    .select()
    .from(schema.products)
    .where(and(eq(schema.products.orgId, req.orgId!), isNull(schema.products.deletedAt)))
    .orderBy(desc(schema.products.createdAt));
  return res.json({ products: rows });
});

studioRouter.get("/products/:id", async (req: AuthedRequest, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const [product] = await db
    .select()
    .from(schema.products)
    .where(and(eq(schema.products.id, id), eq(schema.products.orgId, req.orgId!), isNull(schema.products.deletedAt)));
  if (!product) return apiError(res, 404, "NOT_FOUND", "Product not found.");
  const facts = await db
    .select()
    .from(schema.productFacts)
    .where(and(eq(schema.productFacts.productId, id), eq(schema.productFacts.orgId, req.orgId!)));
  return res.json({ product, facts });
});

studioRouter.post("/products/import-url", requireRole(["owner", "creative_lead", "editor"]), async (req: AuthedRequest, res) => {
  const parsed = ImportProductUrlSchema.safeParse(req.body);
  if (!parsed.success) return apiError(res, 400, "VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid import request.");

  const db = getDb();
  const [brand] = await db
    .select()
    .from(schema.brands)
    .where(and(eq(schema.brands.id, parsed.data.brandId), eq(schema.brands.orgId, req.orgId!)));
  if (!brand) return apiError(res, 404, "NOT_FOUND", "Brand not found.");

  const origin = `${req.protocol}://${req.get("host")}`;
  let safeUrl: URL;
  try {
    safeUrl = await assertSafePublicUrl(parsed.data.url, origin);
  } catch (err) {
    return apiError(res, 400, "SSRF_BLOCKED", err instanceof Error ? err.message : "URL blocked.");
  }

  let html = "";
  // Direct internal resolution for our own /demo-store/:slug pages
  const demoMatch = safeUrl.pathname.match(/^\/demo-store\/([a-z0-9-]+)$/);
  if (demoMatch) {
    const dp = DEMO_STORE_PRODUCTS.find((p) => p.slug === demoMatch[1]);
    if (!dp) return apiError(res, 404, "DEMO_PRODUCT_NOT_FOUND", "Demo store product not found.");
    html = renderDemoStoreHtml(dp, "");
  } else {
    try {
      // Respect robots.txt
      const robotsResp = await fetch(`${safeUrl.origin}/robots.txt`, { signal: AbortSignal.timeout(4000) }).catch(() => null);
      if (robotsResp && robotsResp.ok) {
        const robotsTxt = await robotsResp.text();
        if (/User-agent:\s*\*[\s\S]*?Disallow:\s*\/\s*$/im.test(robotsTxt)) {
          return apiError(res, 403, "ROBOTS_DISALLOWED", "That site's robots.txt disallows automated fetching.");
        }
      }
      const resp = await fetch(safeUrl.toString(), {
        signal: AbortSignal.timeout(10000),
        headers: { "User-Agent": "KathanaProductImporter/1.0 (+https://www.mydesignnexus.in/)" },
      });
      if (!resp.ok) return apiError(res, 502, "FETCH_FAILED", `Store returned HTTP ${resp.status}.`);
      html = await resp.text();
    } catch (err) {
      return apiError(res, 502, "FETCH_FAILED", err instanceof Error ? err.message : "Failed to fetch product page.");
    }
  }

  const extracted = parseProductHtml(html, parsed.data.url);
  const [pIns] = await db.insert(schema.products).values({
    orgId: req.orgId!,
    brandId: brand.id,
    sourceUrl: parsed.data.url,
    title: extracted.title,
    description: extracted.description,
    price: extracted.price,
    mrp: extracted.mrp,
    currency: extracted.currency,
    images: extracted.images.map((img) => ({ ...img, confirmed: true })),
    attributes: extracted.attributes,
    imageRightsConfirmed: true,
  });
  const productId = Number(pIns.insertId);

  const insertedFacts = [];
  for (const f of extracted.facts) {
    const [fIns] = await db.insert(schema.productFacts).values({
      orgId: req.orgId!,
      productId,
      text: f.text,
      kind: f.kind,
      source: f.source,
      sourceRef: f.sourceRef,
      confirmedBy: req.user!.id,
    });
    insertedFacts.push({ id: Number(fIns.insertId), ...f, confirmedBy: req.user!.id });
  }

  const [product] = await db.select().from(schema.products).where(eq(schema.products.id, productId));
  await writeAudit({ orgId: req.orgId, userId: req.user!.id, action: "product.imported", entityType: "product", entityId: productId, details: { url: parsed.data.url, facts: insertedFacts.length } });

  return res.status(201).json({ product, facts: insertedFacts });
});

studioRouter.post("/products/:id/facts", requireRole(["owner", "creative_lead", "editor"]), async (req: AuthedRequest, res) => {
  const db = getDb();
  const productId = Number(req.params.id);
  const [product] = await db
    .select()
    .from(schema.products)
    .where(and(eq(schema.products.id, productId), eq(schema.products.orgId, req.orgId!)));
  if (!product) return apiError(res, 404, "NOT_FOUND", "Product not found.");

  const text = String(req.body?.text || "").trim();
  const kind = req.body?.kind || "benefit";
  const source = req.body?.source || "manual";
  if (text.length < 4) return apiError(res, 400, "VALIDATION_ERROR", "Enter a factual statement.");

  const [ins] = await db.insert(schema.productFacts).values({
    orgId: req.orgId!,
    productId,
    text,
    kind,
    source,
    sourceRef: String(req.body?.sourceRef || "Manual entry"),
    confirmedBy: req.user!.id,
  });
  const [fact] = await db.select().from(schema.productFacts).where(eq(schema.productFacts.id, Number(ins.insertId)));
  return res.status(201).json({ fact });
});

studioRouter.patch("/products/:id/facts/:factId/confirm", requireRole(["owner", "creative_lead", "editor"]), async (req: AuthedRequest, res) => {
  const db = getDb();
  const factId = Number(req.params.factId);
  await db
    .update(schema.productFacts)
    .set({ confirmedBy: req.user!.id })
    .where(and(eq(schema.productFacts.id, factId), eq(schema.productFacts.orgId, req.orgId!)));
  return res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Hooks & Scripts + Claims Guard
// ---------------------------------------------------------------------------
studioRouter.get("/hooks", async (_req, res) => {
  const db = getDb();
  const rows = await db.select().from(schema.hookArchetypes);
  return res.json({ hooks: rows });
});

studioRouter.get("/scripts", async (req: AuthedRequest, res) => {
  const db = getDb();
  const lang = req.query.language as string | undefined;
  const status = req.query.status as string | undefined;
  const brandId = req.query.brandId ? Number(req.query.brandId) : undefined;

  let rows = await db
    .select()
    .from(schema.scripts)
    .where(and(eq(schema.scripts.orgId, req.orgId!), isNull(schema.scripts.deletedAt)))
    .orderBy(desc(schema.scripts.id));

  if (lang && lang !== "all") rows = rows.filter((r) => r.language === lang);
  if (status && status !== "all") rows = rows.filter((r) => r.status === status);
  if (brandId) rows = rows.filter((r) => r.brandId === brandId);

  const allClaims = await db.select().from(schema.claims).where(eq(schema.claims.orgId, req.orgId!));
  const claimsByScript = new Map<number, typeof allClaims>();
  for (const c of allClaims) {
    const list = claimsByScript.get(c.scriptId) || [];
    list.push(c);
    claimsByScript.set(c.scriptId, list);
  }

  return res.json({
    scripts: rows.slice(0, 120).map((s) => ({ ...s, claims: claimsByScript.get(s.id) || [] })),
    total: rows.length,
  });
});

studioRouter.get("/scripts/:id", async (req: AuthedRequest, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const [script] = await db
    .select()
    .from(schema.scripts)
    .where(and(eq(schema.scripts.id, id), eq(schema.scripts.orgId, req.orgId!), isNull(schema.scripts.deletedAt)));
  if (!script) return apiError(res, 404, "NOT_FOUND", "Script not found.");

  const [scriptClaims, facts, [timeline]] = await Promise.all([
    db.select().from(schema.claims).where(and(eq(schema.claims.scriptId, id), eq(schema.claims.orgId, req.orgId!))),
    db.select().from(schema.productFacts).where(and(eq(schema.productFacts.productId, script.productId), eq(schema.productFacts.orgId, req.orgId!))),
    db.select().from(schema.timelines).where(and(eq(schema.timelines.scriptId, id), eq(schema.timelines.orgId, req.orgId!))).limit(1),
  ]);

  return res.json({ script, claims: scriptClaims, facts, timelineId: timeline?.id ?? null });
});

studioRouter.post("/scripts/generate", requireRole(["owner", "creative_lead", "editor"]), async (req: AuthedRequest, res) => {
  const parsed = GenerateScriptsSchema.safeParse(req.body);
  if (!parsed.success) return apiError(res, 400, "VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid parameters.");

  const db = getDb();
  const [product] = await db
    .select()
    .from(schema.products)
    .where(and(eq(schema.products.id, parsed.data.productId), eq(schema.products.orgId, req.orgId!)));
  if (!product) return apiError(res, 404, "NOT_FOUND", "Product not found.");

  const [brand] = await db.select().from(schema.brands).where(eq(schema.brands.id, product.brandId));
  const facts = await db
    .select()
    .from(schema.productFacts)
    .where(and(eq(schema.productFacts.productId, product.id), eq(schema.productFacts.orgId, req.orgId!)));
  const hooks = await db.select().from(schema.hookArchetypes).where(eq(schema.hookArchetypes.active, true));

  const existingScripts = await db.select({ id: schema.scripts.id }).from(schema.scripts);
  let nextNum = 3000 + existingScripts.length + 1;

  const created = [];
  for (const lang of parsed.data.languages) {
    const drafts = generateScriptsForLanguage({
      productTitle: product.title,
      brandName: brand?.name || "Brand",
      brandCategory: (brand?.category || "other") as BrandCategory,
      bannedWords: brand?.kit.bannedWords || [],
      price: product.price,
      language: lang as LanguageCode,
      durationS: parsed.data.durationS,
      count: parsed.data.countPerLanguage,
      hooks: hooks.map((h) => ({ key: h.key, name: h.name, patterns: h.patterns })),
      facts: facts.map((f) => ({ id: f.id, text: f.text, kind: f.kind })),
      startVariantNumber: nextNum,
    });
    nextNum += drafts.length;

    for (const d of drafts) {
      const [sIns] = await db.insert(schema.scripts).values({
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
      const scriptId = Number(sIns.insertId);
      if (d.claims.length > 0) {
        await db.insert(schema.claims).values(
          d.claims.map((c) => ({
            orgId: req.orgId!,
            scriptId,
            lineIndex: c.lineIndex,
            factId: c.factId,
            reason: c.reason,
            status: c.status,
          }))
        );
      }
      created.push({ id: scriptId, variantCode: d.variantCode, language: d.language, hookArchetype: d.hookArchetype, status: d.status });
    }
  }

  await writeAudit({ orgId: req.orgId, userId: req.user!.id, action: "scripts.generated", entityType: "product", entityId: product.id, details: { count: created.length } });
  return res.status(201).json({ created, count: created.length });
});

studioRouter.patch("/scripts/:id", requireRole(["owner", "creative_lead", "editor"]), async (req: AuthedRequest, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const [script] = await db
    .select()
    .from(schema.scripts)
    .where(and(eq(schema.scripts.id, id), eq(schema.scripts.orgId, req.orgId!)));
  if (!script) return apiError(res, 404, "NOT_FOUND", "Script not found.");

  const [brand] = await db.select().from(schema.brands).where(eq(schema.brands.id, script.brandId));
  const lines = Array.isArray(req.body.lines) ? req.body.lines : script.lines;
  const cta = typeof req.body.cta === "string" ? req.body.cta : script.cta;

  // Re-run claims guard on edited lines
  await db.delete(schema.claims).where(eq(schema.claims.scriptId, id));
  let hasUnsupported = false;
  const newClaims = [];
  for (let i = 0; i < lines.length; i++) {
    const evalRes = evaluateScriptLineClaims(
      i,
      lines[i].text,
      lines[i].factIds || [],
      (brand?.category || "other") as BrandCategory,
      brand?.kit.bannedWords || []
    );
    if (evalRes) {
      if (evalRes.status === "unsupported") hasUnsupported = true;
      newClaims.push({
        orgId: req.orgId!,
        scriptId: id,
        lineIndex: i,
        factId: evalRes.linkedFactIds[0] ?? null,
        reason: evalRes.triggeredReasons.join("; "),
        status: evalRes.status,
      });
    }
  }
  if (newClaims.length > 0) await db.insert(schema.claims).values(newClaims);

  await db
    .update(schema.scripts)
    .set({
      lines,
      cta,
      version: script.version + 1,
      status: hasUnsupported ? "flagged" : "draft",
    })
    .where(eq(schema.scripts.id, id));

  const [updated] = await db.select().from(schema.scripts).where(eq(schema.scripts.id, id));
  return res.json({ script: updated, claims: newClaims });
});

studioRouter.post("/scripts/:id/approve", requireRole(["owner", "creative_lead"]), async (req: AuthedRequest, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const [script] = await db
    .select()
    .from(schema.scripts)
    .where(and(eq(schema.scripts.id, id), eq(schema.scripts.orgId, req.orgId!)));
  if (!script) return apiError(res, 404, "NOT_FOUND", "Script not found.");

  const scriptClaims = await db.select().from(schema.claims).where(eq(schema.claims.scriptId, id));
  const unsupported = scriptClaims.filter((c) => c.status === "unsupported");
  if (unsupported.length > 0) {
    return apiError(
      res,
      409,
      "UNSUPPORTED_CLAIMS",
      `Cannot approve script: ${unsupported.length} unsupported claim(s) require a linked fact or substantiated override note.`
    );
  }

  await db.update(schema.scripts).set({ status: "approved" }).where(eq(schema.scripts.id, id));
  await writeAudit({ orgId: req.orgId, userId: req.user!.id, action: "script.approved", entityType: "script", entityId: id });
  return res.json({ ok: true, status: "approved" });
});

studioRouter.post("/scripts/bulk-approve", requireRole(["owner", "creative_lead"]), async (req: AuthedRequest, res) => {
  const ids: number[] = Array.isArray(req.body?.ids) ? req.body.ids.map(Number) : [];
  const db = getDb();
  let approved = 0;
  let blocked = 0;

  for (const id of ids) {
    const [script] = await db
      .select()
      .from(schema.scripts)
      .where(and(eq(schema.scripts.id, id), eq(schema.scripts.orgId, req.orgId!)));
    if (!script) continue;
    const scriptClaims = await db.select().from(schema.claims).where(eq(schema.claims.scriptId, id));
    if (scriptClaims.some((c) => c.status === "unsupported")) {
      blocked++;
    } else {
      await db.update(schema.scripts).set({ status: "approved" }).where(eq(schema.scripts.id, id));
      approved++;
    }
  }
  return res.json({ approved, blocked });
});

studioRouter.post("/claims/:id/override", requireRole(["owner", "creative_lead"]), async (req: AuthedRequest, res) => {
  const parsed = OverrideClaimSchema.safeParse(req.body);
  if (!parsed.success) return apiError(res, 400, "VALIDATION_ERROR", parsed.error.issues[0]?.message || "Override note required.");

  const db = getDb();
  const id = Number(req.params.id);
  const [claim] = await db
    .select()
    .from(schema.claims)
    .where(and(eq(schema.claims.id, id), eq(schema.claims.orgId, req.orgId!)));
  if (!claim) return apiError(res, 404, "NOT_FOUND", "Claim not found.");

  await db
    .update(schema.claims)
    .set({ status: "overridden", overrideNote: parsed.data.note, overriddenBy: req.user!.id })
    .where(eq(schema.claims.id, id));

  const remaining = await db
    .select()
    .from(schema.claims)
    .where(and(eq(schema.claims.scriptId, claim.scriptId), eq(schema.claims.status, "unsupported")));

  if (remaining.length === 0) {
    await db.update(schema.scripts).set({ status: "draft" }).where(eq(schema.scripts.id, claim.scriptId));
  }

  await writeAudit({
    orgId: req.orgId,
    userId: req.user!.id,
    action: "claim.overridden",
    entityType: "claim",
    entityId: id,
    details: { note: parsed.data.note, scriptId: claim.scriptId },
  });

  return res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Presenters, Voices & Encrypted Consents
// ---------------------------------------------------------------------------
studioRouter.get("/presenters", async (req: AuthedRequest, res) => {
  const db = getDb();
  const rows = await db.select().from(schema.presenters).where(eq(schema.presenters.orgId, req.orgId!));
  const orgConsents = await db.select().from(schema.consents).where(eq(schema.consents.orgId, req.orgId!));
  const consentMap = new Map(orgConsents.map((c) => [c.id, c]));
  return res.json({
    presenters: rows.map((p) => ({
      ...p,
      consent: p.consentId ? consentMap.get(p.consentId) || null : null,
    })),
  });
});

studioRouter.get("/voices", async (req: AuthedRequest, res) => {
  const db = getDb();
  const rows = await db.select().from(schema.voices).where(eq(schema.voices.orgId, req.orgId!));
  return res.json({ voices: rows });
});

studioRouter.post("/voices/preview", async (req: AuthedRequest, res) => {
  ensureMediaDirs();
  const text = String(req.body?.text || "Kathana turns one product page into twenty regional video ads.").slice(0, 220);
  const language = (req.body?.language || "en") as LanguageCode;
  const filename = `preview_${language}_${Date.now()}.wav`;
  const outPath = path.join(AUDIO_DIR, filename);
  const ok = await synthesizeLocalTts(text, language, outPath);
  if (!ok) return apiError(res, 500, "TTS_FAILED", "Local voice preview failed.");
  return res.json({ audioUrl: `/api/v1/media/audio/${filename}` });
});

studioRouter.post("/voices/record", requireRole(["owner", "creative_lead", "editor"]), async (req: AuthedRequest, res) => {
  ensureMediaDirs();
  const name = String(req.body?.name || "Recorded Voice").trim();
  const language = (req.body?.language || "en") as LanguageCode;
  const audioBase64 = String(req.body?.audioBase64 || "");
  if (!audioBase64) return apiError(res, 400, "MISSING_AUDIO", "No recording data received.");

  const clean = audioBase64.replace(/^data:audio\/[a-z0-9+.-]+;base64,/i, "");
  const buf = Buffer.from(clean, "base64");
  if (buf.length > 50 * 1024 * 1024) return apiError(res, 413, "FILE_TOO_LARGE", "Audio exceeds 50 MB limit.");

  const filename = `rec_${req.orgId}_${Date.now()}.webm`;
  fs.writeFileSync(path.join(AUDIO_DIR, filename), buf);

  const db = getDb();
  const [ins] = await db.insert(schema.voices).values({
    orgId: req.orgId!,
    kind: "recorded",
    language,
    name,
    samplePath: `/api/v1/media/audio/${filename}`,
    aiLabelRequired: false,
  });
  const [voice] = await db.select().from(schema.voices).where(eq(schema.voices.id, Number(ins.insertId)));
  return res.status(201).json({ voice });
});

studioRouter.get("/consents", async (req: AuthedRequest, res) => {
  const db = getDb();
  const rows = await db
    .select()
    .from(schema.consents)
    .where(eq(schema.consents.orgId, req.orgId!))
    .orderBy(desc(schema.consents.createdAt));
  return res.json({
    consents: rows.map((c) => ({
      id: c.id,
      displayLabel: c.displayLabel,
      scope: c.scope,
      brandIds: c.brandIds,
      expiresOn: c.expiresOn,
      revokedAt: c.revokedAt,
      encrypted: true,
      createdAt: c.createdAt,
    })),
  });
});

studioRouter.post("/consents", requireRole(["owner", "creative_lead"]), async (req: AuthedRequest, res) => {
  const parsed = CreateConsentSchema.safeParse(req.body);
  if (!parsed.success) return apiError(res, 400, "VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid consent record.");

  const db = getDb();
  const [ins] = await db.insert(schema.consents).values({
    orgId: req.orgId!,
    personNameEnc: encryptSensitive(parsed.data.personName),
    contactEnc: encryptSensitive(parsed.data.contact),
    displayLabel: `${parsed.data.personName.split(" ")[0]} (${parsed.data.scope})`,
    scope: parsed.data.scope,
    brandIds: parsed.data.brandIds,
    expiresOn: new Date(parsed.data.expiresOn),
    documentPath: parsed.data.documentNote || "Recorded in studio",
  });
  await writeAudit({ orgId: req.orgId, userId: req.user!.id, action: "consent.recorded", entityType: "consent", entityId: Number(ins.insertId) });
  return res.status(201).json({ id: Number(ins.insertId), ok: true });
});

studioRouter.post("/consents/:id/revoke", requireRole(["owner", "creative_lead"]), async (req: AuthedRequest, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const [consent] = await db
    .select()
    .from(schema.consents)
    .where(and(eq(schema.consents.id, id), eq(schema.consents.orgId, req.orgId!)));
  if (!consent) return apiError(res, 404, "NOT_FOUND", "Consent record not found.");

  await db.update(schema.consents).set({ revokedAt: new Date() }).where(eq(schema.consents.id, id));
  await writeAudit({ orgId: req.orgId, userId: req.user!.id, action: "consent.revoked", entityType: "consent", entityId: id });
  return res.json({ ok: true, revokedAt: new Date().toISOString() });
});

// ---------------------------------------------------------------------------
// Templates & Timelines (Editor)
// ---------------------------------------------------------------------------
studioRouter.get("/templates", async (_req, res) => {
  const db = getDb();
  const rows = await db.select().from(schema.templates);
  return res.json({ templates: rows });
});

studioRouter.get("/timelines/:variantId", async (req: AuthedRequest, res) => {
  const db = getDb();
  const param = req.params.variantId;
  let timeline;

  if (/^\d+$/.test(param)) {
    [timeline] = await db
      .select()
      .from(schema.timelines)
      .where(and(eq(schema.timelines.id, Number(param)), eq(schema.timelines.orgId, req.orgId!)));
  }

  if (!timeline) {
    // Also allow looking up by script variantCode (e.g. KTH-V1001) or scriptId
    const [script] = await db
      .select()
      .from(schema.scripts)
      .where(
        and(
          eq(schema.scripts.orgId, req.orgId!),
          /^\d+$/.test(param) ? eq(schema.scripts.id, Number(param)) : eq(schema.scripts.variantCode, param)
        )
      );
    if (script) {
      [timeline] = await db
        .select()
        .from(schema.timelines)
        .where(and(eq(schema.timelines.scriptId, script.id), eq(schema.timelines.orgId, req.orgId!)));

      if (!timeline) {
        // Auto-initialize timeline for script
        const [tpl] = await db.select().from(schema.templates).limit(1);
        const [presenter] = await db.select().from(schema.presenters).where(eq(schema.presenters.orgId, req.orgId!)).limit(1);
        const [voice] = await db.select().from(schema.voices).where(and(eq(schema.voices.orgId, req.orgId!), eq(schema.voices.language, script.language))).limit(1);
        let cursor = 0;
        const scenes = script.lines.map((l, idx) => {
          const startMs = cursor;
          const endMs = startMs + l.durationS * 1000;
          cursor = endMs;
          return { id: `scene-${idx + 1}`, label: l.role, startMs, endMs, text: l.text, layout: "product-hero" };
        });
        const [ins] = await db.insert(schema.timelines).values({
          orgId: req.orgId!,
          scriptId: script.id,
          templateId: tpl?.id || 1,
          presenterId: presenter?.id ?? null,
          voiceId: voice?.id ?? null,
          musicKey: "warm-tabla-pulse",
          aspectRatio: "9:16",
          scenes,
          captions: scenes.map((s) => ({ startMs: s.startMs, endMs: s.endMs, text: s.text })),
          edits: { captionStyle: "kesar-highlight", safeZonePreset: "reels", musicVolume: 0.25, voiceSpeed: 1.0 },
        });
        [timeline] = await db.select().from(schema.timelines).where(eq(schema.timelines.id, Number(ins.insertId)));
      }
    }
  }

  if (!timeline) return apiError(res, 404, "NOT_FOUND", "Timeline not found.");

  const [script] = await db.select().from(schema.scripts).where(eq(schema.scripts.id, timeline.scriptId));
  const [brand] = script ? await db.select().from(schema.brands).where(eq(schema.brands.id, script.brandId)) : [];
  const [product] = script ? await db.select().from(schema.products).where(eq(schema.products.id, script.productId)) : [];
  const [org] = await db.select().from(schema.organizations).where(eq(schema.organizations.id, req.orgId!));

  return res.json({ timeline, script, brand, product, watermarkOn: org?.watermarkOn ?? true });
});

studioRouter.patch("/timelines/:id", requireRole(["owner", "creative_lead", "editor"]), async (req: AuthedRequest, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return apiError(res, 400, "INVALID_ID", "Invalid timeline ID.");
  const [existing] = await db
    .select()
    .from(schema.timelines)
    .where(and(eq(schema.timelines.id, id), eq(schema.timelines.orgId, req.orgId!)));
  if (!existing) return apiError(res, 404, "NOT_FOUND", "Timeline not found.");

  await db
    .update(schema.timelines)
    .set({
      templateId: req.body.templateId ?? existing.templateId,
      presenterId: req.body.presenterId !== undefined ? req.body.presenterId : existing.presenterId,
      voiceId: req.body.voiceId !== undefined ? req.body.voiceId : existing.voiceId,
      musicKey: req.body.musicKey ?? existing.musicKey,
      aspectRatio: req.body.aspectRatio ?? existing.aspectRatio,
      scenes: req.body.scenes ?? existing.scenes,
      captions: req.body.captions ?? existing.captions,
      edits: req.body.edits ?? existing.edits,
    })
    .where(eq(schema.timelines.id, id));

  const [updated] = await db.select().from(schema.timelines).where(eq(schema.timelines.id, id));
  return res.json({ timeline: updated });
});
