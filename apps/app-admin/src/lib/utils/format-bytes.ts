const UNITS = ["B", "KB", "MB", "GB", "TB"] as const;

export function splitBytes(value: number): { amount: number; unit: (typeof UNITS)[number] } {
  let amount = Math.max(0, value);
  let unit = 0;
  while (amount >= 1024 && unit < UNITS.length - 1) {
    amount /= 1024;
    unit++;
  }
  return { amount: Math.round(amount * 10) / 10, unit: UNITS[unit] };
}

export function formatBytes(value: number, format: (value: number) => string): string {
  const { amount, unit } = splitBytes(value);
  return `${format(amount)} ${unit}`;
}
