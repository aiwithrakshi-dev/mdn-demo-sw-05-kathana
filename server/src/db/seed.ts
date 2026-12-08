/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { faker } from "@faker-js/faker";
import { eq } from "drizzle-orm";
import { getDb, schema } from "./client";
import { encryptSensitive, hashPassword, sha256 } from "../lib/crypto";
import { DEMO_STORE_PRODUCTS } from "../domain/demoStore";
import { generateScriptsForLanguage } from "../domain/scriptGenerator";
import { computeHookPosterior } from "../domain/learning";
import { renderAdVideo, RENDERS_DIR } from "../../../render/renderer";
import { CREDIT, type AspectRatio, type LanguageCode } from "../../../shared/credits";

const HOOK_FAMILIES = [
  {
    key: "question",
    name: "Direct Question",
    family: "question",
    description: "Opens with a relatable everyday question for Indian buyers.",
    categoryFit: ["food", "beauty", "fashion", "home"],
    patterns: {
      en: "Still paying extra for {product} that doesn't last the week?",
      hi: "क्या आप अभी भी रोज़ाना के लिए सही {product} ढूंढ रहे हैं?",
      kn: "ನಿಮ್ಮ ದಿನನಿತ್ಯದ ಬಳಕೆಗೆ ಸರಿಯಾದ {product} ಇನ್ನೂ ಹುಡುಕುತ್ತಿದ್ದೀರಾ?",
      ta: "தினசரி பயன்பாட்டிற்கு சரியான {product} இன்னும் தேடுகிறீர்களா?",
      te: "రోజువారీ వాడకానికి సరైన {product} ఇంకా వెతుకుతున్నారా?",
    },
  },
  {
    key: "verifiable_fact",
    name: "Verifiable Fact",
    family: "fact",
    description: "Leads with a concrete, sourced specification or ingredient ratio.",
    categoryFit: ["food", "beauty", "home", "fashion"],
    patterns: {
      en: "Look at the label on {brand}'s {product} before you buy.",
      hi: "खरीदने से पहले {brand} के {product} का असली लेबल देखें।",
      kn: "ಖರೀದಿಸುವ ಮೊದಲು {brand} ನ {product} ವಿವರಗಳನ್ನು ಒಮ್ಮೆ ನೋಡಿ.",
      ta: "வாங்கும் முன் {brand} வழங்கும் {product} விவரங்களை பாருங்கள்.",
      te: "కొనే ముందు {brand} యొక్క {product} వివరాలను ఒకసారి చూడండి.",
    },
  },
  {
    key: "problem_fix",
    name: "Problem Then Fix",
    family: "problem_fix",
    description: "Names a familiar daily annoyance and shows the practical switch.",
    categoryFit: ["beauty", "home", "food", "fashion"],
    patterns: {
      en: "Tired of flat mornings? Here is why kitchens switch to {product}.",
      hi: "रोज़ की वही परेशानी? देखिए लोग {product} पर क्यों स्विच कर रहे हैं।",
      kn: "ಪ್ರತಿದಿನ ಅದೇ ತೊಂದರೆಯೇ? {product} ಯಾಕೆ ಉತ್ತಮ ಆಯ್ಕೆ ನೋಡಿ.",
      ta: "தினமும் இதே சிரமமா? {product} ஏன் சரியான மாற்றம் பாருங்கள்.",
      te: "రోజూ ఇదే ఇబ్బందా? {product} ఎందుకు మంచి మార్పో చూడండి.",
    },
  },
  {
    key: "price_reveal",
    name: "Price Reveal",
    family: "price_reveal",
    description: "Anchors value early with the exact verified store price.",
    categoryFit: ["food", "fashion", "home", "beauty"],
    patterns: {
      en: "Honest value at {price} — here is what you get with {product}.",
      hi: "सिर्फ {price} में — देखिए {product} के साथ क्या मिलता है।",
      kn: "ಕೇವಲ {price} ಗೆ — {product} ನಲ್ಲಿ ಏನೆಲ್ಲಾ ಇದೆ ನೋಡಿ.",
      ta: "வெறும் {price} விலையில் — {product} உடன் என்ன கிடைக்கும் பாருங்கள்.",
      te: "కేవలం {price} ధరలో — {product} తో ఏం వస్తుందో చూడండి.",
    },
  },
  {
    key: "unboxing",
    name: "First-Look Unboxing",
    family: "unboxing",
    description: "Opens straight on the tactile package and texture details.",
    categoryFit: ["fashion", "home", "food", "beauty"],
    patterns: {
      en: "Unboxing {brand}'s {product} — first thing you notice is the finish.",
      hi: "{brand} का {product} अनबॉक्स करते ही क्वालिटी साफ दिखती है।",
      kn: "{brand} ನ {product} ತೆರೆದ ತಕ್ಷಣ ಗುಣಮಟ್ಟ ಕಾಣಿಸುತ್ತದೆ.",
      ta: "{brand} வழங்கும் {product} பிரித்த உடனே தரம் தெரியும்.",
      te: "{brand} యొక్క {product} ఓపెన్ చేయగానే నాణ్యత కనిపిస్తుంది.",
    },
  },
  {
    key: "three_reasons",
    name: "Three Reasons",
    family: "three_reasons",
    description: "Structures three concise, fact-checked points in 20 seconds.",
    categoryFit: ["fashion", "beauty", "food", "home"],
    patterns: {
      en: "Three practical reasons families pick {product} from {brand}.",
      hi: "तीन साफ वजहें जिनकी वजह से लोग {brand} का {product} चुनते हैं।",
      kn: "{brand} ನ {product} ಆಯ್ಕೆ ಮಾಡಲು ಮೂರು ಪ್ರಮುಖ ಕಾರಣಗಳು.",
      ta: "{brand} இன் {product} தேர்வு செய்ய மூன்று முக்கிய காரணங்கள்.",
      te: "{brand} యొక్క {product} ఎంచుకోవడానికి మూడు ముఖ్య కారణాలు.",
    },
  },
  {
    key: "myth_buster",
    name: "Myth Buster",
    family: "myth_buster",
    description: "Corrects a common buyer misconception without naming competitors.",
    categoryFit: ["beauty", "home", "food"],
    patterns: {
      en: "A common myth about everyday {product} — let's check the facts.",
      hi: "{product} को लेकर एक आम गलतफहमी — आइए असली तथ्य देखें।",
      kn: "{product} ಬಗ್ಗೆ ಇರುವ ಸಾಮಾನ್ಯ ತಪ್ಪು ಕಲ್ಪನೆ — ನಿಜಾಂಶ ನೋಡಿ.",
      ta: "{product} பற்றிய பொதுவான தவறான கருத்து — உண்மையைப் பாருங்கள்.",
      te: "{product} గురించి ఉన్న సాధారణ అపోహ — అసలు నిజం చూడండి.",
    },
  },
  {
    key: "festival_moment",
    name: "Festival & Gifting Moment",
    family: "festival",
    description: "Frames the product for Diwali, Ugadi, Pongal, or family visits.",
    categoryFit: ["fashion", "food", "home"],
    patterns: {
      en: "Getting ready for family visits? {product} by {brand} fits right in.",
      hi: "त्योहार और परिवार के मिलन के लिए {brand} का {product} खास है।",
      kn: "ಹಬ್ಬ ಮತ್ತು ಕುಟುಂಬದ ಭೇಟಿಗೆ {brand} ನ {product} ಸೂಕ್ತವಾಗಿದೆ.",
      ta: "பண்டிகை மற்றும் குடும்ப சந்திப்புகளுக்கு {brand} {product} சிறந்தது.",
      te: "పండుగలు మరియు కుటుంబ వేడుకలకు {brand} {product} చక్కగా సరిపోతుంది.",
    },
  },
  {
    key: "unnamed_comparison",
    name: "Ordinary vs Craft",
    family: "comparison",
    description: "Contrasts generic mass-market habits against verified craft details.",
    categoryFit: ["food", "home", "fashion", "beauty"],
    patterns: {
      en: "Why ordinary options fall short next to {product} at {price}.",
      hi: "आम विकल्पों से अलग क्यों है {brand} का {product}।",
      kn: "ಸಾಮಾನ್ಯ ಆಯ್ಕೆಗಳಿಗಿಂತ {brand} ನ {product} ಯಾಕೆ ಭಿನ್ನವಾಗಿದೆ.",
      ta: "சாதாரண தயாரிப்புகளை விட {brand} {product} ஏன் வேறுபட்டது.",
      te: "సాధారణ ఎంపికల కంటే {brand} {product} ఎందుకు భిన్నమైనది.",
    },
  },
  {
    key: "regional_pride",
    name: "Regional Craft Pride",
    family: "regional_pride",
    description: "Celebrates provenance such as Chikmagalur, Ilkal, Bagru, or Mysuru.",
    categoryFit: ["food", "fashion", "home", "beauty"],
    patterns: {
      en: "Crafted with regional care — meet {product} from {brand}.",
      hi: "असली देसी कारीगरी के साथ — मिलिए {brand} के {product} से।",
      kn: "ನಮ್ಮ ನಾಡಿನ ಪರಂಪರೆಯ ಸ್ಪರ್ಶ — {brand} ನ {product}.",
      ta: "நம்ம ஊர் பாரம்பரிய தரத்துடன் — {brand} வழங்கும் {product}.",
      te: "మన ప్రాంతపు అసలైన నాణ్యతతో — {brand} అందించే {product}.",
    },
  },
];

function build40Hooks() {
  const suffixes = [
    { suffix: "", label: "" },
    { suffix: "_fast", label: " (Fast Cut)" },
    { suffix: "_story", label: " (Everyday Story)" },
    { suffix: "_detail", label: " (Close-Up)" },
  ];
  const all: Array<typeof HOOK_FAMILIES[number]> = [];
  for (const base of HOOK_FAMILIES) {
    for (const s of suffixes) {
      all.push({
        ...base,
        key: `${base.key}${s.suffix}`,
        name: `${base.name}${s.label}`,
      });
    }
  }
  return all;
}

const TEMPLATES_SEED = [
  {
    key: "hook-demo",
    name: "Hook & Demo",
    description: "3-second bold hook into hands-on product proof and clear price CTA.",
    aspectRatios: ["9:16", "4:5", "1:1"],
    scenes: [
      { id: "s1", label: "Hook", durationS: 3, layout: "split-top" },
      { id: "s2", label: "Demo", durationS: 7, layout: "product-hero" },
      { id: "s3", label: "Detail", durationS: 6, layout: "feature-card" },
      { id: "s4", label: "CTA", durationS: 4, layout: "end-card" },
    ],
  },
  {
    key: "problem-fix",
    name: "Problem to Fix",
    description: "Opens on the daily pain point, cuts cleanly to the verified solution.",
    aspectRatios: ["9:16", "4:5", "1:1"],
    scenes: [
      { id: "s1", label: "Problem", durationS: 3, layout: "caption-center" },
      { id: "s2", label: "Switch", durationS: 6, layout: "presenter-pip" },
      { id: "s3", label: "Proof", durationS: 7, layout: "product-hero" },
      { id: "s4", label: "Offer", durationS: 4, layout: "end-card" },
    ],
  },
  {
    key: "price-reveal",
    name: "Price Reveal",
    description: "Leads with value-per-use math and exact ₹ price tag.",
    aspectRatios: ["9:16", "4:5", "1:1"],
    scenes: [
      { id: "s1", label: "Price Hook", durationS: 3, layout: "price-badge" },
      { id: "s2", label: "What's Inside", durationS: 6, layout: "product-hero" },
      { id: "s3", label: "Fact Check", durationS: 7, layout: "feature-card" },
      { id: "s4", label: "Order Now", durationS: 4, layout: "end-card" },
    ],
  },
  {
    key: "three-reasons",
    name: "Three Reasons",
    description: "Rapid three-beat checklist built for Reels and Shorts retention.",
    aspectRatios: ["9:16", "4:5", "1:1"],
    scenes: [
      { id: "s1", label: "Reason 1", durationS: 4, layout: "list-card" },
      { id: "s2", label: "Reason 2", durationS: 5, layout: "list-card" },
      { id: "s3", label: "Reason 3", durationS: 6, layout: "list-card" },
      { id: "s4", label: "CTA", durationS: 5, layout: "end-card" },
    ],
  },
  {
    key: "unboxing",
    name: "Unboxing",
    description: "Tactile first-look reveal highlighting packaging, weight and texture.",
    aspectRatios: ["9:16", "4:5", "1:1"],
    scenes: [
      { id: "s1", label: "Parcel", durationS: 3, layout: "product-hero" },
      { id: "s2", label: "Texture", durationS: 6, layout: "feature-card" },
      { id: "s3", label: "Specs", durationS: 7, layout: "split-top" },
      { id: "s4", label: "CTA", durationS: 4, layout: "end-card" },
    ],
  },
  {
    key: "festival-offer",
    name: "Festival Offer",
    description: "Warm festive framing with clear offer terms and statutory disclosures.",
    aspectRatios: ["9:16", "4:5", "1:1"],
    scenes: [
      { id: "s1", label: "Occasion", durationS: 3, layout: "caption-center" },
      { id: "s2", label: "Showcase", durationS: 7, layout: "product-hero" },
      { id: "s3", label: "Details", durationS: 6, layout: "feature-card" },
      { id: "s4", label: "Festive CTA", durationS: 4, layout: "end-card" },
    ],
  },
];

export async function seedAll(options: { forceResetDemo?: boolean; renderSamples?: boolean } = {}) {
  faker.seed(13);
  const db = getDb();

  // Check if already seeded
  const existingOrgs = await db.select().from(schema.organizations);
  if (existingOrgs.length > 0 && !options.forceResetDemo) {
    console.log("[seed] Database already seeded. Skipping (use forceResetDemo to re-seed).");
    return { skipped: true };
  }

  if (options.forceResetDemo) {
    // Wipe demo org data cleanly while preserving non-demo orgs
    const demoOrgs = existingOrgs.filter((o) => o.isDemo);
    for (const org of demoOrgs) {
      await db.delete(schema.approvals).where(eq(schema.approvals.orgId, org.id));
      await db.delete(schema.reviewComments).where(eq(schema.reviewComments.orgId, org.id));
      await db.delete(schema.reviewLinks).where(eq(schema.reviewLinks.orgId, org.id));
      await db.delete(schema.exportsTable).where(eq(schema.exportsTable.orgId, org.id));
      await db.delete(schema.batches).where(eq(schema.batches.orgId, org.id));
      await db.delete(schema.renders).where(eq(schema.renders.orgId, org.id));
      await db.delete(schema.timelines).where(eq(schema.timelines.orgId, org.id));
      await db.delete(schema.claims).where(eq(schema.claims.orgId, org.id));
      await db.delete(schema.scripts).where(eq(schema.scripts.orgId, org.id));
      await db.delete(schema.productFacts).where(eq(schema.productFacts.orgId, org.id));
      await db.delete(schema.products).where(eq(schema.products.orgId, org.id));
      await db.delete(schema.brands).where(eq(schema.brands.orgId, org.id));
      await db.delete(schema.presenters).where(eq(schema.presenters.orgId, org.id));
      await db.delete(schema.voices).where(eq(schema.voices.orgId, org.id));
      await db.delete(schema.consents).where(eq(schema.consents.orgId, org.id));
      await db.delete(schema.adMetrics).where(eq(schema.adMetrics.orgId, org.id));
      await db.delete(schema.adImports).where(eq(schema.adImports.orgId, org.id));
      await db.delete(schema.hookStats).where(eq(schema.hookStats.orgId, org.id));
      await db.delete(schema.recommendations).where(eq(schema.recommendations.orgId, org.id));
      await db.delete(schema.integrations).where(eq(schema.integrations.orgId, org.id));
      await db.delete(schema.notifications).where(eq(schema.notifications.orgId, org.id));
      await db.delete(schema.auditLog).where(eq(schema.auditLog.orgId, org.id));
      await db.delete(schema.memberships).where(eq(schema.memberships.orgId, org.id));
      await db.delete(schema.organizations).where(eq(schema.organizations.id, org.id));
    }
  }

  // 1. Seed 40 Hook Archetypes (idempotent upsert)
  const hooks40 = build40Hooks();
  for (const h of hooks40) {
    await db
      .insert(schema.hookArchetypes)
      .values({
        key: h.key,
        name: h.name,
        family: h.family,
        description: h.description,
        patterns: h.patterns,
        categoryFit: h.categoryFit,
        needsNativeReview: true,
        active: true,
      })
      .onDuplicateKeyUpdate({ set: { name: h.name } });
  }
  const dbHooks = await db.select().from(schema.hookArchetypes);

  // 2. Seed 6 Templates
  for (const tpl of TEMPLATES_SEED) {
    await db
      .insert(schema.templates)
      .values(tpl)
      .onDuplicateKeyUpdate({ set: { name: tpl.name } });
  }
  const dbTemplates = await db.select().from(schema.templates);

  // 3. Seed 6 Demo Users
  const demoPasswordHash = await hashPassword("Demo@12345");
  const demoUsersDef = [
    { email: "owner@kesari.demo", name: "Ananya Rao", platformRole: "user" as const },
    { email: "creative@kesari.demo", name: "Karthik Nair", platformRole: "user" as const },
    { email: "editor@kesari.demo", name: "Meera Krishnan", platformRole: "user" as const },
    { email: "analyst@kesari.demo", name: "Rohan Deshmukh", platformRole: "user" as const },
    { email: "owner@nimbe.demo", name: "Divya Shetty", platformRole: "user" as const },
    { email: "admin@kathana.demo", name: "Vikramaditya Menon", platformRole: "admin" as const },
  ];

  const userMap = new Map<string, number>();
  for (const u of demoUsersDef) {
    await db
      .insert(schema.users)
      .values({
        email: u.email,
        name: u.name,
        passwordHash: demoPasswordHash,
        platformRole: u.platformRole,
        locale: "en",
        theme: "dark",
      })
      .onDuplicateKeyUpdate({ set: { name: u.name, passwordHash: demoPasswordHash, failedLogins: 0, lockedUntil: null } });
    const [row] = await db.select().from(schema.users).where(eq(schema.users.email, u.email));
    userMap.set(u.email, row.id);
  }

  // 4. Seed 2 Demo Organizations
  const [kesariOrgRes] = await db.insert(schema.organizations).values({
    kind: "agency",
    name: "Kesari Creative Co., Bengaluru",
    slug: "kesari-creative",
    namingConvention: "{brand}_{lang}_{hook}_{code}_{ratio}",
    languages: ["en", "hi", "kn", "ta", "te"],
    watermarkOn: true,
    creditsUsed: 140,
    creditsLimit: 500,
    isDemo: true,
    onboardingComplete: true,
  });
  const kesariOrgId = Number(kesariOrgRes.insertId);

  const [nimbeOrgRes] = await db.insert(schema.organizations).values({
    kind: "brand",
    name: "Nimbe Naturals",
    slug: "nimbe-naturals",
    namingConvention: "{brand}_{lang}_{hook}_{code}_{ratio}",
    languages: ["en", "hi", "kn"],
    watermarkOn: true,
    creditsUsed: 18,
    creditsLimit: 250,
    isDemo: true,
    onboardingComplete: true,
  });
  const nimbeOrgId = Number(nimbeOrgRes.insertId);

  // Memberships
  await db.insert(schema.memberships).values([
    { orgId: kesariOrgId, userId: userMap.get("owner@kesari.demo")!, role: "owner", status: "active" },
    { orgId: kesariOrgId, userId: userMap.get("creative@kesari.demo")!, role: "creative_lead", status: "active" },
    { orgId: kesariOrgId, userId: userMap.get("editor@kesari.demo")!, role: "editor", status: "active" },
    { orgId: kesariOrgId, userId: userMap.get("analyst@kesari.demo")!, role: "analyst", status: "active" },
    { orgId: nimbeOrgId, userId: userMap.get("owner@nimbe.demo")!, role: "owner", status: "active" },
  ]);

  // Integrations (Simulated)
  for (const orgId of [kesariOrgId, nimbeOrgId]) {
    await db.insert(schema.integrations).values([
      { orgId, kind: "meta_ads", status: "connected", simulated: true, settings: { accountName: "Demo Ad Account (Simulated)" } },
      { orgId, kind: "presenter_provider", status: "connected", simulated: true, settings: { mode: "stylised-2d-gsap" } },
      { orgId, kind: "voice_provider", status: "connected", simulated: true, settings: { engine: "espeak-ng-local" } },
      { orgId, kind: "email", status: "connected", simulated: true, settings: { mode: "demo-outbox" } },
    ]);
  }

  // 5. Seed Brands & Products for Kesari Creative Co. (all 4 brands, 8 products)
  const brandDefs = [
    {
      name: "Mysore Filter Coffee Co.",
      category: "food" as const,
      kit: {
        primaryColor: "#D97736",
        secondaryColor: "#231914",
        captionFont: "Baloo Tamma 2",
        tone: "Warm South Indian morning hospitality, concrete roast facts",
        bannedWords: ["miracle", "cure", "No. 1"],
      },
      disclosures: {
        paidPartnershipText: "Ad · Mysore Filter Coffee Co.",
        offerTerms: "Free delivery above ₹599. Prices incl. GST.",
        statutoryLines: ["FSSAI Lic. 11220000000101 (Demo)"],
      },
      substantiation: [{ note: "80:20 Chikmagalur Arabica Peaberry blend verified by roastery batch sheet." }],
    },
    {
      name: "Chandrika Ethnic Wear",
      category: "fashion" as const,
      kit: {
        primaryColor: "#D4633F",
        secondaryColor: "#241614",
        captionFont: "Baloo 2",
        tone: "Editorial, breathable fabric details, respectful of handloom artisans",
        bannedWords: ["cheap", "guaranteed"],
      },
      disclosures: {
        paidPartnershipText: "Ad · Chandrika Ethnic Wear",
        offerTerms: "7-day free size exchange. T&C apply.",
        statutoryLines: [],
      },
      substantiation: [{ note: "70/30 Chanderi cotton-silk composition certified by weaver cooperative." }],
    },
    {
      name: "Nimbe Naturals",
      category: "beauty" as const,
      kit: {
        primaryColor: "#9CC93E",
        secondaryColor: "#192014",
        captionFont: "Baloo 2",
        tone: "Calm, ingredient-first skincare; zero medical or instant-cure claims",
        bannedWords: ["clears acne", "fairness", "whitening", "miracle", "3 days"],
      },
      disclosures: {
        paidPartnershipText: "Ad · Nimbe Naturals",
        offerTerms: "Cosmetic cleanser. Patch test recommended.",
        statutoryLines: ["Individual results vary. Not a medical treatment."],
      },
      substantiation: [{ note: "pH 5.5 lab test report #NN-2026-04 on file." }],
    },
    {
      name: "Kaveri Cookware",
      category: "home" as const,
      kit: {
        primaryColor: "#E68A3E",
        secondaryColor: "#1D1A18",
        captionFont: "Baloo Thambi 2",
        tone: "Sturdy, kitchen-tested, generational cookware honesty",
        bannedWords: ["indestructible", "lifetime guarantee"],
      },
      disclosures: {
        paidPartnershipText: "Ad · Kaveri Cookware",
        offerTerms: "Pre-seasoned with gingelly oil. T&C apply.",
        statutoryLines: [],
      },
      substantiation: [{ note: "3.1 kg weight and 4.5 mm thickness verified per foundry QC." }],
    },
  ];

  const kesariBrandIds = new Map<string, number>();
  for (const b of brandDefs) {
    const [res] = await db.insert(schema.brands).values({ orgId: kesariOrgId, ...b });
    kesariBrandIds.set(b.name, Number(res.insertId));
  }

  // Consents, Presenters & Voices for Kesari
  const nextYear = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
  const allKesariBrandIds = Array.from(kesariBrandIds.values());

  const [consent1] = await db.insert(schema.consents).values({
    orgId: kesariOrgId,
    personNameEnc: encryptSensitive("Priya Subramanian"),
    contactEnc: encryptSensitive("+91 90000 01122 | priya.creator@kesari.demo"),
    displayLabel: "Priya S. (Bengaluru Creator)",
    scope: "both",
    brandIds: allKesariBrandIds,
    expiresOn: nextYear,
    documentPath: "/docs/consents/priya-signed-demo.pdf",
  });
  const [consent2] = await db.insert(schema.consents).values({
    orgId: kesariOrgId,
    personNameEnc: encryptSensitive("Arjun Kulkarni"),
    contactEnc: encryptSensitive("+91 90000 01133 | arjun.creator@kesari.demo"),
    displayLabel: "Arjun K. (Mysuru Creator)",
    scope: "both",
    brandIds: [kesariBrandIds.get("Mysore Filter Coffee Co.")!, kesariBrandIds.get("Kaveri Cookware")!],
    expiresOn: nextYear,
    documentPath: "/docs/consents/arjun-signed-demo.pdf",
  });

  const presenterRows = [
    {
      orgId: kesariOrgId,
      kind: "stylised_ai_simulated" as const,
      name: "Kavya (Stylised AI)",
      styleTag: "Warm studio host",
      assets: { avatarColor: "#FF8A3D", accentColor: "#F2C14E", outfit: "Terracotta kurta", illustrationKey: "kavya-2d" },
      aiLabelRequired: true,
    },
    {
      orgId: kesariOrgId,
      kind: "stylised_ai_simulated" as const,
      name: "Raghav (Stylised AI)",
      styleTag: "Kitchen & coffee guide",
      assets: { avatarColor: "#7FB2F5", accentColor: "#5CC98F", outfit: "Linen shirt", illustrationKey: "raghav-2d" },
      aiLabelRequired: true,
    },
    {
      orgId: kesariOrgId,
      kind: "stylised_ai_simulated" as const,
      name: "Nila (Stylised AI)",
      styleTag: "Skincare explainer",
      assets: { avatarColor: "#5CC98F", accentColor: "#C6F432", outfit: "Sage cotton top", illustrationKey: "nila-2d" },
      aiLabelRequired: true,
    },
    {
      orgId: kesariOrgId,
      kind: "stylised_ai_simulated" as const,
      name: "Dev (Stylised AI)",
      styleTag: "Value & spec reviewer",
      assets: { avatarColor: "#F2C14E", accentColor: "#FF8A3D", outfit: "Indigo jacket", illustrationKey: "dev-2d" },
      aiLabelRequired: true,
    },
    {
      orgId: kesariOrgId,
      kind: "creator_footage" as const,
      name: "Priya S. (Consented Creator)",
      styleTag: "Consented studio reel set",
      assets: { avatarColor: "#D4633F", accentColor: "#FF8A3D", outfit: "Handloom cotton", illustrationKey: "creator-priya" },
      consentId: Number(consent1.insertId),
      aiLabelRequired: false,
    },
    {
      orgId: kesariOrgId,
      kind: "creator_footage" as const,
      name: "Arjun K. (Consented Creator)",
      styleTag: "Consented kitchen reel set",
      assets: { avatarColor: "#E0A44B", accentColor: "#7FB2F5", outfit: "Casual cotton", illustrationKey: "creator-arjun" },
      consentId: Number(consent2.insertId),
      aiLabelRequired: false,
    },
  ];
  await db.insert(schema.presenters).values(presenterRows);
  const kesariPresenters = await db.select().from(schema.presenters).where(eq(schema.presenters.orgId, kesariOrgId));

  const voiceDefs: Array<{ language: LanguageCode; name: string; engineVoice: string; kind: "local_tts" | "provider_simulated" }> = [
    { language: "en", name: "Asha — Indian English (Local TTS)", engineVoice: "en-in", kind: "local_tts" },
    { language: "hi", name: "Aarav — Hindi (Local TTS)", engineVoice: "hi", kind: "local_tts" },
    { language: "kn", name: "Deepa — Kannada (Local TTS)", engineVoice: "kn", kind: "local_tts" },
    { language: "ta", name: "Kavin — Tamil (Local TTS)", engineVoice: "ta", kind: "local_tts" },
    { language: "te", name: "Sravani — Telugu (Local TTS)", engineVoice: "te", kind: "local_tts" },
    { language: "en", name: "Studio Warm EN (Simulated Provider)", engineVoice: "en-in", kind: "provider_simulated" },
  ];
  await db.insert(schema.voices).values(
    voiceDefs.map((v) => ({
      orgId: kesariOrgId,
      kind: v.kind,
      language: v.language,
      name: v.name,
      engineVoice: v.engineVoice,
      aiLabelRequired: true,
    }))
  );
  const kesariVoices = await db.select().from(schema.voices).where(eq(schema.voices.orgId, kesariOrgId));

  // Products + Facts for Kesari (all 8 demo-store products)
  const kesariProductMap: Array<{ productId: number; brandId: number; storeProd: typeof DEMO_STORE_PRODUCTS[number]; factIds: number[] }> = [];
  const ownerId = userMap.get("owner@kesari.demo")!;

  for (const sp of DEMO_STORE_PRODUCTS) {
    const brandId = kesariBrandIds.get(sp.brandName)!;
    const [pRes] = await db.insert(schema.products).values({
      orgId: kesariOrgId,
      brandId,
      sourceUrl: `/demo-store/${sp.slug}`,
      title: sp.title,
      description: sp.description,
      price: sp.price,
      mrp: sp.mrp,
      currency: "INR",
      images: [{ url: `/demo-store/img/${sp.slug}.svg`, alt: sp.title, confirmed: true }],
      attributes: { material: sp.material, rating: String(sp.rating) },
      imageRightsConfirmed: true,
    });
    const productId = Number(pRes.insertId);
    const factIds: number[] = [];
    for (const f of sp.facts) {
      const [fRes] = await db.insert(schema.productFacts).values({
        orgId: kesariOrgId,
        productId,
        text: f.text,
        kind: f.kind,
        source: "page_jsonld",
        sourceRef: `/demo-store/${sp.slug}#fact`,
        confirmedBy: ownerId,
      });
      factIds.push(Number(fRes.insertId));
    }
    kesariProductMap.push({ productId, brandId, storeProd: sp, factIds });
  }

  // 6. Generate 320 Scripts for Kesari Creative Co. (8 products × 5 languages × 8 variants = 320)
  const languages: LanguageCode[] = ["en", "hi", "kn", "ta", "te"];
  let variantCounter = 1001;
  const createdScripts: Array<{
    id: number;
    variantCode: string;
    productId: number;
    brandId: number;
    brandCategory: string;
    language: LanguageCode;
    hookArchetype: string;
    lines: Array<{ scene: number; role: string; text: string; factIds: number[]; durationS: number }>;
    cta: string;
  }> = [];

  for (const item of kesariProductMap) {
    const facts = item.storeProd.facts.map((f, idx) => ({ id: item.factIds[idx], text: f.text, kind: f.kind }));
    for (const lang of languages) {
      const drafts = generateScriptsForLanguage({
        productTitle: item.storeProd.title,
        brandName: item.storeProd.brandName,
        brandCategory: item.storeProd.brandCategory,
        bannedWords: [],
        price: item.storeProd.price,
        language: lang,
        durationS: 20,
        count: 8,
        hooks: dbHooks.slice(0, 10).map((h) => ({ key: h.key, name: h.name, patterns: h.patterns })),
        facts,
        startVariantNumber: variantCounter,
      });
      variantCounter += drafts.length;

      for (const d of drafts) {
        const status = d.status === "flagged" ? "flagged" : variantCounter % 3 === 0 ? "draft" : "approved";
        const [sRes] = await db.insert(schema.scripts).values({
          orgId: kesariOrgId,
          productId: item.productId,
          brandId: item.brandId,
          language: d.language,
          hookArchetype: d.hookArchetype,
          angle: d.angle,
          durationS: d.durationS,
          lines: d.lines,
          cta: d.cta,
          status,
          variantCode: d.variantCode,
          version: 1,
          machineTranslated: d.machineTranslated,
        });
        const scriptId = Number(sRes.insertId);
        if (d.claims.length > 0) {
          await db.insert(schema.claims).values(
            d.claims.map((c) => ({
              orgId: kesariOrgId,
              scriptId,
              lineIndex: c.lineIndex,
              factId: c.factId,
              reason: c.reason,
              status: c.status,
            }))
          );
        }
        createdScripts.push({
          id: scriptId,
          variantCode: d.variantCode,
          productId: item.productId,
          brandId: item.brandId,
          brandCategory: item.storeProd.brandCategory,
          language: d.language,
          hookArchetype: d.hookArchetype,
          lines: d.lines,
          cta: d.cta,
        });
      }
    }
  }

  // 7. Create 140 Timelines & Renders for Kesari (and render 5 real MP4 samples across languages & aspect ratios)
  const renderIds: number[] = [];
  const sampleAspectRatios: AspectRatio[] = ["9:16", "4:5", "1:1"];
  let renderedRealCount = 0;

  // Pick 5 flagship scripts (one per language for Mysore Filter Coffee) to render real MP4s
  const flagshipIndices = [0, 8, 16, 24, 32]; // EN, HI, KN, TA, TE of Mysore Peaberry Coffee

  for (let i = 0; i < 140; i++) {
    const sc = createdScripts[i % createdScripts.length];
    const tpl = dbTemplates[i % dbTemplates.length];
    const presenter = kesariPresenters[i % kesariPresenters.length];
    const voice = kesariVoices.find((v) => v.language === sc.language) || kesariVoices[0];
    const ratio = sampleAspectRatios[i % 3];

    let cursorMs = 0;
    const timelineScenes = sc.lines.map((l, idx) => {
      const startMs = cursorMs;
      const endMs = startMs + l.durationS * 1000;
      cursorMs = endMs;
      return {
        id: `scene-${idx + 1}`,
        label: l.role,
        startMs,
        endMs,
        text: l.text,
        layout: tpl.scenes[idx % tpl.scenes.length]?.layout || "product-hero",
      };
    });

    const [tlRes] = await db.insert(schema.timelines).values({
      orgId: kesariOrgId,
      scriptId: sc.id,
      templateId: tpl.id,
      presenterId: presenter.id,
      voiceId: voice.id,
      musicKey: "warm-tabla-pulse",
      aspectRatio: ratio,
      scenes: timelineScenes,
      captions: timelineScenes.map((s) => ({ startMs: s.startMs, endMs: s.endMs, text: s.text })),
      edits: {
        captionStyle: "kesar-highlight",
        safeZonePreset: "reels",
        musicVolume: 0.25,
        voiceSpeed: 1.0,
      },
    });
    const timelineId = Number(tlRes.insertId);

    const status =
      i < 24
        ? "approved"
        : i < 110
          ? "ready"
          : i < 128
            ? "exported"
            : i < 136
              ? "queued"
              : "failed";

    const [rRes] = await db.insert(schema.renders).values({
      orgId: kesariOrgId,
      timelineId,
      scriptId: sc.id,
      brandId: sc.brandId,
      aspectRatio: ratio,
      status,
      framesDone: status === "queued" ? 0 : 600,
      framesTotal: 600,
      durationMs: 20000,
      watermark: true,
      aiLabelIncluded: presenter.aiLabelRequired || voice.aiLabelRequired,
      lockedImmutable: status === "approved" || status === "exported",
      errorLog: status === "failed" ? "Simulated transient encoder timeout — click Retry to re-render." : null,
    });
    const renderId = Number(rRes.insertId);
    renderIds.push(renderId);

    // Render real MP4 for the 5 flagship scripts (one per language, covering 9:16, 4:5, 1:1)
    if (options.renderSamples !== false && flagshipIndices.includes(i)) {
      const prodItem = kesariProductMap.find((p) => p.productId === sc.productId)!;
      const flagshipRatio: AspectRatio =
        renderedRealCount === 0 ? "9:16" : renderedRealCount === 1 ? "4:5" : renderedRealCount === 2 ? "1:1" : "9:16";
      try {
        const out = await renderAdVideo({
          renderId,
          variantCode: sc.variantCode,
          brandName: prodItem.storeProd.brandName,
          brandPrimaryColor: prodItem.storeProd.accentColor,
          productTitle: prodItem.storeProd.title,
          priceText: `₹${prodItem.storeProd.price.toLocaleString("en-IN")}`,
          language: sc.language,
          aspectRatio: flagshipRatio,
          templateName: tpl.name,
          presenterName: presenter.name,
          presenterColor: presenter.assets.avatarColor,
          scenes: sc.lines.map((l) => ({ label: l.role, text: l.text, durationS: l.durationS })),
          cta: sc.cta,
          disclosureText: `Ad · ${prodItem.storeProd.brandName}`,
          aiLabelRequired: true,
          watermarkOn: true,
        });
        await db
          .update(schema.renders)
          .set({
            aspectRatio: flagshipRatio,
            filePath: path.basename(out.mp4Path),
            thumbnailPath: path.basename(out.thumbnailPath),
            captionsPath: path.basename(out.captionsPath),
            durationMs: out.durationMs,
            checksum: out.checksum,
            status: "approved",
          })
          .where(eq(schema.renders.id, renderId));
        renderedRealCount++;
      } catch (err) {
        console.warn(`[seed] Sample render ${renderId} failed:`, err);
      }
    }
  }

  // Link fallback sample MP4 to other ready/approved renders so every video in the demo workspace plays cleanly
  const sampleFiles = fs.existsSync(RENDERS_DIR)
    ? fs.readdirSync(RENDERS_DIR).filter((f) => f.endsWith(".mp4"))
    : [];
  if (sampleFiles.length > 0) {
    const defaultMp4 = sampleFiles[0];
    const defaultThumb = defaultMp4.replace(".mp4", ".png");
    const defaultVtt = defaultMp4.replace(".mp4", ".vtt");
    const allRenders = await db.select().from(schema.renders).where(eq(schema.renders.orgId, kesariOrgId));
    for (const r of allRenders) {
      if (!r.filePath && (r.status === "ready" || r.status === "approved" || r.status === "exported")) {
        await db
          .update(schema.renders)
          .set({
            filePath: defaultMp4,
            thumbnailPath: defaultThumb,
            captionsPath: defaultVtt,
          })
          .where(eq(schema.renders.id, r.id));
      }
    }
  }

  // 8. Seed 6 Batches + 1 Seeded Review Link
  const coffeeBrandId = kesariBrandIds.get("Mysore Filter Coffee Co.")!;
  const chandrikaBrandId = kesariBrandIds.get("Chandrika Ethnic Wear")!;
  const nimbeBrandId = kesariBrandIds.get("Nimbe Naturals")!;
  const kaveriBrandId = kesariBrandIds.get("Kaveri Cookware")!;

  const batchDefs = [
    { brandId: coffeeBrandId, name: "Mysore Peaberry — 5-Language Launch Batch", renderIds: [renderIds[0], renderIds[8], renderIds[16], renderIds[24], renderIds[32]], status: "in_review" as const },
    { brandId: chandrikaBrandId, name: "Chandrika Festive Chanderi — Approved Reels", renderIds: renderIds.slice(1, 7), status: "approved" as const },
    { brandId: kaveriBrandId, name: "Kaveri Cast Iron — Kitchen Proof Batch", renderIds: renderIds.slice(10, 16), status: "exported" as const },
    { brandId: nimbeBrandId, name: "Nimbe Lemon Wash — Monsoon Refresh", renderIds: renderIds.slice(25, 31), status: "draft" as const },
    { brandId: coffeeBrandId, name: "Brass Filter Set — Weekend Offer", renderIds: renderIds.slice(35, 41), status: "draft" as const },
    { brandId: chandrikaBrandId, name: "Ilkal Kasuti Saree — Kannada & Telugu Push", renderIds: renderIds.slice(45, 51), status: "approved" as const },
  ];

  const createdBatchIds: number[] = [];
  for (const b of batchDefs) {
    const [bRes] = await db.insert(schema.batches).values({ orgId: kesariOrgId, ...b });
    createdBatchIds.push(Number(bRes.insertId));
  }

  // Seeded review link for Batch 1
  const demoReviewToken = "kesari-review-demo-2026";
  await db.insert(schema.reviewLinks).values({
    orgId: kesariOrgId,
    batchId: createdBatchIds[0],
    tokenHash: sha256(demoReviewToken),
    demoPlainToken: demoReviewToken,
    expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    views: 4,
  });

  await db.insert(schema.reviewComments).values([
    {
      orgId: kesariOrgId,
      renderId: renderIds[0],
      author: "Suresh Hegde (Mysore Filter Coffee Co.)",
      timecodeMs: 3200,
      body: "Love the Chikmagalur 80:20 hook opening — crystal clear on mobile.",
      resolved: false,
    },
    {
      orgId: kesariOrgId,
      renderId: renderIds[16],
      author: "Suresh Hegde (Mysore Filter Coffee Co.)",
      timecodeMs: 11400,
      body: "Kannada Baloo Tamma 2 caption reads cleanly above the Reels safe zone.",
      resolved: true,
    },
  ]);

  // 9. Seed 3 CSV Ad Imports over 8 Weeks for 90 Variants + Compute Hook Stats & Recommendations
  const importNames = [
    "meta_ads_export_weeks_1_3.csv",
    "meta_ads_export_weeks_4_6.csv",
    "meta_ads_export_weeks_7_8.csv",
  ];
  const importIds: number[] = [];
  for (const fn of importNames) {
    const [iRes] = await db.insert(schema.adImports).values({
      orgId: kesariOrgId,
      source: "ads_manager_csv",
      filename: fn,
      rows: 30,
      matched: 30,
      unmatched: [],
      columnMap: {
        adName: "Ad name",
        date: "Day",
        impressions: "Impressions",
        plays3s: "3-second video plays",
        thruplays: "ThruPlays",
        linkClicks: "Link clicks",
        spend: "Amount spent (INR)",
        results: "Results",
      },
    });
    importIds.push(Number(iRes.insertId));
  }

  // Deterministic performance curve so price_reveal (kn, food) and verifiable_fact (en, food) win clearly, while myth_buster loses
  const hookLift: Record<string, number> = {
    price_reveal: 0.41,
    verifiable_fact: 0.38,
    three_reasons: 0.35,
    problem_fix: 0.31,
    question: 0.27,
    unboxing: 0.26,
    festival_moment: 0.29,
    regional_pride: 0.36,
    unnamed_comparison: 0.22,
    myth_buster: 0.16,
  };

  const aggMap = new Map<string, { category: string; language: LanguageCode; hookArchetype: string; impressions: number; plays3s: number; thruplays: number; clicks: number; spend: number; results: number }>();

  for (let i = 0; i < 90; i++) {
    const sc = createdScripts[i];
    const baseRate = hookLift[sc.hookArchetype] ?? 0.27;
    const impressions = 6500 + ((i * 733) % 14000);
    const plays3s = Math.round(impressions * Math.min(0.65, Math.max(0.1, baseRate + ((i % 5) - 2) * 0.012)));
    const thruplays = Math.round(plays3s * 0.42);
    const linkClicks = Math.round(impressions * (baseRate * 0.065));
    const spend = Math.round((impressions / 1000) * 145);
    const results = Math.max(1, Math.round(linkClicks * 0.14));
    const daysAgo = 56 - Math.floor((i / 90) * 52);
    const metricDate = new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 10);

    await db.insert(schema.adMetrics).values({
      orgId: kesariOrgId,
      importId: importIds[i % 3],
      variantCode: sc.variantCode,
      metricDate,
      impressions,
      reach: Math.round(impressions * 0.82),
      plays3s,
      thruplays,
      linkClicks,
      spend,
      results,
      platform: i % 2 === 0 ? "Reels" : "Shorts",
      placement: i % 2 === 0 ? "Instagram Reels" : "YouTube Shorts",
    });

    const key = `${sc.brandCategory}|${sc.language}|${sc.hookArchetype}`;
    const prev = aggMap.get(key) || {
      category: sc.brandCategory,
      language: sc.language,
      hookArchetype: sc.hookArchetype,
      impressions: 0,
      plays3s: 0,
      thruplays: 0,
      clicks: 0,
      spend: 0,
      results: 0,
    };
    prev.impressions += impressions;
    prev.plays3s += plays3s;
    prev.thruplays += thruplays;
    prev.clicks += linkClicks;
    prev.spend += spend;
    prev.results += results;
    aggMap.set(key, prev);
  }

  // Compute baseline per category+language and store hook_stats
  const baselineSums = new Map<string, { imp: number; p3: number }>();
  for (const agg of Array.from(aggMap.values())) {
    const bk = `${agg.category}|${agg.language}`;
    const cur = baselineSums.get(bk) || { imp: 0, p3: 0 };
    cur.imp += agg.impressions;
    cur.p3 += agg.plays3s;
    baselineSums.set(bk, cur);
  }

  const winnersForRec: Array<{ category: string; language: LanguageCode; hookArchetype: string; mean: number; baseline: number }> = [];
  for (const agg of Array.from(aggMap.values())) {
    const bk = `${agg.category}|${agg.language}`;
    const b = baselineSums.get(bk)!;
    const baseline = b.imp > 0 ? b.p3 / b.imp : 0.27;
    const post = computeHookPosterior(agg, baseline);
    await db.insert(schema.hookStats).values({
      orgId: kesariOrgId,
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
    if (post.verdict === "winner") {
      winnersForRec.push({
        category: agg.category,
        language: agg.language,
        hookArchetype: agg.hookArchetype,
        mean: post.hookRateMean,
        baseline: post.baselineHookRate,
      });
    }
  }

  // Recommendations
  for (const w of winnersForRec.slice(0, 4)) {
    const prod = kesariProductMap.find((p) => p.storeProd.brandCategory === w.category) || kesariProductMap[0];
    await db.insert(schema.recommendations).values({
      orgId: kesariOrgId,
      brandId: prod.brandId,
      batchSuggestion: {
        language: w.language,
        hookArchetype: w.hookArchetype,
        category: w.category,
        suggestedCount: 10,
        productId: prod.productId,
      },
      reason: `${w.hookArchetype.replace(/_/g, " ")} hooks in ${w.language.toUpperCase()} for ${w.category} beat the category baseline (${(w.mean * 100).toFixed(1)}% vs ${(w.baseline * 100).toFixed(1)}% 3s hook rate, 90% CI above baseline).`,
    });
  }

  // 10. Seed Workspace 2: Nimbe Naturals (brand-direct, 40 scripts with 2 flagged claims)
  const nimbeBrandDef = brandDefs.find((b) => b.name === "Nimbe Naturals")!;
  const [nbRes] = await db.insert(schema.brands).values({ orgId: nimbeOrgId, ...nimbeBrandDef });
  const nimbeDirectBrandId = Number(nbRes.insertId);
  const nimbeStoreProd = DEMO_STORE_PRODUCTS.find((p) => p.slug === "nimbe-lemon-neem-facewash")!;
  const [npRes] = await db.insert(schema.products).values({
    orgId: nimbeOrgId,
    brandId: nimbeDirectBrandId,
    sourceUrl: `/demo-store/${nimbeStoreProd.slug}`,
    title: nimbeStoreProd.title,
    description: nimbeStoreProd.description,
    price: nimbeStoreProd.price,
    mrp: nimbeStoreProd.mrp,
    currency: "INR",
    images: [{ url: `/demo-store/img/${nimbeStoreProd.slug}.svg`, alt: nimbeStoreProd.title, confirmed: true }],
    attributes: { material: nimbeStoreProd.material },
    imageRightsConfirmed: true,
  });
  const nimbeProdId = Number(npRes.insertId);
  const nimbeFactIds: number[] = [];
  for (const f of nimbeStoreProd.facts) {
    const [fRes] = await db.insert(schema.productFacts).values({
      orgId: nimbeOrgId,
      productId: nimbeProdId,
      text: f.text,
      kind: f.kind,
      source: "page_jsonld",
      sourceRef: `/demo-store/${nimbeStoreProd.slug}#fact`,
      confirmedBy: userMap.get("owner@nimbe.demo")!,
    });
    nimbeFactIds.push(Number(fRes.insertId));
  }

  const nimbeDrafts = generateScriptsForLanguage({
    productTitle: nimbeStoreProd.title,
    brandName: nimbeStoreProd.brandName,
    brandCategory: "beauty",
    bannedWords: nimbeBrandDef.kit.bannedWords,
    price: nimbeStoreProd.price,
    language: "en",
    durationS: 20,
    count: 20,
    hooks: dbHooks.slice(0, 10).map((h) => ({ key: h.key, name: h.name, patterns: h.patterns })),
    facts: nimbeStoreProd.facts.map((f, idx) => ({ id: nimbeFactIds[idx], text: f.text, kind: f.kind })),
    startVariantNumber: 2001,
  });
  const nimbeHindiDrafts = generateScriptsForLanguage({
    productTitle: nimbeStoreProd.title,
    brandName: nimbeStoreProd.brandName,
    brandCategory: "beauty",
    bannedWords: nimbeBrandDef.kit.bannedWords,
    price: nimbeStoreProd.price,
    language: "hi",
    durationS: 20,
    count: 20,
    hooks: dbHooks.slice(0, 10).map((h) => ({ key: h.key, name: h.name, patterns: h.patterns })),
    facts: nimbeStoreProd.facts.map((f, idx) => ({ id: nimbeFactIds[idx], text: f.text, kind: f.kind })),
    startVariantNumber: 2021,
  });

  const allNimbe = [...nimbeDrafts, ...nimbeHindiDrafts];
  for (let i = 0; i < allNimbe.length; i++) {
    const d = allNimbe[i];
    // Inject the two explicitly required flagged unsubstantiated claims
    const isFlaggedSpecial = i === 0 || i === 1;
    if (i === 0) {
      d.lines[0].text = "Clears acne in 3 days guaranteed — try Nimbe Lemon Face Wash!";
      d.status = "flagged";
    } else if (i === 1) {
      d.lines[1].text = "Dermatologist approved instant cure for dark spots and acne.";
      d.status = "flagged";
    }
    const [sRes] = await db.insert(schema.scripts).values({
      orgId: nimbeOrgId,
      productId: nimbeProdId,
      brandId: nimbeDirectBrandId,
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
    const scriptId = Number(sRes.insertId);
    if (isFlaggedSpecial) {
      await db.insert(schema.claims).values({
        orgId: nimbeOrgId,
        scriptId,
        lineIndex: i === 0 ? 0 : 1,
        factId: null,
        reason:
          i === 0
            ? 'Contains therapeutic claim ("clears acne"), time-bound claim ("in 3 days"), and brand-banned term.'
            : 'Contains unsubstantiated therapeutic claim ("Dermatologist approved instant cure").',
        status: "unsupported",
      });
    }
  }

  // Notifications & Audit log seed
  await db.insert(schema.notifications).values([
    {
      orgId: kesariOrgId,
      title: "Client review comment on KTH-V1001",
      body: "Suresh Hegde (Mysore Filter Coffee Co.) commented at 0:03 on the English Peaberry launch ad.",
    },
    {
      orgId: kesariOrgId,
      title: "New winning hook detected",
      body: "Price Reveal in Kannada (Food) beat baseline with 41.2% hook rate across 18,400 impressions.",
    },
  ]);

  await db.insert(schema.auditLog).values({
    orgId: kesariOrgId,
    userId: ownerId,
    action: "workspace.seeded",
    entityType: "organization",
    entityId: String(kesariOrgId),
    details: { credit: CREDIT.line },
  });

  await db.insert(schema.jobRuns).values([
    { jobName: "hook_stats_recompute", status: "ok", summary: `Computed ${aggMap.size} category-language-hook posteriors.`, finishedAt: new Date() },
    { jobName: "simulated_meta_sync", status: "ok", summary: "Imported 90 variant performance rows (Simulated).", finishedAt: new Date() },
  ]);

  console.log(`[seed] Seeded Kesari Creative Co. (${createdScripts.length} scripts, 140 renders, 6 batches, ${renderedRealCount} real MP4s) and Nimbe Naturals (40 scripts, 2 flagged claims).`);
  return { skipped: false, kesariOrgId, nimbeOrgId };
}

// Run directly when invoked via `pnpm seed`
if (/seed\.(ts|js|mjs)$/.test(process.argv[1] || "") && import.meta.url === `file://${process.argv[1]}`) {
  seedAll({ forceResetDemo: process.argv.includes("--reset") })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("[seed] Failed:", err);
      process.exit(1);
    });
}
