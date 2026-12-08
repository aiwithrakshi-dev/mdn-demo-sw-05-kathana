/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import {
  boolean,
  double,
  index,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

// ---------------------------------------------------------------------------
// 1. Identity & Tenancy
// ---------------------------------------------------------------------------

export const users = mysqlTable(
  "users",
  {
    id: int("id").autoincrement().primaryKey(),
    email: varchar("email", { length: 320 }).notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    platformRole: mysqlEnum("platform_role", ["admin", "user"]).default("user").notNull(),
    locale: varchar("locale", { length: 16 }).default("en").notNull(),
    theme: mysqlEnum("theme", ["dark", "light"]).default("dark").notNull(),
    failedLogins: int("failed_logins").default(0).notNull(),
    lockedUntil: timestamp("locked_until"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => [uniqueIndex("users_email_idx").on(t.email)]
);

export const sessions = mysqlTable(
  "sessions",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("user_id").notNull(),
    orgId: int("org_id"),
    tokenHash: varchar("token_hash", { length: 64 }).notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    ip: varchar("ip", { length: 64 }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("sessions_token_hash_idx").on(t.tokenHash), index("sessions_user_idx").on(t.userId)]
);

export const organizations = mysqlTable("organizations", {
  id: int("id").autoincrement().primaryKey(),
  kind: mysqlEnum("kind", ["agency", "brand"]).default("agency").notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  slug: varchar("slug", { length: 120 }).notNull(),
  namingConvention: varchar("naming_convention", { length: 255 })
    .default("{brand}_{lang}_{hook}_{code}_{ratio}")
    .notNull(),
  languages: json("languages").$type<string[]>().notNull(),
  watermarkOn: boolean("watermark_on").default(true).notNull(),
  creditsUsed: int("credits_used").default(0).notNull(),
  creditsLimit: int("credits_limit").default(500).notNull(),
  isDemo: boolean("is_demo").default(false).notNull(),
  onboardingComplete: boolean("onboarding_complete").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const memberships = mysqlTable(
  "memberships",
  {
    id: int("id").autoincrement().primaryKey(),
    orgId: int("org_id").notNull(),
    userId: int("user_id").notNull(),
    role: mysqlEnum("role", ["owner", "creative_lead", "editor", "analyst"]).notNull(),
    status: mysqlEnum("status", ["active", "invited", "suspended"]).default("active").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => [
    index("memberships_org_idx").on(t.orgId),
    uniqueIndex("memberships_org_user_idx").on(t.orgId, t.userId),
  ]
);

export const invites = mysqlTable(
  "invites",
  {
    id: int("id").autoincrement().primaryKey(),
    orgId: int("org_id").notNull(),
    email: varchar("email", { length: 320 }).notNull(),
    role: mysqlEnum("role", ["owner", "creative_lead", "editor", "analyst"]).notNull(),
    tokenHash: varchar("token_hash", { length: 64 }).notNull(),
    invitedBy: int("invited_by").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    usedAt: timestamp("used_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("invites_org_idx").on(t.orgId), uniqueIndex("invites_token_idx").on(t.tokenHash)]
);

export const passwordResets = mysqlTable(
  "password_resets",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("user_id").notNull(),
    tokenHash: varchar("token_hash", { length: 64 }).notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    usedAt: timestamp("used_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("password_resets_token_idx").on(t.tokenHash)]
);

// ---------------------------------------------------------------------------
// 2. Brands & Products
// ---------------------------------------------------------------------------

export const brands = mysqlTable(
  "brands",
  {
    id: int("id").autoincrement().primaryKey(),
    orgId: int("org_id").notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    category: mysqlEnum("category", [
      "fashion",
      "beauty",
      "food",
      "home",
      "electronics",
      "health",
      "kids",
      "other",
    ]).notNull(),
    kit: json("kit")
      .$type<{
        logoUrl?: string;
        primaryColor: string;
        secondaryColor: string;
        captionFont: string;
        tone: string;
        bannedWords: string[];
      }>()
      .notNull(),
    disclosures: json("disclosures")
      .$type<{
        paidPartnershipText: string;
        offerTerms: string;
        statutoryLines: string[];
      }>()
      .notNull(),
    substantiation: json("substantiation")
      .$type<Array<{ note: string; ref?: string }>>()
      .notNull(),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => [index("brands_org_idx").on(t.orgId)]
);

export const products = mysqlTable(
  "products",
  {
    id: int("id").autoincrement().primaryKey(),
    orgId: int("org_id").notNull(),
    brandId: int("brand_id").notNull(),
    sourceUrl: varchar("source_url", { length: 1024 }),
    title: varchar("title", { length: 240 }).notNull(),
    description: text("description"),
    price: double("price").notNull(),
    mrp: double("mrp"),
    currency: varchar("currency", { length: 8 }).default("INR").notNull(),
    images: json("images").$type<Array<{ url: string; alt: string; confirmed?: boolean }>>().notNull(),
    attributes: json("attributes").$type<Record<string, string>>().notNull(),
    imageRightsConfirmed: boolean("image_rights_confirmed").default(false).notNull(),
    importedAt: timestamp("imported_at").defaultNow().notNull(),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => [index("products_org_idx").on(t.orgId), index("products_brand_idx").on(t.brandId)]
);

export const productFacts = mysqlTable(
  "product_facts",
  {
    id: int("id").autoincrement().primaryKey(),
    orgId: int("org_id").notNull(),
    productId: int("product_id").notNull(),
    text: text("text").notNull(),
    kind: mysqlEnum("kind", [
      "benefit",
      "ingredient",
      "spec",
      "price",
      "offer",
      "rating",
      "review",
    ]).notNull(),
    source: mysqlEnum("source", ["page_jsonld", "page_text", "brand_sheet", "manual"]).notNull(),
    sourceRef: varchar("source_ref", { length: 512 }),
    confirmedBy: int("confirmed_by"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => [index("product_facts_org_idx").on(t.orgId), index("product_facts_product_idx").on(t.productId)]
);

// ---------------------------------------------------------------------------
// 3. Creative (Hooks, Scripts, Claims, Voices, Presenters, Consents, Templates, Timelines)
// ---------------------------------------------------------------------------

export const hookArchetypes = mysqlTable(
  "hook_archetypes",
  {
    id: int("id").autoincrement().primaryKey(),
    key: varchar("key", { length: 80 }).notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    family: varchar("family", { length: 80 }).notNull(),
    description: text("description").notNull(),
    patterns: json("patterns").$type<Record<string, string>>().notNull(),
    categoryFit: json("category_fit").$type<string[]>().notNull(),
    needsNativeReview: boolean("needs_native_review").default(true).notNull(),
    active: boolean("active").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => [uniqueIndex("hook_archetypes_key_idx").on(t.key)]
);

export const scripts = mysqlTable(
  "scripts",
  {
    id: int("id").autoincrement().primaryKey(),
    orgId: int("org_id").notNull(),
    productId: int("product_id").notNull(),
    brandId: int("brand_id").notNull(),
    language: mysqlEnum("language", ["en", "hi", "kn", "ta", "te"]).notNull(),
    hookArchetype: varchar("hook_archetype", { length: 80 }).notNull(),
    angle: varchar("angle", { length: 80 }).notNull(),
    durationS: int("duration_s").default(20).notNull(),
    lines: json("lines")
      .$type<Array<{ scene: number; role: string; text: string; factIds: number[]; durationS: number }>>()
      .notNull(),
    cta: varchar("cta", { length: 240 }).notNull(),
    status: mysqlEnum("status", ["draft", "flagged", "approved"]).default("draft").notNull(),
    variantCode: varchar("variant_code", { length: 32 }).notNull(),
    version: int("version").default(1).notNull(),
    machineTranslated: boolean("machine_translated").default(false).notNull(),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => [
    index("scripts_org_idx").on(t.orgId),
    index("scripts_product_idx").on(t.productId),
    uniqueIndex("scripts_variant_code_idx").on(t.variantCode),
  ]
);

export const claims = mysqlTable(
  "claims",
  {
    id: int("id").autoincrement().primaryKey(),
    orgId: int("org_id").notNull(),
    scriptId: int("script_id").notNull(),
    lineIndex: int("line_index").notNull(),
    factId: int("fact_id"),
    reason: text("reason").notNull(),
    status: mysqlEnum("status", ["supported", "unsupported", "overridden"]).notNull(),
    overrideNote: text("override_note"),
    overriddenBy: int("overridden_by"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => [index("claims_org_idx").on(t.orgId), index("claims_script_idx").on(t.scriptId)]
);

export const consents = mysqlTable(
  "consents",
  {
    id: int("id").autoincrement().primaryKey(),
    orgId: int("org_id").notNull(),
    personNameEnc: text("person_name_enc").notNull(),
    contactEnc: text("contact_enc").notNull(),
    displayLabel: varchar("display_label", { length: 160 }).notNull(),
    scope: mysqlEnum("scope", ["face", "voice", "both"]).notNull(),
    brandIds: json("brand_ids").$type<number[]>().notNull(),
    expiresOn: timestamp("expires_on").notNull(),
    documentPath: varchar("document_path", { length: 512 }),
    revokedAt: timestamp("revoked_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => [index("consents_org_idx").on(t.orgId)]
);

export const voices = mysqlTable(
  "voices",
  {
    id: int("id").autoincrement().primaryKey(),
    orgId: int("org_id").notNull(),
    kind: mysqlEnum("kind", ["local_tts", "recorded", "provider_simulated"]).notNull(),
    language: mysqlEnum("language", ["en", "hi", "kn", "ta", "te"]).notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    engineVoice: varchar("engine_voice", { length: 80 }),
    samplePath: varchar("sample_path", { length: 512 }),
    consentId: int("consent_id"),
    aiLabelRequired: boolean("ai_label_required").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => [index("voices_org_idx").on(t.orgId)]
);

export const presenters = mysqlTable(
  "presenters",
  {
    id: int("id").autoincrement().primaryKey(),
    orgId: int("org_id").notNull(),
    kind: mysqlEnum("kind", ["stylised_ai_simulated", "creator_footage", "none"]).notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    styleTag: varchar("style_tag", { length: 80 }),
    assets: json("assets")
      .$type<{
        avatarColor: string;
        accentColor: string;
        outfit: string;
        illustrationKey: string;
        previewUrl?: string;
      }>()
      .notNull(),
    consentId: int("consent_id"),
    aiLabelRequired: boolean("ai_label_required").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => [index("presenters_org_idx").on(t.orgId)]
);

export const templates = mysqlTable(
  "templates",
  {
    id: int("id").autoincrement().primaryKey(),
    key: varchar("key", { length: 80 }).notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    description: text("description").notNull(),
    aspectRatios: json("aspect_ratios").$type<string[]>().notNull(),
    scenes: json("scenes")
      .$type<Array<{ id: string; label: string; durationS: number; layout: string }>>()
      .notNull(),
    version: int("version").default(1).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => [uniqueIndex("templates_key_idx").on(t.key)]
);

export const timelines = mysqlTable(
  "timelines",
  {
    id: int("id").autoincrement().primaryKey(),
    orgId: int("org_id").notNull(),
    scriptId: int("script_id").notNull(),
    templateId: int("template_id").notNull(),
    presenterId: int("presenter_id"),
    voiceId: int("voice_id"),
    musicKey: varchar("music_key", { length: 80 }).default("warm-tabla-pulse").notNull(),
    aspectRatio: mysqlEnum("aspect_ratio", ["9:16", "4:5", "1:1"]).default("9:16").notNull(),
    scenes: json("scenes")
      .$type<
        Array<{
          id: string;
          label: string;
          startMs: number;
          endMs: number;
          text: string;
          productImageUrl?: string;
          layout: string;
        }>
      >()
      .notNull(),
    captions: json("captions")
      .$type<Array<{ startMs: number; endMs: number; text: string }>>()
      .notNull(),
    edits: json("edits")
      .$type<{
        captionStyle: "bold-box" | "clean-shadow" | "kesar-highlight";
        safeZonePreset: "reels" | "shorts" | "both";
        musicVolume: number;
        voiceSpeed: number;
      }>()
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => [index("timelines_org_idx").on(t.orgId), index("timelines_script_idx").on(t.scriptId)]
);

// ---------------------------------------------------------------------------
// 4. Rendering & Delivery
// ---------------------------------------------------------------------------

export const jobs = mysqlTable(
  "jobs",
  {
    id: int("id").autoincrement().primaryKey(),
    orgId: int("org_id").notNull(),
    kind: varchar("kind", { length: 64 }).notNull(),
    payload: json("payload").$type<Record<string, unknown>>().notNull(),
    status: mysqlEnum("status", ["queued", "running", "completed", "failed"]).default("queued").notNull(),
    attempts: int("attempts").default(0).notNull(),
    maxAttempts: int("max_attempts").default(3).notNull(),
    lockedBy: varchar("locked_by", { length: 80 }),
    lockedUntil: timestamp("locked_until"),
    priority: int("priority").default(5).notNull(),
    runAfter: timestamp("run_after").defaultNow().notNull(),
    error: text("error"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => [index("jobs_org_idx").on(t.orgId), index("jobs_status_idx").on(t.status)]
);

export const renders = mysqlTable(
  "renders",
  {
    id: int("id").autoincrement().primaryKey(),
    orgId: int("org_id").notNull(),
    timelineId: int("timeline_id").notNull(),
    scriptId: int("script_id").notNull(),
    brandId: int("brand_id").notNull(),
    aspectRatio: mysqlEnum("aspect_ratio", ["9:16", "4:5", "1:1"]).default("9:16").notNull(),
    status: mysqlEnum("status", ["queued", "rendering", "ready", "failed", "approved", "exported"])
      .default("queued")
      .notNull(),
    framesDone: int("frames_done").default(0).notNull(),
    framesTotal: int("frames_total").default(600).notNull(),
    durationMs: int("duration_ms").default(20000).notNull(),
    filePath: varchar("file_path", { length: 512 }),
    thumbnailPath: varchar("thumbnail_path", { length: 512 }),
    captionsPath: varchar("captions_path", { length: 512 }),
    watermark: boolean("watermark").default(true).notNull(),
    aiLabelIncluded: boolean("ai_label_included").default(true).notNull(),
    checksum: varchar("checksum", { length: 64 }),
    errorLog: text("error_log"),
    lockedImmutable: boolean("locked_immutable").default(false).notNull(),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => [
    index("renders_org_idx").on(t.orgId),
    index("renders_timeline_idx").on(t.timelineId),
    index("renders_status_idx").on(t.status),
  ]
);

export const batches = mysqlTable(
  "batches",
  {
    id: int("id").autoincrement().primaryKey(),
    orgId: int("org_id").notNull(),
    brandId: int("brand_id").notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    renderIds: json("render_ids").$type<number[]>().notNull(),
    status: mysqlEnum("status", ["draft", "in_review", "approved", "exported"]).default("draft").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => [index("batches_org_idx").on(t.orgId)]
);

export const exportsTable = mysqlTable(
  "exports",
  {
    id: int("id").autoincrement().primaryKey(),
    orgId: int("org_id").notNull(),
    batchId: int("batch_id").notNull(),
    zipPath: varchar("zip_path", { length: 512 }).notNull(),
    naming: json("naming").$type<Array<{ renderId: number; filename: string; variantCode: string }>>().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("exports_org_idx").on(t.orgId)]
);

export const reviewLinks = mysqlTable(
  "review_links",
  {
    id: int("id").autoincrement().primaryKey(),
    orgId: int("org_id").notNull(),
    batchId: int("batch_id").notNull(),
    tokenHash: varchar("token_hash", { length: 64 }).notNull(),
    demoPlainToken: varchar("demo_plain_token", { length: 128 }),
    expiresAt: timestamp("expires_at").notNull(),
    revokedAt: timestamp("revoked_at"),
    views: int("views").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("review_links_org_idx").on(t.orgId), uniqueIndex("review_links_token_idx").on(t.tokenHash)]
);

export const reviewComments = mysqlTable(
  "review_comments",
  {
    id: int("id").autoincrement().primaryKey(),
    orgId: int("org_id").notNull(),
    renderId: int("render_id").notNull(),
    author: varchar("author", { length: 120 }).notNull(),
    timecodeMs: int("timecode_ms").default(0).notNull(),
    body: text("body").notNull(),
    resolved: boolean("resolved").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("review_comments_org_idx").on(t.orgId), index("review_comments_render_idx").on(t.renderId)]
);

export const approvals = mysqlTable(
  "approvals",
  {
    id: int("id").autoincrement().primaryKey(),
    orgId: int("org_id").notNull(),
    renderId: int("render_id").notNull(),
    approvedBy: varchar("approved_by", { length: 160 }).notNull(),
    viaReviewLink: boolean("via_review_link").default(false).notNull(),
    decision: mysqlEnum("decision", ["approved", "changes_requested"]).default("approved").notNull(),
    note: text("note"),
    at: timestamp("at").defaultNow().notNull(),
  },
  (t) => [index("approvals_org_idx").on(t.orgId), index("approvals_render_idx").on(t.renderId)]
);

// ---------------------------------------------------------------------------
// 5. Results & Learning
// ---------------------------------------------------------------------------

export const adImports = mysqlTable(
  "ad_imports",
  {
    id: int("id").autoincrement().primaryKey(),
    orgId: int("org_id").notNull(),
    source: mysqlEnum("source", ["ads_manager_csv", "meta_simulated"]).notNull(),
    filename: varchar("filename", { length: 255 }),
    rows: int("rows").default(0).notNull(),
    matched: int("matched").default(0).notNull(),
    unmatched: json("unmatched").$type<Array<{ adName: string; spend: number; impressions: number }>>().notNull(),
    columnMap: json("column_map").$type<Record<string, string>>(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("ad_imports_org_idx").on(t.orgId)]
);

export const adMetrics = mysqlTable(
  "ad_metrics",
  {
    id: int("id").autoincrement().primaryKey(),
    orgId: int("org_id").notNull(),
    importId: int("import_id"),
    variantCode: varchar("variant_code", { length: 32 }).notNull(),
    metricDate: varchar("metric_date", { length: 16 }).notNull(),
    impressions: int("impressions").default(0).notNull(),
    reach: int("reach").default(0).notNull(),
    plays3s: int("plays_3s").default(0).notNull(),
    thruplays: int("thruplays").default(0).notNull(),
    linkClicks: int("link_clicks").default(0).notNull(),
    spend: double("spend").default(0).notNull(),
    results: int("results").default(0).notNull(),
    platform: varchar("platform", { length: 40 }).default("Reels").notNull(),
    placement: varchar("placement", { length: 64 }).default("Vertical feed").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("ad_metrics_org_idx").on(t.orgId), index("ad_metrics_variant_idx").on(t.variantCode)]
);

export const hookStats = mysqlTable(
  "hook_stats",
  {
    id: int("id").autoincrement().primaryKey(),
    orgId: int("org_id").notNull(),
    category: varchar("category", { length: 40 }).notNull(),
    language: mysqlEnum("language", ["en", "hi", "kn", "ta", "te"]).notNull(),
    hookArchetype: varchar("hook_archetype", { length: 80 }).notNull(),
    impressions: int("impressions").default(0).notNull(),
    plays3s: int("plays_3s").default(0).notNull(),
    thruplays: int("thruplays").default(0).notNull(),
    clicks: int("clicks").default(0).notNull(),
    spend: double("spend").default(0).notNull(),
    results: int("results").default(0).notNull(),
    alpha: double("alpha").default(1).notNull(),
    beta: double("beta").default(1).notNull(),
    posterior: json("posterior")
      .$type<{
        hookRateMean: number;
        hookRateLow90: number;
        hookRateHigh90: number;
        baselineHookRate: number;
        ctrMean: number;
        holdRate: number;
        cpa: number;
        verdict: "winner" | "loser" | "insufficient_data" | "neutral";
      }>()
      .notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => [index("hook_stats_org_idx").on(t.orgId)]
);

export const recommendations = mysqlTable(
  "recommendations",
  {
    id: int("id").autoincrement().primaryKey(),
    orgId: int("org_id").notNull(),
    brandId: int("brand_id").notNull(),
    batchSuggestion: json("batch_suggestion")
      .$type<{
        language: string;
        hookArchetype: string;
        category: string;
        suggestedCount: number;
        productId?: number;
      }>()
      .notNull(),
    reason: text("reason").notNull(),
    appliedAt: timestamp("applied_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("recommendations_org_idx").on(t.orgId)]
);

// ---------------------------------------------------------------------------
// 6. System
// ---------------------------------------------------------------------------

export const integrations = mysqlTable(
  "integrations",
  {
    id: int("id").autoincrement().primaryKey(),
    orgId: int("org_id").notNull(),
    kind: mysqlEnum("kind", ["meta_ads", "presenter_provider", "voice_provider", "email"]).notNull(),
    status: mysqlEnum("status", ["connected", "disconnected", "error"]).default("connected").notNull(),
    simulated: boolean("simulated").default(true).notNull(),
    settings: json("settings").$type<Record<string, unknown>>().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => [index("integrations_org_idx").on(t.orgId)]
);

export const outbox = mysqlTable(
  "outbox",
  {
    id: int("id").autoincrement().primaryKey(),
    orgId: int("org_id"),
    toEmail: varchar("to_email", { length: 320 }).notNull(),
    subject: varchar("subject", { length: 240 }).notNull(),
    body: text("body").notNull(),
    kind: varchar("kind", { length: 64 }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("outbox_org_idx").on(t.orgId)]
);

export const usageEvents = mysqlTable(
  "usage_events",
  {
    id: int("id").autoincrement().primaryKey(),
    orgId: int("org_id"),
    kind: varchar("kind", { length: 64 }).notNull(),
    amount: int("amount").default(1).notNull(),
    meta: json("meta").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("usage_events_org_idx").on(t.orgId)]
);

export const notifications = mysqlTable(
  "notifications",
  {
    id: int("id").autoincrement().primaryKey(),
    orgId: int("org_id").notNull(),
    userId: int("user_id"),
    title: varchar("title", { length: 160 }).notNull(),
    body: text("body").notNull(),
    readAt: timestamp("read_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("notifications_org_idx").on(t.orgId)]
);

export const auditLog = mysqlTable(
  "audit_log",
  {
    id: int("id").autoincrement().primaryKey(),
    orgId: int("org_id"),
    userId: int("user_id"),
    action: varchar("action", { length: 100 }).notNull(),
    entityType: varchar("entity_type", { length: 64 }).notNull(),
    entityId: varchar("entity_id", { length: 64 }),
    details: json("details").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("audit_log_org_idx").on(t.orgId)]
);

export const jobRuns = mysqlTable("job_runs", {
  id: int("id").autoincrement().primaryKey(),
  jobName: varchar("job_name", { length: 100 }).notNull(),
  status: mysqlEnum("status", ["running", "ok", "failed"]).notNull(),
  summary: text("summary"),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  finishedAt: timestamp("finished_at"),
});

export const demoVideo = mysqlTable("demo_video", {
  id: int("id").autoincrement().primaryKey(),
  version: varchar("version", { length: 32 }).notNull(),
  files: json("files")
    .$type<{
      mp4_1080p: string;
      mp4_720p: string;
      webm_1080p?: string;
    }>()
    .notNull(),
  captionsPath: varchar("captions_path", { length: 512 }).notNull(),
  chaptersPath: varchar("chapters_path", { length: 512 }).notNull(),
  posterPath: varchar("poster_path", { length: 512 }).notNull(),
  transcript: text("transcript").notNull(),
  chapters: json("chapters")
    .$type<Array<{ title: string; startS: number; endS: number }>>()
    .notNull(),
  durationS: int("duration_s").notNull(),
  recordedAt: timestamp("recorded_at").defaultNow().notNull(),
  appVersion: varchar("app_version", { length: 32 }).notNull(),
});
