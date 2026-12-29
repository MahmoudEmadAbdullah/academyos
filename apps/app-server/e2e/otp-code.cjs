const path = require('node:path');
const root = path.resolve(__dirname, '..');
require(path.join(root, 'node_modules/dotenv')).config({ path: path.join(root, '.env'), quiet: true });
const mongoose = require(path.join(root, 'node_modules/mongoose'));

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const key = process.argv[2];
  const otp = await mongoose.connection.db
    .collection('otps')
    .findOne(
      key.includes('@') ? { identifier: key.toLowerCase() } : { _id: new mongoose.Types.ObjectId(key) },
      { projection: { code: 1 }, sort: { updatedAt: -1 } },
    );
  process.stdout.write(otp?.code ?? '');
  await mongoose.disconnect();
})();
