import type { WatchRange } from './watch-ranges.util';

export function addPlays(views: number[], plays: WatchRange[], durationSec: number, buckets: number): number[] {
  const next = views.length === buckets ? [...views] : new Array<number>(buckets).fill(0);
  if (!(durationSec > 0)) return next;

  const span = durationSec / buckets;
  for (const [start, end] of plays) {
    const from = Math.max(0, start);
    const to = Math.min(durationSec, end);
    if (!(to > from)) continue;

    const first = Math.min(buckets - 1, Math.floor(from / span));
    const last = Math.min(buckets - 1, Math.floor((to - 1e-9) / span));
    for (let index = first; index <= last; index++) {
      const bucketStart = index * span;
      const overlap = Math.min(to, bucketStart + span) - Math.max(from, bucketStart);
      if (overlap > 0) next[index] = round(next[index] + overlap);
    }
  }
  return next;
}

export function takePlaySeconds(plays: WatchRange[], seconds: number): WatchRange[] {
  const taken: WatchRange[] = [];
  let left = seconds;
  for (const [start, end] of plays) {
    if (left <= 0) break;
    const length = end - start;
    if (!(length > 0)) continue;
    if (length <= left) {
      taken.push([start, end]);
      left -= length;
    } else {
      taken.push([start, start + left]);
      left = 0;
    }
  }
  return taken;
}

const round = (value: number): number => Math.round(value * 10) / 10;
