export const GRID_STEPS = 4;

export function axisStep(max: number, least: number): number {
  const raw = Math.max(max, least * GRID_STEPS) / GRID_STEPS;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const nice = [1, 2, 2.5, 4, 5, 10].find((factor) => factor * magnitude >= raw - 1e-9) ?? 10;
  const step = nice * magnitude;
  return least >= 1 ? Math.max(Math.ceil(step), least) : Math.max(Number(step.toPrecision(3)), least);
}

export const axisTicks = (step: number): number[] => Array.from({ length: GRID_STEPS + 1 }, (_, index) => index * step);
