import { BadRequestException, Injectable } from '@nestjs/common';
import { PurgePlatformCacheService } from 'src/domains/themes/storefront-cache/services';
import { SaveTranslationService } from '../../translations/services';
import { GetTranslationItemService, TranslationItemView } from './get-translation-item.service';
import { TranslationLocaleService } from './translation-locale.service';
import { TranslationKind, TranslationSource } from '@academyos/enums';

export interface SaveTranslationsItem {
  key: string;
  path: string;
  value: string;
}

const MAX_FIELDS_PER_SAVE = 500;

@Injectable()
export class SaveTranslationsService {
  constructor(
    private readonly translationLocaleService: TranslationLocaleService,
    private readonly getTranslationItemService: GetTranslationItemService,
    private readonly saveTranslationService: SaveTranslationService,
    private readonly purgePlatformCacheService: PurgePlatformCacheService,
  ) {}

  async execute(
    platformId: string,
    locale: string,
    kind: TranslationKind,
    id: string,
    items: SaveTranslationsItem[],
  ): Promise<TranslationItemView> {
    if (items.length > MAX_FIELDS_PER_SAVE) throw new BadRequestException('عدد الحقول أكبر من المسموح في الحفظ الواحد');
    const locales = await this.translationLocaleService.execute(platformId, locale);
    const item = await this.getTranslationItemService.source(platformId, kind, id);

    const entries = new Map(item.entries.map((entry) => [entry.key, entry]));
    const byKey = new Map<string, SaveTranslationsItem[]>();
    for (const row of items) {
      const entry = entries.get(row.key);
      if (!entry || !entry.fields.some((field) => field.path === row.path)) {
        throw new BadRequestException('حقل غير قابل للترجمة في هذا العنصر');
      }
      byKey.set(row.key, [...(byKey.get(row.key) ?? []), row]);
    }

    let changed = 0;
    for (const [key, rows] of byKey) {
      const entry = entries.get(key)!;
      changed += await this.saveTranslationService.execute({
        platform: platformId,
        locale: locales.to,
        type: entry.type,
        key,
        origin: TranslationSource.HUMAN,
        fields: rows.map((row) => ({
          path: row.path,
          value: row.value ?? '',
          source: entry.fields.find((field) => field.path === row.path)!.value,
        })),
      });
    }
    if (changed) void this.purgePlatformCacheService.execute(platformId);

    return this.getTranslationItemService.present(platformId, locales, item);
  }
}
