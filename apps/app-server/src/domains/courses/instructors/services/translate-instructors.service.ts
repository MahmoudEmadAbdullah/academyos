import { Injectable } from '@nestjs/common';
import { FindTranslationsService } from 'src/domains/translations/translations/services';
import { translationKey } from 'src/domains/translations/translations/translation.util';
import { TranslatableInstructor, translateInstructor } from '../utils/instructor-translation.util';
import { TranslationResourceType } from '@academyos/enums';

@Injectable()
export class TranslateInstructorsService {
  constructor(private readonly findTranslationsService: FindTranslationsService) {}

  async execute<T extends TranslatableInstructor>(
    platformId: string,
    locale: string | null | undefined,
    rows: { id: string; target: T }[],
  ): Promise<void> {
    if (!locale || !rows.length) return;
    const keyOf = (id: string) => translationKey(TranslationResourceType.INSTRUCTOR, id);
    const index = await this.findTranslationsService.execute(platformId, locale, rows.map((row) => keyOf(row.id)));
    if (!index.size) return;
    for (const { id, target } of rows) {
      const fields = index.get(keyOf(id));
      if (fields) translateInstructor(target, (path) => fields.get(path)?.value || undefined);
    }
  }
}
