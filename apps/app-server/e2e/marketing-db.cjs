const path = require('node:path');
const root = path.resolve(__dirname, '..');
require(path.join(root, 'node_modules/dotenv')).config({ path: path.join(root, '.env'), quiet: true });
const mongoose = require(path.join(root, 'node_modules/mongoose'));

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  let [kind, id] = process.argv.slice(2);
  if (kind === 'email') {
    const user = await mongoose.connection.db.collection('users').findOne({ email: id.toLowerCase() }, { projection: { _id: 1 } });
    if (!user) {
      await mongoose.disconnect();
      return;
    }
    kind = 'attribution';
    id = String(user._id);
  }
  const collection = kind === 'click' ? 'marketing_link_clicks' : 'marketing_signup_attributions';
  const filter = kind === 'click' ? { _id: new mongoose.Types.ObjectId(id) } : { user: new mongoose.Types.ObjectId(id) };
  const row = await mongoose.connection.db.collection(collection).findOne(filter);
  process.stdout.write(row ? JSON.stringify(row) : '');
  await mongoose.disconnect();
})();
