import 'dotenv/config';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { getConnectionToken } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { DatabaseModule } from '../src/infra/database/database.module';
import { PlatformThemesModule } from '../src/domains/themes/platform-themes/platform-themes.module';
import { ActivateDefaultThemeService } from '../src/domains/themes/platform-themes/services';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), DatabaseModule, PlatformThemesModule],
})
class ThemeBackfillModule {}

async function main() {
  const dryRun = process.argv.includes('--dry');
  const log = (message: string) => console.log(message);

  const app = await NestFactory.createApplicationContext(ThemeBackfillModule, { logger: ['error'] });
  const connection = app.get<Connection>(getConnectionToken());
  const activateDefaultTheme = app.get(ActivateDefaultThemeService);

  const platforms = connection.collection('platforms');
  const platformThemes = connection.collection('platformthemes');

  const all = await platforms
    .find({ deleted: { $ne: true } }, { projection: { _id: 1, subdomain: 1, name: 1 } })
    .toArray();

  let activated = 0;
  let skipped = 0;
  let failed = 0;

  for (const platform of all) {
    const active = await platformThemes.findOne({
      platform: platform._id,
      isActive: true,
      deleted: { $ne: true },
    });

    if (active) {
      skipped++;
      continue;
    }

    const label = String(platform.subdomain ?? platform._id);

    if (dryRun) {
      log(`[dry] ${label} — محتاج قالب`);
      activated++;
      continue;
    }

    const result = await activateDefaultTheme.execute(String(platform._id));
    if (result) {
      log(`✅ ${label}`);
      activated++;
    } else {
      log(`❌ ${label} — فشل التفعيل`);
      failed++;
    }
  }

  log(
    `${dryRun ? '[dry] ' : ''}المجموع ${all.length} · مفعّل ${activated} · عنده قالب ${skipped} · فشل ${failed}`,
  );

  await app.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
