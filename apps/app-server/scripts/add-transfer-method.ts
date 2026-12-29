import 'dotenv/config';
import mongoose from 'mongoose';
import {
  TransferMethod,
  TransferMethodSchema,
} from '../src/domains/billing/transfer-methods/schemas/transfer-method.schema';
import { TransferMethodKind } from '@academyos/enums';

const arg = (name: string): string | undefined => {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
};

const APPLY = process.argv.includes('--apply');

async function main() {
  const number = arg('number')?.trim();
  if (!number) throw new Error('الرقم مطلوب: --number 01xxxxxxxxx');

  const kind = (arg('kind') ?? TransferMethodKind.WALLET) as TransferMethodKind;
  if (!Object.values(TransferMethodKind).includes(kind)) throw new Error(`نوع غير معروف: ${kind}`);
  if (kind === TransferMethodKind.WALLET && !/^01[0125]\d{8}$/.test(number)) {
    throw new Error(`رقم محفظة غير صالح: ${number}`);
  }

  const label = { ar: arg('ar') ?? 'فودافون كاش', en: arg('en') ?? 'Vodafone Cash' };
  const holderName = arg('holder') ?? '';

  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');
  await mongoose.connect(uri);
  const methods = mongoose.model(TransferMethod.name, TransferMethodSchema);

  const existing = await methods.findOne({ kind, number, deleted: false }).lean();
  const count = await methods.countDocuments({ deleted: false });

  console.log(`${label.ar} / ${label.en} · ${number}${holderName ? ` · ${holderName}` : ''}`);
  if (existing) {
    console.log(existing.active ? 'موجودة وشغّالة — مفيش حاجة تتعمل' : 'موجودة بس موقوفة — فعّلها من بوابة الإدارة');
  } else if (!APPLY) {
    console.log('معاينة بس — للكتابة ضيف --apply');
  } else {
    await methods.create({
      kind,
      label,
      number,
      holderName,
      instructions: {
        ar: 'حوّل المبلغ إلى الرقم ثم ارفع لقطة شاشة لإيصال التحويل.',
        en: 'Transfer the amount to this number, then upload a screenshot of the receipt.',
      },
      currency: null,
      active: true,
      order: count,
    });
    console.log('✓ اتضافت');
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
