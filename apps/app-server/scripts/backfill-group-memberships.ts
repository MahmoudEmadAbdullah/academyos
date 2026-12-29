import 'dotenv/config';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { getConnectionToken } from '@nestjs/mongoose';
import { Connection, Types } from 'mongoose';
import { DatabaseModule } from '../src/infra/database/database.module';

@Module({ imports: [ConfigModule.forRoot({ isGlobal: true }), DatabaseModule] })
class GroupsBackfillModule {}

async function main() {
  const apply = process.argv.includes('--apply');
  const app = await NestFactory.createApplicationContext(GroupsBackfillModule, { logger: ['error'] });
  const connection = app.get<Connection>(getConnectionToken());
  const accounts = connection.collection('platformaccounts');
  const memberships = connection.collection('groupmemberships');

  const open = new Set(
    (await memberships.find({ endsAt: null }, { projection: { group: 1, platformAccount: 1 } }).toArray()).map(
      (row) => `${String(row.group)}:${String(row.platformAccount)}`,
    ),
  );
  const now = new Date();
  const rows: { platform: Types.ObjectId; group: Types.ObjectId; platformAccount: Types.ObjectId; startsAt: Date }[] = [];
  const cursor = accounts.find({ deleted: false, 'groups.0': { $exists: true } }, { projection: { platform: 1, groups: 1 } });
  for await (const account of cursor) {
    for (const group of account.groups ?? []) {
      if (open.has(`${String(group)}:${String(account._id)}`)) continue;
      rows.push({ platform: account.platform, group, platformAccount: account._id as Types.ObjectId, startsAt: now });
    }
  }
  console.log(`عضويات من غير فترة: ${rows.length}`);

  if (apply && rows.length) {
    const result = await memberships.insertMany(
      rows.map((row) => ({ ...row, endsAt: null, source: 'backfill', endReason: null, by: null, createdAt: now, updatedAt: now })),
      { ordered: false },
    );
    console.log(`اتكتب: ${result.insertedCount}`);
  } else if (!apply) {
    console.log('معاينة — شغّل بـ --apply للكتابة');
  }
  await app.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
