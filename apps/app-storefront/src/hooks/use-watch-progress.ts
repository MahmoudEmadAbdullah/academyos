'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type Range = { start: number; end: number };

const BEAT_MS = 10_000;

const CONTINUOUS_SEC = 1.5;

const MAX_PLAYS = 200;

interface Options {
  courseSlug: string;
  lessonId: string;
  completed: boolean;
}

const newPlayId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

interface Result {
  completed: boolean;
  sample: (currentTime: number) => void;
  flush: () => void;
}

export function useWatchProgress({ courseSlug, lessonId, completed }: Options): Result {
  const ranges = useRef<Range[]>([]);
  const plays = useRef<Range[]>([]);
  const playId = useRef<string | null>(null);
  const seq = useRef(1);
  const open = useRef<Range | null>(null);
  const lastSample = useRef<number | null>(null);
  const position = useRef(0);
  const sending = useRef(false);
  const dirty = useRef(false);
  const [done, setDone] = useState(completed);

  const seal = useCallback(() => {
    if (open.current && open.current.end > open.current.start) {
      ranges.current.push(open.current);
      plays.current.push({ ...open.current });
    }
    open.current = null;
    lastSample.current = null;
  }, []);

  const sample = useCallback(
    (currentTime: number) => {
      position.current = currentTime;
      const previous = lastSample.current;

      if (previous === null || currentTime < previous || currentTime - previous > CONTINUOUS_SEC) {
        seal();
        open.current = { start: currentTime, end: currentTime };
      } else if (open.current) {
        open.current.end = currentTime;
        dirty.current = true;
      }

      lastSample.current = currentTime;
    },
    [seal],
  );

  const send = useCallback(
    async (keepalive = false) => {
      if (sending.current) return;

      seal();
      const merged = mergeRanges(ranges.current);
      ranges.current = merged;
      if (!merged.length) return;

      sending.current = true;
      dirty.current = false;
      playId.current ??= newPlayId();
      const batch = plays.current.slice(0, MAX_PLAYS);

      try {
        const response = await fetch('/api/progress', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            course: courseSlug,
            lesson: lessonId,
            ranges: merged,
            position: Math.floor(position.current),
            plays: batch,
            playId: playId.current,
            seq: seq.current,
          }),
          keepalive,
        });

        if (response.ok) {
          plays.current = plays.current.slice(batch.length);
          seq.current += 1;
          const result = (await response.json()) as { completed?: boolean };
          if (result.completed) setDone(true);
        }
      } catch {
      } finally {
        sending.current = false;
      }
    },
    [courseSlug, lessonId, seal],
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (dirty.current) void send();
    }, BEAT_MS);
    return () => window.clearInterval(timer);
  }, [send]);

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden' && dirty.current) void send(true);
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onHide);
    };
  }, [send]);

  const flush = useCallback(() => void send(), [send]);

  return useMemo(() => ({ completed: done, sample, flush }), [done, sample, flush]);
}

function mergeRanges(input: Range[]): Range[] {
  const clean = input.filter((range) => range.end > range.start).sort((a, b) => a.start - b.start);
  const merged: Range[] = [];

  for (const range of clean) {
    const last = merged[merged.length - 1];
    if (last && range.start <= last.end + CONTINUOUS_SEC) last.end = Math.max(last.end, range.end);
    else merged.push({ ...range });
  }

  return merged;
}
