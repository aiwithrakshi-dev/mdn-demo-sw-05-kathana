/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

export interface HookMetricAggregate {
  category: string;
  language: string;
  hookArchetype: string;
  impressions: number;
  plays3s: number;
  thruplays: number;
  clicks: number;
  spend: number;
  results: number;
}

export interface HookPosteriorResult {
  alpha: number;
  beta: number;
  hookRateMean: number;
  hookRateLow90: number;
  hookRateHigh90: number;
  baselineHookRate: number;
  ctrMean: number;
  holdRate: number;
  cpa: number;
  verdict: "winner" | "loser" | "insufficient_data" | "neutral";
}

export const MIN_IMPRESSIONS_FOR_VERDICT = 5000;
const Z_90 = 1.64485; // 90% two-sided credible interval

/**
 * Computes Beta-Binomial posterior for hook rate (3s plays / impressions)
 * using weakly informative prior Beta(2, 6) (~25% hook rate prior).
 */
export function computeHookPosterior(
  agg: HookMetricAggregate,
  baselineHookRate: number
): HookPosteriorResult {
  const priorAlpha = 2;
  const priorBeta = 6;
  const alpha = priorAlpha + Math.max(0, agg.plays3s);
  const beta = priorBeta + Math.max(0, agg.impressions - agg.plays3s);

  const mean = alpha / (alpha + beta);
  const variance = (alpha * beta) / (Math.pow(alpha + beta, 2) * (alpha + beta + 1));
  const sd = Math.sqrt(variance);

  const low90 = Math.max(0, mean - Z_90 * sd);
  const high90 = Math.min(1, mean + Z_90 * sd);

  const ctrMean = agg.impressions > 0 ? agg.clicks / agg.impressions : 0;
  const holdRate = agg.plays3s > 0 ? agg.thruplays / agg.plays3s : 0;
  const cpa = agg.results > 0 ? agg.spend / agg.results : 0;

  let verdict: HookPosteriorResult["verdict"] = "neutral";
  if (agg.impressions < MIN_IMPRESSIONS_FOR_VERDICT) {
    verdict = "insufficient_data";
  } else if (low90 > baselineHookRate) {
    verdict = "winner";
  } else if (high90 < baselineHookRate) {
    verdict = "loser";
  }

  return {
    alpha,
    beta,
    hookRateMean: Number(mean.toFixed(4)),
    hookRateLow90: Number(low90.toFixed(4)),
    hookRateHigh90: Number(high90.toFixed(4)),
    baselineHookRate: Number(baselineHookRate.toFixed(4)),
    ctrMean: Number(ctrMean.toFixed(4)),
    holdRate: Number(holdRate.toFixed(4)),
    cpa: Number(cpa.toFixed(2)),
    verdict,
  };
}
