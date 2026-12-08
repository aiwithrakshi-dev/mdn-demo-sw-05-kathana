/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

export function sanitizeSlug(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
}

export function formatExportFilename(params: {
  convention: string;
  brand: string;
  language: string;
  hook: string;
  variantCode: string;
  aspectRatio: string;
  ext?: string;
}): string {
  const ratioSlug = params.aspectRatio.replace(":", "x");
  let name = params.convention
    .replace(/\{brand\}/g, sanitizeSlug(params.brand))
    .replace(/\{lang\}/g, params.language.toLowerCase())
    .replace(/\{hook\}/g, sanitizeSlug(params.hook))
    .replace(/\{code\}/g, params.variantCode.toUpperCase())
    .replace(/\{ratio\}/g, ratioSlug);

  // Invariant: exported filename MUST contain the variant code
  if (!name.toUpperCase().includes(params.variantCode.toUpperCase())) {
    name = `${name}_${params.variantCode.toUpperCase()}`;
  }

  return `${name}.${params.ext || "mp4"}`;
}

export function extractVariantCodeFromAdName(adName: string): string | null {
  const match = adName.toUpperCase().match(/KTH-V\d{4,6}/);
  return match ? match[0] : null;
}

export function inferAdsManagerColumnMap(headers: string[]): Record<string, string> {
  const find = (patterns: RegExp[]) =>
    headers.find((h) => patterns.some((p) => p.test(h.trim().toLowerCase()))) || "";

  return {
    adName: find([/^ad\s*name$/, /ad_name/, /creative/, /variant/]),
    date: find([/^day$/, /^date$/, /reporting\s*starts/]),
    impressions: find([/impressions?/]),
    reach: find([/reach/]),
    plays3s: find([/3-?second/, /plays_?3s/, /video\s*plays\s*at\s*3/]),
    thruplays: find([/thruplay/, /complete\s*views/]),
    linkClicks: find([/link\s*clicks?/, /clicks/]),
    spend: find([/amount\s*spent/, /spend/, /cost/]),
    results: find([/results?/, /purchases?/, /conversions?/]),
    platform: find([/platform/, /publisher/]),
    placement: find([/placement/]),
  };
}
