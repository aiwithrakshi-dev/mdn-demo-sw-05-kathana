/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import type { BrandCategory, LanguageCode } from "../../../shared/credits";
import { evaluateScriptLineClaims, LANGUAGE_PACKS, formatINR } from "../../../shared/languages";

export interface FactInput {
  id: number;
  text: string;
  kind: string;
}

export interface HookInput {
  key: string;
  name: string;
  patterns: Record<string, string>;
}

export interface GeneratedScriptDraft {
  language: LanguageCode;
  hookArchetype: string;
  angle: string;
  durationS: 15 | 20 | 30;
  variantCode: string;
  cta: string;
  lines: Array<{ scene: number; role: string; text: string; factIds: number[]; durationS: number }>;
  claims: Array<{
    lineIndex: number;
    factId: number | null;
    reason: string;
    status: "supported" | "unsupported";
  }>;
  status: "draft" | "flagged";
  machineTranslated: boolean;
}

const ANGLES = ["benefit", "problem", "price", "occasion", "how-to"] as const;

const BODY_CONNECTORS: Record<LanguageCode, { proof: string; detail: string; priceLead: string }> = {
  en: {
    proof: "Here is what actually stands out:",
    detail: "Built for everyday Indian routines —",
    priceLead: "Available directly from the brand at",
  },
  hi: {
    proof: "देखिए इसमें सबसे खास बात क्या है:",
    detail: "रोज़ाना इस्तेमाल के लिए बिल्कुल सही —",
    priceLead: "सीधे ब्रांड से उपलब्ध, कीमत",
  },
  kn: {
    proof: "ಇದರಲ್ಲಿ ನಿಜವಾಗಿಯೂ ವಿಶೇಷ ಏನು ನೋಡಿ:",
    detail: "ಪ್ರತಿದಿನದ ಬಳಕೆಗೆ ಸೂಕ್ತವಾಗಿದೆ —",
    priceLead: "ನೇರವಾಗಿ ಬ್ರ್ಯಾಂಡ್‌ನಿಂದ ಲಭ್ಯ, ಬೆಲೆ",
  },
  ta: {
    proof: "இதில் உண்மையாகவே சிறப்பு என்ன பாருங்கள்:",
    detail: "தினசரி பயன்பாட்டிற்கு ஏற்றது —",
    priceLead: "நேரடியாக பிராண்டில் கிடைக்கும் விலை",
  },
  te: {
    proof: "ఇందులో నిజంగా ప్రత్యేకత ఏంటో చూడండి:",
    detail: "రోజువారీ వాడకానికి సరైనది —",
    priceLead: "నేరుగా బ్రాండ్ నుండి లభిస్తుంది, ధర",
  },
};

export function generateScriptsForLanguage(params: {
  productTitle: string;
  brandName: string;
  brandCategory: BrandCategory;
  bannedWords: string[];
  price: number;
  language: LanguageCode;
  durationS: 15 | 20 | 30;
  count: number;
  hooks: HookInput[];
  facts: FactInput[];
  startVariantNumber: number;
}): GeneratedScriptDraft[] {
  const {
    productTitle,
    brandName,
    brandCategory,
    bannedWords,
    price,
    language,
    durationS,
    count,
    hooks,
    facts,
    startVariantNumber,
  } = params;

  const pack = LANGUAGE_PACKS[language];
  const conn = BODY_CONNECTORS[language];
  const safeHooks = hooks.length > 0 ? hooks : [{ key: "question", name: "Question", patterns: { en: "Still looking for {product}?" } }];
  const usedPerArchetype = new Map<string, number>();
  const drafts: GeneratedScriptDraft[] = [];

  const priceFact = facts.find((f) => f.kind === "price") || facts[0];
  const benefitFacts = facts.filter((f) => f.kind !== "price");

  for (let i = 0; i < count; i++) {
    // Enforce max 3 variants per hook archetype when enough hooks exist
    let chosenHook = safeHooks[i % safeHooks.length];
    for (let offset = 0; offset < safeHooks.length; offset++) {
      const candidate = safeHooks[(i + offset) % safeHooks.length];
      if ((usedPerArchetype.get(candidate.key) || 0) < 3) {
        chosenHook = candidate;
        break;
      }
    }
    usedPerArchetype.set(chosenHook.key, (usedPerArchetype.get(chosenHook.key) || 0) + 1);

    const angle = ANGLES[i % ANGLES.length];
    const nativePattern = chosenHook.patterns[language];
    const machineTranslated = !nativePattern;
    const rawPattern = nativePattern || chosenHook.patterns.en || "Look closely at {product}.";

    const f1 = benefitFacts[i % Math.max(1, benefitFacts.length)] || facts[0];
    const f2 = benefitFacts[(i + 1) % Math.max(1, benefitFacts.length)] || facts[1] || f1;

    const hookText = rawPattern
      .replace(/\{product\}/g, productTitle)
      .replace(/\{brand\}/g, brandName)
      .replace(/\{price\}/g, formatINR(price));

    const sceneDur = Math.round(durationS / 4);
    const lines = [
      {
        scene: 1,
        role: "hook",
        text: hookText,
        factIds: priceFact && hookText.includes("₹") ? [priceFact.id] : f1 ? [f1.id] : [],
        durationS: 3,
      },
      {
        scene: 2,
        role: "proof",
        text: f1 ? `${conn.proof} ${f1.text}` : `${conn.proof} ${productTitle} by ${brandName}.`,
        factIds: f1 ? [f1.id] : [],
        durationS: sceneDur,
      },
      {
        scene: 3,
        role: "detail",
        text: f2 ? `${conn.detail} ${f2.text}` : `${conn.detail} ${productTitle}.`,
        factIds: f2 ? [f2.id] : [],
        durationS: sceneDur,
      },
      {
        scene: 4,
        role: "offer_cta",
        text: `${conn.priceLead} ${formatINR(price)}. ${pack.ctaTemplates[i % pack.ctaTemplates.length]}.`,
        factIds: priceFact ? [priceFact.id] : [],
        durationS: Math.max(3, durationS - 3 - sceneDur * 2),
      },
    ];

    const claims: GeneratedScriptDraft["claims"] = [];
    let hasUnsupported = false;

    lines.forEach((line, idx) => {
      const evaluation = evaluateScriptLineClaims(idx, line.text, line.factIds, brandCategory, bannedWords);
      if (evaluation) {
        if (evaluation.status === "unsupported") hasUnsupported = true;
        claims.push({
          lineIndex: idx,
          factId: line.factIds[0] ?? null,
          reason: evaluation.triggeredReasons.join("; "),
          status: evaluation.status,
        });
      }
    });

    const variantCode = `KTH-V${String(startVariantNumber + i).padStart(4, "0")}`;

    drafts.push({
      language,
      hookArchetype: chosenHook.key,
      angle,
      durationS,
      variantCode,
      cta: pack.ctaTemplates[i % pack.ctaTemplates.length],
      lines,
      claims,
      status: hasUnsupported ? "flagged" : "draft",
      machineTranslated,
    });
  }

  return drafts;
}
