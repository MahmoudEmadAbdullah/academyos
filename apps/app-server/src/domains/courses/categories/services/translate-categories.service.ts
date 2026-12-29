import { Injectable } from '@nestjs/common';
import { FindTranslationsService } from 'src/domains/translations/translations/services';
import { translationKey } from 'src/domains/translations/translations/translation.util';
import { TranslatableCategory, translateCategory } from '../utils/category-translation.util';
import { TranslationResourceType } from '@academyos/enums';

@Injectable()
export class TranslateCategoriesService {
  constructor(private readonly findTranslationsService: FindTranslationsService) {}

  async execute<T extends TranslatableCategory>(
    platformId: string,
    locale: string | null | undefined,
    rows: readonly { id: string; target: T }[],
  ): Promise<void> {
    if (!locale || !rows.length) return;
    const keyOf = (id: string) => translationKey(TranslationResourceType.COURSE_CATEGORY, id);
    const index = await this.findTranslationsService.execute(platformId, locale, [...new Set(rows.map((row) => keyOf(row.id)))]);
    if (!index.size) return;
    for (const { id, target } of rows) {
      const fields = index.get(keyOf(id));
      if (fields) translateCategory(target, (path) => fields.get(path)?.value || undefined);
    }
  }
}
