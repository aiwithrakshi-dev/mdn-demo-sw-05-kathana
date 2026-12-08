/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import type { BrandCategory, LanguageCode } from "../credits";

export interface LanguagePack {
  code: LanguageCode;
  name: string;
  nativeName: string;
  script: string;
  captionFont: string;
  wordsPerMinute: number;
  aiLabel: string;
  paidPartnershipDefault: string;
  ctaTemplates: string[];
  espeakVoice: string;
}

export const LANGUAGE_PACKS: Record<LanguageCode, LanguagePack> = {
  en: {
    code: "en",
    name: "English",
    nativeName: "English",
    script: "Latin",
    captionFont: '"Baloo 2", sans-serif',
    wordsPerMinute: 150,
    aiLabel: "Made with AI",
    paidPartnershipDefault: "Ad · Brand communication",
    ctaTemplates: ["Shop now", "Check the link below", "Order yours today", "Explore the collection"],
    espeakVoice: "en-in",
  },
  hi: {
    code: "hi",
    name: "Hindi",
    nativeName: "हिन्दी",
    script: "Devanagari",
    captionFont: '"Baloo 2", sans-serif',
    wordsPerMinute: 135,
    aiLabel: "AI द्वारा निर्मित · Made with AI",
    paidPartnershipDefault: "विज्ञापन · ब्रांड प्रस्तुति",
    ctaTemplates: ["अभी ऑर्डर करें", "नीचे दिए लिंक पर देखें", "आज ही मंगाएँ", "कलेक्शन देखें"],
    espeakVoice: "hi",
  },
  kn: {
    code: "kn",
    name: "Kannada",
    nativeName: "ಕನ್ನಡ",
    script: "Kannada",
    captionFont: '"Baloo Tamma 2", sans-serif',
    wordsPerMinute: 125,
    aiLabel: "AI ನಿಂದ ತಯಾರಿಸಲಾಗಿದೆ · Made with AI",
    paidPartnershipDefault: "ಜಾಹೀರಾತು · ಬ್ರ್ಯಾಂಡ್ ಪ್ರಸ್ತುತಿ",
    ctaTemplates: ["ಈಗಲೇ ಆರ್ಡರ್ ಮಾಡಿ", "ಕೆಳಗಿನ ಲಿಂಕ್ ನೋಡಿ", "ಇಂದೇ ಖರೀದಿಸಿ", "ಸಂಗ್ರಹ ನೋಡಿ"],
    espeakVoice: "kn",
  },
  ta: {
    code: "ta",
    name: "Tamil",
    nativeName: "தமிழ்",
    script: "Tamil",
    captionFont: '"Baloo Thambi 2", sans-serif',
    wordsPerMinute: 125,
    aiLabel: "AI உருவாக்கம் · Made with AI",
    paidPartnershipDefault: "விளம்பரம் · பிராண்ட் வெளியீடு",
    ctaTemplates: ["இப்போதே ஆர்டர் செய்யுங்கள்", "கீழே உள்ள இணைப்பை பார்க்கவும்", "இன்றே வாங்குங்கள்", "தொகுப்பை பார்க்கவும்"],
    espeakVoice: "ta",
  },
  te: {
    code: "te",
    name: "Telugu",
    nativeName: "తెలుగు",
    script: "Telugu",
    captionFont: '"Baloo Tammudu 2", sans-serif',
    wordsPerMinute: 128,
    aiLabel: "AI రూపొందించినది · Made with AI",
    paidPartnershipDefault: "ప్రకటన · బ్రాండ్ ప్రదర్శన",
    ctaTemplates: ["ఇప్పుడే ఆర్డర్ చేయండి", "కింది లింక్ చూడండి", "ఈరోజే కొనండి", "కలెక్షన్ చూడండి"],
    espeakVoice: "te",
  },
};

export function targetWordCount(language: LanguageCode, durationSec: 15 | 20 | 30): number {
  const wpm = LANGUAGE_PACKS[language].wordsPerMinute;
  return Math.max(18, Math.round((wpm / 60) * durationSec * 0.85));
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${String(rem).padStart(2, "0")}`;
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function formatRate(rate: number): string {
  return `${(rate * 100).toFixed(1)} %`;
}

// Claims guard lexicons (Section 9.3)
export const CLAIM_PATTERNS = {
  numbersAndUnits: /\b(\d+(?:\.\d+)?)\s*(%|percent|days?|weeks?|hours?|months?|x|times|rs\.?|₹|inr|ml|g|mg|kg)\b/i,
  currencyPrefix: /(?:₹|rs\.?)\s*\d[\d,]*/i,
  durations: /\b(in\s+\d+\s+(days?|weeks?|hours?|minutes?)|overnight|instant(ly)?|within\s+\d+)\b/i,
  superlatives: /\b(best|no\.?\s*1|#1|number\s*one|guaranteed|100%|world'?s\s+best|india'?s\s+best|miracle|unbeatable|permanent(ly)?)\b/i,
  therapeutic: /\b(cure|cures|cured|treat|treats|treatment|heal|heals|healing|clears?\s+acne|eliminates?\s+dandruff|prevents?\s+disease|clinically\s+proven|dermatologist\s+approved|doctor\s+recommended)\b/i,
  comparisons: /\b(better\s+than|stronger\s+than|cheaper\s+than|beats|unlike\s+other\s+brands|2x\s+faster)\b/i,
  strictBeautyHealthKids: /\b(anti-aging|wrinkle-free|whitening|fairness|lightening|regrow|hair\s+regrowth|fat\s+burn|weight\s+loss|boosts?\s+immunity|safe\s+for\s+babies|kids\s+love)\b/i,
  hindiSuperlatives: /(नंबर\s*1|सबसे\s*अच्छा|गारंटी|100%|जड़\s*से\s*खत्म|3\s*दिन\s*में)/i,
  kannadaSuperlatives: /(ನಂಬರ್\s*1|ಅತ್ಯುತ್ತಮ|ಗ್ಯಾರಂಟಿ|100%|3\s*ದಿನದಲ್ಲಿ)/i,
  tamilSuperlatives: /(நம்பர்\s*1|சிறந்தது|உத்தரவாதம்|100%|3\s*நாளில்)/i,
  teluguSuperlatives: /(నంబర్\s*1|అత్యుత్తమ|గ్యారంటీ|100%|3\s*రోజుల్లో)/i,
};

export interface ClaimEvaluation {
  lineIndex: number;
  text: string;
  triggeredReasons: string[];
  linkedFactIds: number[];
  status: "supported" | "unsupported";
}

export function evaluateScriptLineClaims(
  lineIndex: number,
  text: string,
  linkedFactIds: number[],
  category: BrandCategory,
  bannedWords: string[] = []
): ClaimEvaluation | null {
  const reasons: string[] = [];

  if (CLAIM_PATTERNS.numbersAndUnits.test(text) || CLAIM_PATTERNS.currencyPrefix.test(text)) {
    reasons.push("Contains a numeric, percentage, or price claim");
  }
  if (CLAIM_PATTERNS.durations.test(text)) {
    reasons.push("Contains a time-bound efficacy claim");
  }
  if (
    CLAIM_PATTERNS.superlatives.test(text) ||
    CLAIM_PATTERNS.hindiSuperlatives.test(text) ||
    CLAIM_PATTERNS.kannadaSuperlatives.test(text) ||
    CLAIM_PATTERNS.tamilSuperlatives.test(text) ||
    CLAIM_PATTERNS.teluguSuperlatives.test(text)
  ) {
    reasons.push("Contains a superlative or guarantee claim");
  }
  if (CLAIM_PATTERNS.therapeutic.test(text)) {
    reasons.push("Contains a therapeutic or medical claim");
  }
  if (CLAIM_PATTERNS.comparisons.test(text)) {
    reasons.push("Contains a comparative claim");
  }
  if ((category === "beauty" || category === "health" || category === "kids") && CLAIM_PATTERNS.strictBeautyHealthKids.test(text)) {
    reasons.push(`Strict ${category} category claim requires substantiation`);
  }
  for (const word of bannedWords) {
    if (word.trim() && text.toLowerCase().includes(word.trim().toLowerCase())) {
      reasons.push(`Uses brand-banned term: "${word}"`);
    }
  }

  if (reasons.length === 0) return null;

  const isTherapeuticOrBanned =
    CLAIM_PATTERNS.therapeutic.test(text) ||
    reasons.some((r) => r.startsWith("Uses brand-banned term"));

  const status: "supported" | "unsupported" =
    linkedFactIds.length > 0 && !isTherapeuticOrBanned ? "supported" : "unsupported";

  return {
    lineIndex,
    text,
    triggeredReasons: reasons,
    linkedFactIds,
    status,
  };
}
