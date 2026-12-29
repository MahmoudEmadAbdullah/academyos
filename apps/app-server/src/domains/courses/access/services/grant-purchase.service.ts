import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Entitlement, EntitlementDocument } from '../schemas/entitlement.schema';
import { LearningEvents } from 'src/domains/events/events/emitters';
import { EntitlementScope, EntitlementSource } from '@academyos/enums';

export interface GrantPurchaseInput {
  platform: Types.ObjectId;
  platformAccount: Types.ObjectId;
  order: Types.ObjectId;
  scope: EntitlementScope;
  course: Types.ObjectId | null;
  courses?: Types.ObjectId[];
  durationDays: number | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class GrantPurchaseService {
  constructor(
    @InjectModel(Entitlement.name) private readonly model: Model<EntitlementDocument>,
    private readonly learningEvents: LearningEvents,
  ) {}

  async execute(input: GrantPurchaseInput): Promise<EntitlementDocument> {
    const existing = await this.model.findOne({ order: input.order });
    if (existing) return existing;

    const courses = input.scope === EntitlementScope.COURSES ? (input.courses ?? []) : [];

    const now = Date.now();
    let startsFrom = now;

    if (input.durationDays) {
      const current = await this.model
        .findOne({
          platform: input.platform,
          platformAccount: input.platformAccount,
          scope: input.scope,
          course: input.course,
          ...(input.scope === EntitlementScope.COURSES
            ? { courses: { $size: courses.length, $all: courses } }
            : {}),
          revokedAt: null,
          endsAt: { $gt: new Date(now) },
        })
        .sort({ endsAt: -1 })
        .select('endsAt')
        .lean();
      if (current?.endsAt) startsFrom = Math.max(now, current.endsAt.getTime());
    }

    const entitlement = await this.model.create({
      platform: input.platform,
      platformAccount: input.platformAccount,
      group: null,
      scope: input.scope,
      course: input.course,
      courses,
      source: EntitlementSource.PURCHASE,
      order: input.order,
      startsAt: new Date(now),
      endsAt: input.durationDays ? new Date(startsFrom + input.durationDays * DAY_MS) : null,
    });

    this.learningEvents.enrollmentGranted({
      platform: input.platform,
      platformAccount: input.platformAccount,
      source: 'purchase',
      ref: entitlement._id as Types.ObjectId,
      scope: input.scope,
      course: input.course,
    });

    return entitlement;
  }

  async revoke(order: Types.ObjectId): Promise<void> {
    await this.model.updateMany({ order, revokedAt: null }, { $set: { revokedAt: new Date() } });
  }
}
