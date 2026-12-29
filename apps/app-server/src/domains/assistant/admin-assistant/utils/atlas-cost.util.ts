export interface AtlasPricing {
  inputPerM: number;
  outputPerM: number;
}

const price = (raw: string | undefined): number | null => {
  const value = raw ? Number(raw) : NaN;
  return Number.isFinite(value) && value >= 0 ? value : null;
};

export function atlasPricing(env: Record<string, string | undefined> = process.env): AtlasPricing | null {
  const inputPerM = price(env.ATLAS_PRICE_IN_PER_M_USD);
  const outputPerM = price(env.ATLAS_PRICE_OUT_PER_M_USD);
  return inputPerM === null || outputPerM === null ? null : { inputPerM, outputPerM };
}

export function estimateCost(promptTokens: number, completionTokens: number, pricing: AtlasPricing | null): number | null {
  if (!pricing) return null;
  const cost = (Math.max(0, promptTokens) * pricing.inputPerM + Math.max(0, completionTokens) * pricing.outputPerM) / 1_000_000;
  return Math.round(cost * 10_000) / 10_000;
}
