export interface HeatRow {
  watched: number[][];
  durationSec: number;
  lastPositionSec: number;
  completed: boolean;
  views?: number[];
}

export interface HeatBucket {
  atSec: number;
  viewers: number;
  stopped: number;
  replays: number;
}

export interface HeatReplay {
  atSec: number;
  times: number;
  students: number;
}

export interface HeatInsight {
  atSec: number;
  students: number;
}

export interface LessonHeat {
  durationSec: number;
  viewers: number;
  completed: number;
  averagePercent: number;
  endPercent: number;
  buckets: HeatBucket[];
  biggestDrop: HeatInsight | null;
  skipped: HeatInsight | null;
  mostReplayed: HeatReplay | null;
  tracked: number;
}

const PASS_RATIO = 0.5;

const SEEN_RATIO = 0.5;

export function buildLessonHeat(rows: HeatRow[], bucketCount: number): LessonHeat {
  const usable = rows.filter((row) => row.durationSec > 0 && row.watched.length > 0);
  const durationSec = mostCommon(usable.map((row) => row.durationSec));
  const size = durationSec / bucketCount;

  const viewers = new Array<number>(bucketCount).fill(0);
  const stopped = new Array<number>(bucketCount).fill(0);
  const replays = new Array<number>(bucketCount).fill(0);
  const replayers = new Array<number>(bucketCount).fill(0);
  let tracked = 0;
  let watchedRatio = 0;

  for (const row of usable) {
    const span = row.durationSec / bucketCount;
    let covered = 0;

    for (let index = 0; index < bucketCount; index++) {
      const start = index * span;
      const overlap = overlapSec(row.watched, start, start + span);
      covered += overlap;
      if (overlap >= span * SEEN_RATIO) viewers[index] += 1;
    }
    watchedRatio += Math.min(1, covered / row.durationSec);

    if (row.views?.length === bucketCount) {
      tracked += 1;
      for (let index = 0; index < bucketCount; index++) {
        const passes = Math.floor(row.views[index] / span + (1 - PASS_RATIO));
        const extra = Math.max(0, passes - 1);
        replays[index] += extra;
        if (extra > 0) replayers[index] += 1;
      }
    }

    if (!row.completed) {
      const index = Math.min(bucketCount - 1, Math.max(0, Math.floor(row.lastPositionSec / span)));
      stopped[index] += 1;
    }
  }

  const buckets = viewers.map((count, index) => ({
    atSec: Math.round(index * size),
    viewers: count,
    stopped: stopped[index],
    replays: replays[index],
  }));

  return {
    durationSec,
    viewers: usable.length,
    completed: usable.filter((row) => row.completed).length,
    averagePercent: usable.length ? Math.round((watchedRatio / usable.length) * 100) : 0,
    endPercent: usable.length ? Math.round((viewers[bucketCount - 1] / usable.length) * 100) : 0,
    buckets,
    biggestDrop: biggestDrop(buckets),
    skipped: skippedPart(buckets),
    mostReplayed: mostReplayed(buckets, replayers),
    tracked,
  };
}


function mostReplayed(buckets: HeatBucket[], replayers: number[]): HeatReplay | null {
  let found: HeatReplay | null = null;
  buckets.forEach((bucket, index) => {
    if (bucket.replays > (found?.times ?? 0)) {
      found = { atSec: bucket.atSec, times: bucket.replays, students: replayers[index] };
    }
  });
  return found;
}

function overlapSec(ranges: number[][], start: number, end: number): number {
  let total = 0;
  for (const [from, to] of ranges) {
    if (to <= start) continue;
    if (from >= end) break;
    total += Math.min(to, end) - Math.max(from, start);
  }
  return total;
}

function mostCommon(values: number[]): number {
  const counts = new Map<number, number>();
  let best = 0;
  for (const value of values) {
    const count = (counts.get(value) ?? 0) + 1;
    counts.set(value, count);
    if (count > (counts.get(best) ?? 0)) best = value;
  }
  return best;
}

function biggestDrop(buckets: HeatBucket[]): HeatInsight | null {
  let found: HeatInsight | null = null;
  for (let index = 1; index < buckets.length; index++) {
    const lost = buckets[index - 1].viewers - buckets[index].viewers;
    if (lost > (found?.students ?? 0)) found = { atSec: buckets[index].atSec, students: lost };
  }
  return found;
}

function skippedPart(buckets: HeatBucket[]): HeatInsight | null {
  const peakAfter = new Array<number>(buckets.length).fill(0);
  for (let index = buckets.length - 2; index >= 0; index--) {
    peakAfter[index] = Math.max(peakAfter[index + 1], buckets[index + 1].viewers);
  }

  let found: HeatInsight | null = null;
  let peakBefore = 0;
  for (let index = 0; index < buckets.length; index++) {
    const depth = Math.min(peakBefore, peakAfter[index]) - buckets[index].viewers;
    if (depth > (found?.students ?? 0)) found = { atSec: buckets[index].atSec, students: depth };
    peakBefore = Math.max(peakBefore, buckets[index].viewers);
  }
  return found;
}
