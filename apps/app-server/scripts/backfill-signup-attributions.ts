import 'dotenv/config';
import mongoose, { Types } from 'mongoose';
import { MarketingCampaign, MarketingCampaignSchema } from '../src/domains/marketing/marketing/schemas/marketing-campaign.schema';
import { SignupAttribution, SignupAttributionSchema } from '../src/domains/marketing/marketing/schemas/signup-attribution.schema';
import { normalizeTag } from '../src/domains/marketing/marketing/utils/attribution.util';

const APPLY = process.argv.includes('--apply');

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');
  await mongoose.connect(uri);

  const attributions = mongoose.model(SignupAttribution.name, SignupAttributionSchema);
  const campaigns = mongoose.model(MarketingCampaign.name, MarketingCampaignSchema);
  await attributions.syncIndexes();

  const done = new Set((await attributions.distinct('user')).map(String));
  const codes = new Map((await campaigns.find({}).select('code').lean()).map((row) => [row.code, row._id as Types.ObjectId]));
  const users = mongoose.connection.collection('users');
  const cursor = users.find({ deleted: { $ne: true } }, { projection: { utm: 1, register_source: 1, createdAt: 1, internal: 1 } });

  let total = 0;
  let skipped = 0;
  let tagged = 0;
  let written = 0;
  const sources = new Map<string, number>();

  for await (const user of cursor) {
    total++;
    if (done.has(String(user._id))) {
      skipped++;
      continue;
    }
    const last = normalizeTag(user.utm as Record<string, unknown> | null);
    if (last) {
      tagged++;
      sources.set(last.source ?? '—', (sources.get(last.source ?? '—') ?? 0) + 1);
    }
    if (!APPLY) continue;
    try {
      await attributions.create({
        user: user._id,
        registeredAt: (user.createdAt as Date | undefined) ?? (user._id as Types.ObjectId).getTimestamp(),
        method: 'backfill',
        client: user.register_source === 'web' || user.register_source === 'mobile' ? user.register_source : 'unknown',
        last,
        first: null,
        raw: { last: null, first: null },
        campaign: last?.campaign ? (codes.get(last.campaign) ?? null) : null,
        internal: user.internal === true,
      });
      written++;
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
    }
  }

  console.log(`الحسابات: ${total} · عندها سطر: ${skipped} · ناقصها سطر: ${total - skipped} (منهم بوسم: ${tagged})`);
  for (const [source, count] of [...sources].sort((a, b) => b[1] - a[1])) console.log(`  ${source}: ${count}`);
  console.log(APPLY ? `اتكتب: ${written}` : 'معاينة — شغّل بـ --apply للكتابة');
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
