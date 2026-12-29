import 'dotenv/config';
import mongoose from 'mongoose';
import { ScidType } from '../src/shared/constants/scid-constants';
import { createScid } from '../src/shared/utils/scid.util';

const COLLECTIONS: Array<[string, ScidType]> = [
  ['users', ScidType.User],
  ['adminroles', ScidType.AdminRole],
  ['countries', ScidType.Country],
  ['cities', ScidType.City],
  ['currencies', ScidType.Currency],
  ['languages', ScidType.Language],
  ['media', ScidType.Media],
  ['platforms', ScidType.Platform],
  ['platformdomains', ScidType.PlatformDomain],
  ['platformroles', ScidType.PlatformRole],
  ['platformpermissions', ScidType.PlatformPermission],
  ['platformlanguages', ScidType.PlatformLanguage],
];

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');
  await mongoose.connect(uri);

  for (const [name, type] of COLLECTIONS) {
    const col = mongoose.connection.collection(name);
    const cursor = col.find({ scid: { $exists: false } }, { projection: { _id: 1 } });
    let count = 0;
    for await (const doc of cursor) {
      await col.updateOne({ _id: doc._id }, { $set: { scid: createScid(type) } });
      count++;
    }
    console.log(`${name.padEnd(22)} ${count} updated`);
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
