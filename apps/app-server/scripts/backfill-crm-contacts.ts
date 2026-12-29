import 'dotenv/config';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { getConnectionToken } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { DatabaseModule } from '../src/infra/database/database.module';
import { CrmModule } from '../src/domains/crm/crm/crm.module';
import { CrmSweepService } from '../src/domains/crm/crm/services';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), DatabaseModule, CrmModule],
})
class CrmBackfillModule {}

async function main() {
  const apply = process.argv.includes('--apply');
  process.env.CRM_AUTO_ASSIGN = 'off';

  const app = await NestFactory.createApplicationContext(CrmBackfillModule, { logger: ['error'] });
  const connection = app.get<Connection>(getConnectionToken());

  const users = await connection.collection('users').countDocuments({ deleted: { $ne: true } });
  const known = await connection.collection('crm_contacts').countDocuments({ user: { $type: 'objectId' } });
  console.log(`الحسابات: ${users} · عندها عميل: ${known} · ناقصها: ${Math.max(0, users - known)}`);

  if (apply) {
    await connection.model('CrmContact').syncIndexes();
    const created = await app.get(CrmSweepService).ensureContacts(null);
    console.log(`اتعمل: ${created}`);
  } else {
    console.log('معاينة — شغّل بـ --apply للكتابة');
  }
  await app.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
