import 'dotenv/config';
import mongoose from 'mongoose';

const arg = (name: string): number | undefined => {
  const index = process.argv.indexOf(`--${name}`);
  const value = index >= 0 ? Number(process.argv[index + 1]) : NaN;
  return Number.isFinite(value) ? value : undefined;
};

const pick = (sorted: number[], q: number): number => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] : 0);
const round = (value: number): string => Math.round(value).toLocaleString('en-US');

async function main() {
  const days = arg('days') ?? 30;
  const priceIn = arg('in');
  const priceOut = arg('out');
  const egp = arg('egp');

  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');
  await mongoose.connect(uri);

  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const rows = await mongoose.connection
    .collection('assistantmessages')
    .find({ role: 'assistant', totalTokens: { $gt: 0 }, createdAt: { $gte: since } })
    .project({ aiModel: 1, promptTokens: 1, completionTokens: 1, toolCalls: 1 })
    .toArray();

  console.log(`ردود أطلس بتوكنز مسجّلة في آخر ${days} يومًا: ${rows.length}`);
  if (!rows.length) {
    await mongoose.disconnect();
    return;
  }

  const models = new Map<string, typeof rows>();
  for (const row of rows) {
    const key = String(row.aiModel ?? 'غير معروف');
    models.set(key, [...(models.get(key) ?? []), row]);
  }

  for (const [model, list] of models) {
    const prompt = list.map((row) => Number(row.promptTokens ?? 0)).sort((a, b) => a - b);
    const completion = list.map((row) => Number(row.completionTokens ?? 0)).sort((a, b) => a - b);
    const mean = (values: number[]) => values.reduce((total, value) => total + value, 0) / values.length;
    const withTools = list.filter((row) => Array.isArray(row.toolCalls) && row.toolCalls.length).length;

    console.log(`\n── ${model} · ${list.length} ردّ · ${Math.round((withTools / list.length) * 100)}٪ منها بأدوات`);
    console.log(`   الدخل  : متوسط ${round(mean(prompt))} · وسيط ${round(pick(prompt, 0.5))} · p90 ${round(pick(prompt, 0.9))} · أقصى ${round(prompt[prompt.length - 1])}`);
    console.log(`   الخرج  : متوسط ${round(mean(completion))} · وسيط ${round(pick(completion, 0.5))} · p90 ${round(pick(completion, 0.9))} · أقصى ${round(completion[completion.length - 1])}`);

    if (priceIn !== undefined && priceOut !== undefined) {
      const cost = (input: number, output: number) => (input * priceIn + output * priceOut) / 1_000_000;
      const average = cost(mean(prompt), mean(completion));
      const heavy = cost(pick(prompt, 0.9), pick(completion, 0.9));
      const money = (usd: number) => `$${usd.toFixed(5)}${egp ? ` ≈ ${(usd * egp).toFixed(3)} جنيه` : ''}`;
      console.log(`   التكلفة: متوسط ${money(average)} للرسالة · p90 ${money(heavy)}`);
      console.log(`   ١٠٠ رسالة ≈ ${money(average * 100)} · ١٬٠٠٠ رسالة ≈ ${money(average * 1000)}`);
    }
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
