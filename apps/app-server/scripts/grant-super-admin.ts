import 'dotenv/config';
import mongoose from 'mongoose';
import { SUPER_ADMIN_ROLE } from '@academyos/constants';

const arg = (name: string): string | undefined => {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
};

const APPLY = process.argv.includes('--apply');

async function main() {
  const email = arg('email')?.trim().toLowerCase();
  const phone = arg('phone')?.replace(/\D/g, '');
  if (!email && !phone) throw new Error('حدّد الحساب: --email أو --phone');

  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');
  await mongoose.connect(uri);
  const users = mongoose.connection.collection('users');
  const roles = mongoose.connection.collection('adminroles');

  const role = await roles.findOne({ name: SUPER_ADMIN_ROLE, deleted: false });
  if (!role) throw new Error('دور SUPER_ADMIN مش موجود — شغّل السيرفر مرّة عشان يتزرع');

  const matches = await users
    .find({ deleted: { $ne: true }, ...(email ? { email } : { phone: { $regex: `${phone!.replace(/^0+/, '')}$` } }) })
    .project({ fullname: 1, email: 1, phone: 1, adminRole: 1, blocked: 1 })
    .toArray();

  if (!matches.length) throw new Error('مفيش حساب بالمعرّف ده');
  if (matches.length > 1) throw new Error(`المعرّف بيطابق ${matches.length} حسابات — اكتبه كاملًا`);

  const user = matches[0];
  const current = await roles.countDocuments({ _id: role._id }).then(() => users.countDocuments({ adminRole: role._id, deleted: { $ne: true } }));
  console.log(`الحساب: ${String(user.fullname)} · ${String(user.email ?? user.phone)}`);
  console.log(`مشرفون خارقون حاليًّا: ${current}`);

  if (user.blocked) throw new Error('الحساب محظور');
  if (String(user.adminRole ?? '') === String(role._id)) {
    console.log('الحساب SUPER_ADMIN بالفعل — مفيش حاجة تتعمل');
  } else if (!APPLY) {
    console.log('معاينة بس — للكتابة ضيف --apply');
  } else {
    await users.updateOne({ _id: user._id }, { $set: { adminRole: role._id } });
    console.log('✓ بقى SUPER_ADMIN — يدخل من لوحة الإدارة بنفس كلمة السر');
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error((err as Error).message);
  process.exit(1);
});
