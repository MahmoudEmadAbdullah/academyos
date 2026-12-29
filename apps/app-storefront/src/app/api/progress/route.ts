import { ApiError } from '@/lib/api';
import { resolveHost } from '@/lib/host';
import { COMPLETE_LESSON, RECORD_LESSON_PROGRESS } from '@/lib/queries';
import { studentRequest } from '@/lib/student-session';

const MAX_RANGES = 200;

interface Body {
  course?: unknown;
  lesson?: unknown;
  ranges?: unknown;
  position?: unknown;
  plays?: unknown;
  playId?: unknown;
  seq?: unknown;
  done?: unknown;
}

export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return Response.json({ error: 'جسم الطلب غير صالح' }, { status: 400 });
  }

  const course = typeof body.course === 'string' ? body.course : '';
  const lesson = typeof body.lesson === 'string' ? body.lesson : '';
  if (!course || !lesson) {
    return Response.json({ error: 'الكورس والدرس مطلوبان' }, { status: 400 });
  }

  const host = await resolveHost();

  try {
    if (body.done === true) {
      const data = await studentRequest<{ completeLesson: ProgressResult }>(COMPLETE_LESSON, {
        input: { host, course, lesson },
      });
      return Response.json(summarize(data.completeLesson));
    }

    const ranges = readRanges(body.ranges);
    const position = Math.max(0, Math.floor(Number(body.position) || 0));
    const plays = readRanges(body.plays);
    const playId = typeof body.playId === 'string' && body.playId.length <= 64 ? body.playId : null;
    const seq = Number.isInteger(body.seq) && (body.seq as number) > 0 ? (body.seq as number) : null;

    const data = await studentRequest<{ recordLessonProgress: ProgressResult }>(RECORD_LESSON_PROGRESS, {
      input: {
        host,
        course,
        lesson,
        ranges,
        position,
        ...(playId && seq && plays.length ? { plays, playId, seq } : {}),
      },
    });
    return Response.json(summarize(data.recordLessonProgress));
  } catch (error) {
    const status = error instanceof ApiError && /NO_SESSION|ACCESS_REQUIRED|TOKEN/.test(error.code ?? '') ? 401 : 502;
    if (error instanceof Error && error.message === 'NO_SESSION') {
      return Response.json({ error: 'لا توجد جلسة' }, { status: 401 });
    }
    return Response.json({ error: 'تعذّر الحفظ' }, { status });
  }
}

interface ProgressResult {
  progress: {
    watchedSec: number;
    durationSec: number;
    lastPositionSec: number;
    completedAt: string | null;
  };
  completion: {
    total: number;
    completed: number;
    ratio: number;
    finished: boolean;
  };
}

const summarize = (result: ProgressResult) => ({
  watchedSec: result.progress.watchedSec,
  completed: Boolean(result.progress.completedAt),
  completion: result.completion,
});

function readRanges(raw: unknown): { start: number; end: number }[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .slice(0, MAX_RANGES)
    .map((item) => {
      const pair = item as { start?: unknown; end?: unknown };
      return {
        start: Math.floor(Number(pair?.start)),
        end: Math.ceil(Number(pair?.end)),
      };
    })
    .filter(({ start, end }) => Number.isFinite(start) && Number.isFinite(end) && start >= 0 && end > start);
}
