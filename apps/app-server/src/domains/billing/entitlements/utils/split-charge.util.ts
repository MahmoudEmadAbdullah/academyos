export function splitCharge(limit: number, usedBefore: number, amount: number): { fromMonthly: number; fromExtra: number } {
  const over = Math.max(0, usedBefore + amount - limit);
  const overBefore = Math.max(0, usedBefore - limit);
  const fromExtra = over - overBefore;
  return { fromMonthly: amount - fromExtra, fromExtra };
}
