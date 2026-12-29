import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { EVENTS_TIMEZONE, PRACTICE_REMIND_DAYS } from 'src/shared/constants';
import {
  PracticeSession,
  PracticeSessionDocument,
} from '../schemas/practice-session.schema';
import {
  PracticeReminder,
  lastDays,
  practiceDay,
  practiceReminder,
} from '../utils/pick-practice.util';
import { FindPracticePoolService } from './find-practice-pool.service';

export interface PracticeReminderTarget {
  platformAccount: string;
  reminder: PracticeReminder;
}

const MAX_TARGETS = 500;
const ACCESS_BATCH = 10;
const STREAK_LOOKBACK_DAYS = 400;

@Injectable()
export class FindPracticeReminderTargetsService {
  constructor(
    @InjectModel(PracticeSession.name)
    private readonly sessionModel: Model<PracticeSessionDocument>,
    private readonly findPracticePoolService: FindPracticePoolService,
  ) {}

  async execute(
    platformId: string,
    now = new Date(),
  ): Promise<PracticeReminderTarget[]> {
    const platform = new Types.ObjectId(platformId);
    const today = practiceDay(now, EVENTS_TIMEZONE);
    const window = lastDays(today, PRACTICE_REMIND_DAYS + 1);

    const recent = await this.sessionModel
      .find({ platform, day: { $in: window }, completedAt: { $ne: null } })
      .select('platformAccount day')
      .lean();

    const doneToday = new Set(
      recent
        .filter((row) => row.day === today)
        .map((row) => String(row.platformAccount)),
    );
    const candidates = [
      ...new Set(recent.map((row) => String(row.platformAccount))),
    ]
      .filter((account) => !doneToday.has(account))
      .slice(0, MAX_TARGETS);
    if (!candidates.length) return [];

    const history = await this.sessionModel
      .find({
        platform,
        platformAccount: {
          $in: candidates.map((id) => new Types.ObjectId(id)),
        },
        completedAt: { $ne: null },
        day: { $gte: lastDays(today, STREAK_LOOKBACK_DAYS)[0] },
      })
      .select('platformAccount day')
      .lean();

    const daysOf = new Map<string, string[]>();
    for (const row of history) {
      const account = String(row.platformAccount);
      daysOf.set(account, [...(daysOf.get(account) ?? []), row.day]);
    }

    const targets: PracticeReminderTarget[] = [];
    for (let index = 0; index < candidates.length; index += ACCESS_BATCH) {
      const batch = candidates.slice(index, index + ACCESS_BATCH);
      const open = await Promise.all(
        batch.map((account) =>
          this.findPracticePoolService.banks(platformId, account),
        ),
      );

      batch.forEach((account, position) => {
        if (!open[position].length) return;
        const reminder = practiceReminder(
          daysOf.get(account) ?? [],
          today,
          PRACTICE_REMIND_DAYS,
        );
        if (reminder) targets.push({ platformAccount: account, reminder });
      });
    }
    return targets;
  }
}
