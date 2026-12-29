export type WatchRange = [number, number];

export function mergeRanges(ranges: WatchRange[]): WatchRange[] {
  const clean = ranges
    .filter(([start, end]) => Number.isFinite(start) && Number.isFinite(end) && end > start)
    .sort((a, b) => a[0] - b[0]);

  const merged: WatchRange[] = [];

  for (const [start, end] of clean) {
    const last = merged[merged.length - 1];
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }

  return merged;
}

export function clampRanges(ranges: WatchRange[], durationSec: number): WatchRange[] {
  if (!(durationSec > 0)) return [];

  return ranges
    .map(([start, end]): WatchRange => [Math.max(0, start), Math.min(durationSec, end)])
    .filter(([start, end]) => end > start);
}

export function totalSec(ranges: WatchRange[]): number {
  return ranges.reduce((sum, [start, end]) => sum + (end - start), 0);
}

export function subtractRanges(a: WatchRange[], b: WatchRange[]): WatchRange[] {
  const result: WatchRange[] = [];

  for (const [start, end] of a) {
    let cursor = start;

    for (const [blockStart, blockEnd] of b) {
      if (blockEnd <= cursor) continue;
      if (blockStart >= end) break;

      if (blockStart > cursor) result.push([cursor, Math.min(blockStart, end)]);
      cursor = Math.max(cursor, blockEnd);
      if (cursor >= end) break;
    }

    if (cursor < end) result.push([cursor, end]);
  }

  return result;
}

export function takeSeconds(ranges: WatchRange[], seconds: number): WatchRange[] {
  if (seconds <= 0) return [];

  const taken: WatchRange[] = [];
  let left = seconds;

  for (const [start, end] of ranges) {
    const span = end - start;
    if (span <= left) {
      taken.push([start, end]);
      left -= span;
    } else {
      if (left > 0) taken.push([start, start + left]);
      break;
    }
  }

  return taken;
}
