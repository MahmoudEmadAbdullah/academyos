import { planLabel } from 'src/shared/constants/billing-constants';
import { HttpException, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { RENEWAL_REMINDER_DAYS } from 'src/shared/constants';
import { EntitlementMeters } from '../../entitlements/services/entitlement-meters.service';
import { FindPlanByKeyService } from '../../plans/services/find-plan-by-key.service';
import { MoveWalletBalanceService } from '../../wallets/services/move-wallet-balance.service';
import { Subscription, SubscriptionDocument } from '../schemas/subscription.schema';
import { addMonths } from '../utils/quote-subscription.util';
import { CURRENT_STATUSES } from './find-current-subscription.service';
import { PERIOD_MONTHS } from '@academyos/constants';
import { PlanKind, SubscriptionSource, SubscriptionStatus, WalletReason } from '@academyos/enums';

const DAY_MS = 24 * 60 * 60 * 1000;
const BATCH = 200;

export type RenewalEvent = {
  platformId: string;
  payerId: string | null;
  planName: { ar: string; en: string };
  endsAt: Date;
} & (
  | { type: 'reminder'; daysLeft: number; trial: boolean; autoRenew: boolean; priceMinor: number }
  | { type: 'renewed'; amountMinor: number; lostDomains: boolean }
  | { type: 'expired'; trial: boolean; reason: 'trial' | 'auto_renew_off' | 'insufficient' | 'failed' }
);

@Injectable()
export class RunSubscriptionRenewalsService {
  private readonly logger = new Logger(RunSubscriptionRenewalsService.name);

  constructor(
    @InjectModel(Subscription.name) private readonly model: Model<SubscriptionDocument>,
    private readonly findPlanByKeyService: FindPlanByKeyService,
    private readonly moveWalletBalanceService: MoveWalletBalanceService,
    private readonly meters: EntitlementMeters,
  ) {}

  async execute(now = new Date()): Promise<RenewalEvent[]> {
    return [...(await this.remind(now)), ...(await this.settleDue(now))];
  }

  private async remind(now: Date): Promise<RenewalEvent[]> {
    const horizon = Math.max(...RENEWAL_REMINDER_DAYS);
    const soon = await this.model
      .find({
        status: { $in: CURRENT_STATUSES },
        endsAt: { $gt: now, $lte: new Date(now.getTime() + horizon * DAY_MS) },
      })
      .limit(BATCH);

    const events: RenewalEvent[] = [];
    for (const subscription of soon) {
      const daysLeft = Math.ceil((subscription.endsAt.getTime() - now.getTime()) / DAY_MS);
      const due = RENEWAL_REMINDER_DAYS.filter((days) => daysLeft <= days && !subscription.remindersSent.includes(days));
      if (!due.length) continue;

      const claimed = await this.model.updateOne(
        { _id: subscription._id, remindersSent: { $nin: due } },
        { $addToSet: { remindersSent: { $each: RENEWAL_REMINDER_DAYS.filter((days) => daysLeft <= days) } } },
      );
      if (!claimed.modifiedCount) continue;

      events.push({
        type: 'reminder',
        platformId: String(subscription.platform),
        payerId: subscription.payer ? String(subscription.payer) : null,
        planName: subscription.planSnapshot.name,
        endsAt: subscription.endsAt,
        daysLeft,
        trial: subscription.status === SubscriptionStatus.TRIALING,
        autoRenew: subscription.autoRenew,
        priceMinor: subscription.planSnapshot.priceMinor,
      });
    }
    return events;
  }

  private async settleDue(now: Date): Promise<RenewalEvent[]> {
    const due = await this.model
      .find({ status: { $in: CURRENT_STATUSES }, endsAt: { $lte: now }, renewalAttemptedAt: null })
      .limit(BATCH);

    const events: RenewalEvent[] = [];
    for (const candidate of due) {
      const subscription = await this.model.findOneAndUpdate(
        { _id: candidate._id, renewalAttemptedAt: null, status: { $in: CURRENT_STATUSES } },
        { $set: { renewalAttemptedAt: now } },
        { new: true },
      );
      if (!subscription) continue;

      try {
        events.push(await this.settle(subscription, now));
      } catch (error) {
        this.logger.error(`تجديد ${String(subscription._id)} وقع: ${(error as Error).message}`);
      }
    }
    return events;
  }

  private async settle(subscription: SubscriptionDocument, now: Date): Promise<RenewalEvent> {
    const base = {
      platformId: String(subscription.platform),
      payerId: subscription.payer ? String(subscription.payer) : null,
      planName: subscription.planSnapshot.name,
      endsAt: subscription.endsAt,
    };
    const trial = subscription.status === SubscriptionStatus.TRIALING;
    const expired = (reason: 'trial' | 'auto_renew_off' | 'insufficient' | 'failed'): RenewalEvent => ({
      ...base,
      type: 'expired',
      trial,
      reason,
    });

    if (trial) return expired('trial');
    if (!subscription.autoRenew || !subscription.payer || !subscription.period) return expired('auto_renew_off');

    const target = subscription.nextPlan ?? { key: subscription.planSnapshot.key, period: subscription.period };
    const plan = await this.findPlanByKeyService.execute(target.key);
    if (!plan || plan.kind !== PlanKind.PAID || !plan.prices) return expired('failed');

    const priceMinor = plan.prices[target.period];
    const nextId = new Types.ObjectId();
    try {
      await this.moveWalletBalanceService.debit({
        userId: String(subscription.payer),
        amountMinor: priceMinor,
        reason: WalletReason.SUBSCRIPTION,
        idempotencyKey: `renew:${String(subscription._id)}`,
        ref: { kind: 'subscription', id: String(nextId) },
        note: planLabel(plan.name),
      });
    } catch (error) {
      if (error instanceof HttpException) return expired('insufficient');
      throw error;
    }

    const lateBy = now.getTime() - subscription.endsAt.getTime();
    const startsAt = lateBy > DAY_MS ? now : subscription.endsAt;

    subscription.status = SubscriptionStatus.REPLACED;
    await subscription.save();
    await this.model.create({
      _id: nextId,
      platform: subscription.platform,
      payer: subscription.payer,
      plan: plan._id,
      planSnapshot: { key: plan.key, name: plan.name, priceMinor, currency: plan.currency },
      entitlements: plan.entitlements,
      status: SubscriptionStatus.ACTIVE,
      period: target.period,
      startsAt,
      endsAt: addMonths(startsAt, PERIOD_MONTHS[target.period]),
      source: SubscriptionSource.RENEWAL,
      replaces: subscription._id,
    });

    return {
      ...base,
      type: 'renewed',
      planName: plan.name,
      amountMinor: priceMinor,
      lostDomains: await this.losesDomains(String(subscription.platform), plan.entitlements.custom_domains),
    };
  }

  private async losesDomains(platformId: string, allowed: unknown): Promise<boolean> {
    const limit = typeof allowed === 'number' ? allowed : 0;
    if (limit < 0) return false;
    const meter = this.meters.get('custom_domains');
    const used = meter ? await meter(platformId).catch(() => 0) : 0;
    return used > limit;
  }
}
