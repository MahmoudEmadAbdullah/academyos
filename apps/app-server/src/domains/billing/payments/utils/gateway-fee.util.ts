export interface GatewayFeeRule {
  fixedMinor: number;
  rateBps: number;
}

export function gatewayFee(amountMinor: number, rule: GatewayFeeRule): number {
  if (!Number.isInteger(amountMinor) || amountMinor <= 0) return 0;
  return rule.fixedMinor + Math.round((amountMinor * rule.rateBps) / 10_000);
}

export function parseFeeRule(raw: string | undefined, fallback: GatewayFeeRule): GatewayFeeRule {
  const match = /^\s*(\d+)\s*:\s*(\d+)\s*$/.exec(raw ?? '');
  if (!match) return fallback;
  return { fixedMinor: Number(match[1]), rateBps: Number(match[2]) };
}
