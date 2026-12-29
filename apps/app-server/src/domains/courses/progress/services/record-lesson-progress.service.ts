import { lessonCompletion } from '../utils/lesson-completion.util';
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { LESSON_COMPLETION_RATIO, MAX_PLAYBACK_RATE, MAX_PLAY_SEGMENTS, MAX_WATCH_RANGES, PROGRESS_GRACE_SEC, VIEW_BUCKETS } from 'src/shared/constants';
import { OpenMediaStreamService } from 'src/domains/media/media/services';
import { LessonDocument } from '../../courses/schemas/lesson.schema';
import { activeCheckpoints } from '../../courses/utils/lesson-checkpoints.util';
import { LessonProgress, LessonProgressDocument } from '../schemas/lesson-progress.schema';
import {
  WatchRange,
  clampRanges,
  mergeRanges,
  subtractRanges,
  takeSeconds,
  totalSec,
} from '../utils/watch-ranges.util';
import { addPlays, takePlaySeconds } from '../utils/view-buckets.util';
import { LearningEvents } from 'src/domains/events/events/emitters';
import { AnnounceCourseCompletionService } from './announce-course-completion.service';
import { LessonKind } from '@academyos/enums';

export interface RecordProgressInput {
  platform: string;
  platformAccount: string;
  lesson: LessonDocument;
  ranges: WatchRange[];
  position: number;
  plays?: WatchRange[];
  playId?: string | null;
  seq?: number | null;
}

@Injectable()
export class RecordLessonProgressService {
  constructor(
    @InjectModel(LessonProgress.name) private readonly progressModel: Model<LessonProgressDocument>,
    private readonly openMediaStreamService: OpenMediaStreamService,
    private readonly learningEvents: LearningEvents,
    private readonly announceCourseCompletionService: AnnounceCourseCompletionService,
  ) {}

  async execute(input: RecordProgressInput): Promise<LessonProgressDocument> {
    const { lesson } = input;

    if (lesson.kind !== LessonKind.VIDEO) {
      throw new BadRequestException({
        code: 'NOT_A_VIDEO',
        message: 'هذا الدرس ليس فيديو — استخدم «أتممت الدرس»',
      });
    }

    if (input.ranges.length > MAX_WATCH_RANGES || (input.plays?.length ?? 0) > MAX_PLAY_SEGMENTS) {
      throw new BadRequestException({ code: 'TOO_MANY_RANGES', message: 'عدد الفترات أكبر من المسموح' });
    }

    const platform = new Types.ObjectId(input.platform);
    const platformAccount = new Types.ObjectId(input.platformAccount);

    const existing = await this.progressModel.findOne({ platformAccount, lesson: lesson._id });

    const durationSec = existing?.durationSec || (await this.resolveDuration(lesson, input.platform));
    if (!(durationSec > 0)) {
      throw new BadRequestException({ code: 'DURATION_UNKNOWN', message: 'الفيديو ما زال قيد التجهيز' });
    }

    const passed = new Set(
      (existing?.checkpoints ?? []).filter((row) => row.passedAt).map((row) => String(row.checkpoint)),
    );
    const gate = activeCheckpoints(lesson.checkpoints, durationSec).find((row) => !passed.has(String(row._id)));
    const limitSec = gate ? gate.atSec : durationSec;

    const previous = (existing?.watched ?? []).map(([start, end]) => [start, end] as WatchRange);
    const incoming = mergeRanges(clampRanges(input.ranges, limitSec));

    const merged = mergeRanges([...previous, ...incoming]);
    const fresh = subtractRanges(merged, previous);

    const now = new Date();
    const allowance = existing?.lastBeatAt
      ? Math.max(0, (now.getTime() - existing.lastBeatAt.getTime()) / 1000) * MAX_PLAYBACK_RATE
      // Grace applies to the first beat only; on every beat it would let students skip ahead.
      : PROGRESS_GRACE_SEC;

    const credited = totalSec(fresh) <= allowance ? fresh : takeSeconds(fresh, allowance);
    const watched = mergeRanges([...previous, ...credited]);
    const watchedSec = totalSec(watched);

    const completed = lessonCompletion({
      hasHomework: Boolean(lesson.homework),
      homeworkSubmitted: false,
      contentDone: !gate && watchedSec / durationSec >= LESSON_COMPLETION_RATIO,
    });
    const lastPositionSec = clamp(input.position, 0, limitSec);

    const play = this.readPlay(input, existing?.lastPlay ?? null);
    const plays = play ? takePlaySeconds(clampRanges(input.plays ?? [], limitSec), allowance) : [];
    const views = plays.length ? addPlays(existing?.views ?? [], plays, durationSec, VIEW_BUCKETS) : null;

    const progress = await this.progressModel.findOneAndUpdate(
      { platformAccount, lesson: lesson._id },
      {
        $set: {
          watched: watched.map(([start, end]) => [start, end]),
          watchedSec,
          durationSec,
          lastPositionSec,
          lastBeatAt: now,
          ...(views ? { views } : {}),
          ...(play ? { lastPlay: play } : {}),
          ...(completed && !existing?.completedAt ? { completedAt: now } : {}),
        },
        $setOnInsert: { platform, course: lesson.course },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );

    const ref = { platform, platformAccount, lesson: lesson._id as never, course: lesson.course };
    if (!existing) this.learningEvents.lessonStarted(ref);
    if (completed && !existing?.completedAt) {
      this.learningEvents.lessonCompleted(ref);
      void this.announceCourseCompletionService.execute(input.platform, input.platformAccount, lesson.course);
    }

    return progress;
  }

  private readPlay(
    input: RecordProgressInput,
    last: { id: string; seq: number } | null,
  ): { id: string; seq: number } | null {
    const id = typeof input.playId === 'string' ? input.playId.slice(0, 64) : '';
    const seq = Number(input.seq);
    if (!id || !Number.isInteger(seq) || seq < 1 || !input.plays?.length) return null;
    if (last && last.id === id && seq <= last.seq) return null;
    return { id, seq };
  }

  private async resolveDuration(lesson: LessonDocument, platformId: string): Promise<number> {
    if (!lesson.media) return 0;

    return this.openMediaStreamService
      .execute(String(lesson.media), platformId)
      .then((stream) => stream.durationSec ?? 0)
      .catch(() => 0);
  }
}

const clamp = (value: number, min: number, max: number): number =>
  Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
