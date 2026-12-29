const path = require('node:path');
const root = path.resolve(__dirname, '..');
require(path.join(root, 'node_modules/dotenv')).config({ path: path.join(root, '.env'), quiet: true });
const mongoose = require(path.join(root, 'node_modules/mongoose'));

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const [kind, id] = process.argv.slice(2);
  const db = mongoose.connection.db;
  let row = null;
  if (kind === 'user') {
    row = await db.collection('crm_contacts').findOne({ user: new mongoose.Types.ObjectId(id) });
    if (row) row.inbounds = await db.collection('crm_inbounds').find({ contact: row._id }).toArray();
  }
  process.stdout.write(row ? JSON.stringify(row) : '');
  await mongoose.disconnect();
})();
