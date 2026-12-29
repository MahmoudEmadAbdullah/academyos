import { BadRequestException, Injectable } from '@nestjs/common';
import { DEFAULT_PLATFORM_LOCALE, isSupportedLocale } from 'src/shared/constants';
import { FindPlatformLanguagesService } from 'src/domains/platforms/platform-languages/services';

export interface TranslationLocales {
  from: string;
  to: string;
}

@Injectable()
export class TranslationLocaleService {
  constructor(private readonly findPlatformLanguagesService: FindPlatformLanguagesService) {}

  async execute(platformId: string, locale: string): Promise<TranslationLocales> {
    if (!isSupportedLocale(locale)) throw new BadRequestException('اللغة غير مدعومة');
    const rows = await this.findPlatformLanguagesService.execute(platformId);
    const from = rows.find((row) => row.isDefault)?.locale ?? DEFAULT_PLATFORM_LOCALE;
    if (locale === from) throw new BadRequestException('هذه هي اللغة الأصلية للمنصّة — لا تحتاج إلى ترجمة');
    if (!rows.some((row) => row.locale === locale)) {
      throw new BadRequestException('يُرجى إضافة اللغة من إعدادات المنصّة أولًا');
    }
    return { from, to: locale };
  }
}
