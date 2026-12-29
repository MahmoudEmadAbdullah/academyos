import 'dotenv/config';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { getConnectionToken } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { DatabaseModule } from '../src/infra/database/database.module';
import { ThemesModule } from '../src/domains/themes/themes/themes.module';
import {
  CreateThemeService,
  EnsureThemeShowcaseService,
  CreateThemeVersionService,
  PublishThemeVersionService,
} from '../src/domains/themes/themes/services';
import { ACADEMY_CATALOG } from '../src/domains/themes/themes/seeds/academy-catalog.seed';
import { ADWAA_CATALOG } from '../src/domains/themes/themes/seeds/adwaa-catalog.seed';
import { RIWAQ_CATALOG } from '../src/domains/themes/themes/seeds/riwaq-catalog.seed';
import { SADEEM_CATALOG } from '../src/domains/themes/themes/seeds/sadeem-catalog.seed';
import { ATHAR_CATALOG } from '../src/domains/themes/themes/seeds/athar-catalog.seed';
import { NAQSH_CATALOG } from '../src/domains/themes/themes/seeds/naqsh-catalog.seed';
import { HESSA_CATALOG } from '../src/domains/themes/themes/seeds/hessa-catalog.seed';
import { MATN_CATALOG } from '../src/domains/themes/themes/seeds/matn-catalog.seed';

const CATALOGS = {
  academy: { ...ACADEMY_CATALOG, name: null, description: null },
  adwaa: ADWAA_CATALOG,
  riwaq: RIWAQ_CATALOG,
  sadeem: SADEEM_CATALOG,
  athar: ATHAR_CATALOG,
  naqsh: NAQSH_CATALOG,
  hessa: HESSA_CATALOG,
  matn: MATN_CATALOG,
} as const;

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), DatabaseModule, ThemesModule],
})
class PublishCatalogModule {}

async function main() {
  const dryRun = process.argv.includes('--dry');
  const log = (message: string) => console.log(message);

  const themeFlag = process.argv.indexOf('--theme');
  const catalogKey = themeFlag === -1 ? 'academy' : process.argv[themeFlag + 1];
  const catalog = CATALOGS[catalogKey as keyof typeof CATALOGS];
  if (!catalog) {
    log(`❌ مفيش كتالوج اسمه "${catalogKey}" — المتاح: ${Object.keys(CATALOGS).join(' · ')}`);
    process.exit(1);
  }

  const app = await NestFactory.createApplicationContext(PublishCatalogModule, {
    logger: ['error'],
  });

  const connection = app.get<Connection>(getConnectionToken());
  const createVersion = app.get(CreateThemeVersionService);
  const publishVersion = app.get(PublishThemeVersionService);

  const existing = await connection
    .collection('themes')
    .findOne({ key: catalog.key, deleted: { $ne: true } });

  if (!existing && !catalog.name) {
    log(`❌ مفيش قالب بالمفتاح "${catalog.key}"`);
    await app.close();
    process.exit(1);
  }

  const widgets: { key: string; blockSchemas?: Record<string, unknown> }[] = catalog.widgetCatalog;
  const blockTypes = widgets.reduce(
    (total, widget) => total + Object.keys(widget.blockSchemas ?? {}).length,
    0,
  );

  log(`القالب   : ${existing?.name ?? `${catalog.name} — جديد، هيتعمل`} (${catalog.key})`);
  log(`الهيكل   : ${catalog.layoutKey}@${catalog.layoutVersion}`);
  log(`widgets  : ${widgets.length} — ${widgets.map((w) => w.key).join(', ')}`);
  log(`بلوكات   : ${blockTypes} نوع`);
  log(`صفحات    : ${catalog.pages.map((p) => p.key).join(', ')}`);
  log(`مجموعات  : ${catalog.groupsOrder.join(' → ')}`);

  if (dryRun) {
    log('\n[dry] مفيش حاجة اتكتبت');
    await app.close();
    return;
  }

  const bump = process.argv.includes('--major')
    ? 'major'
    : process.argv.includes('--minor')
      ? 'minor'
      : 'patch';

  const theme =
    existing ??
    (await app.get(CreateThemeService).execute({
      key: catalog.key,
      name: catalog.name as string,
      description: catalog.description,
    }));
  if (!existing) {
    log(`\n🆕 اتعمل القالب "${catalog.name}"`);
    await app.get(EnsureThemeShowcaseService).execute();
  }

  const version = await createVersion.execute({
    theme: String(theme._id),
    bump,
    layoutKey: catalog.layoutKey,
    layoutVersion: catalog.layoutVersion,
    designTokens: catalog.designTokens,
    settingsSchema: catalog.settingsSchema,
    defaultSettings: catalog.defaultSettings,
    widgetCatalog: catalog.widgetCatalog as never,
    pages: catalog.pages as never,
    groupsOrder: catalog.groupsOrder,
  });

  if (!process.argv.includes('--publish')) {
    log(`\n📝 اتعملت نسخة مسوّدة ${version.semver}  (تسلسل ${version.version})`);
    log('   مش ظاهرة لأي منصّة. عاينها وانشرها من لوحة الإدارة، أو أعد التشغيل بـ --publish');
    await app.close();
    return;
  }

  const published = await publishVersion.execute(String(version._id));

  log(`\n✅ اتنشرت نسخة ${published.version.semver}  (تسلسل ${published.version.version})`);
  log('   المنصات المثبتة هتشوف «فيه ترقية متاحة» — الترقية قرارها');

  await app.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
