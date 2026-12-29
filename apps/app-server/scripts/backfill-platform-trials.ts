import 'dotenv/config';
import mongoose, { Types } from 'mongoose';
import { Plan, PlanSchema } from '../src/domains/billing/plans/schemas/plan.schema';
import { Subscription, SubscriptionSchema } from '../src/domains/billing/subscriptions/schemas/subscription.schema';
import { TRIAL_DAYS } from '../src/shared/constants/billing-constants';
import { PlanKey, SubscriptionSource, SubscriptionStatus } from '@academyos/enums';

const APPLY = process.argv.includes('--apply');
const DAY_MS = 24 * 60 * 60 * 1000;

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');
  await mongoose.connect(uri);

  const plans = mongoose.model(Plan.name, PlanSchema);
  const subscriptions = mongoose.model(Subscription.name, SubscriptionSchema);
  const platforms = mongoose.connection.collection('platforms');

  const trial = await plans.findOne({ key: PlanKey.TRIAL, deleted: { $ne: true } }).lean();
  if (!trial) throw new Error('باقة التجربة مش موجودة — شغّل السيرفر مرّة عشان الباقات تتزرع');

  const subscribed = new Set((await subscriptions.distinct('platform')).map(String));
  const cursor = platforms.find({ deleted: { $ne: true } }, { projection: { subdomain: 1, owner: 1 } });

  const startsAt = new Date();
  const endsAt = new Date(startsAt.getTime() + TRIAL_DAYS * DAY_MS);
  let total = 0;
  let skipped = 0;
  let granted = 0;
  let failed = 0;

  for await (const platform of cursor) {
    total++;
    if (subscribed.has(String(platform._id))) {
      skipped++;
      continue;
    }

    if (!APPLY) {
      granted++;
      console.log(`  + ${String(platform.subdomain)}`);
      continue;
    }

    try {
      await subscriptions.create({
        platform: platform._id,
        payer: platform.owner ? new Types.ObjectId(String(platform.owner)) : null,
        plan: trial._id,
        planSnapshot: { key: trial.key, name: trial.name, priceMinor: 0, currency: trial.currency },
        entitlements: trial.entitlements,
        status: SubscriptionStatus.TRIALING,
        period: null,
        startsAt,
        endsAt,
        source: SubscriptionSource.SYSTEM,
      });
      granted++;
      console.log(`  ✓ ${String(platform.subdomain)}`);
    } catch (error) {
      failed++;
      console.log(`  ✗ ${String(platform.subdomain)} — ${(error as Error).message}`);
    }
  }

  console.log('');
  console.log(`المنصّات: ${total} · عندها اشتراك: ${skipped} · ${APPLY ? 'اتفعّلت' : 'هتتفعّل'}: ${granted}${failed ? ` · فشلت: ${failed}` : ''}`);
  console.log(`التجربة تنتهي: ${endsAt.toISOString()}`);
  if (!APPLY) console.log('معاينة بس — للكتابة: npm run billing:backfill -- --apply');

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
