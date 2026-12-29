import { Injectable, NotFoundException } from '@nestjs/common';
import { FindTranslationsService } from '../../translations/services';
import { BuildTranslationSourcesService, SourceItem } from './build-translation-sources.service';
import { PresentedEntry, TranslationCounts, countFields, presentEntries } from './present-translation-item';
import { TranslationLocaleService, TranslationLocales } from './translation-locale.service';
import { TranslationKind } from '@academyos/enums';

export interface TranslationItemView extends TranslationCounts {
  kind: TranslationKind;
  id: string;
  title: string;
  from: string;
  to: string;
  entries: PresentedEntry[];
}

@Injectable()
export class GetTranslationItemService {
  constructor(
    private readonly translationLocaleService: TranslationLocaleService,
    private readonly buildTranslationSourcesService: BuildTranslationSourcesService,
    private readonly findTranslationsService: FindTranslationsService,
  ) {}

  async execute(platformId: string, locale: string, kind: TranslationKind, id: string): Promise<TranslationItemView> {
    const locales = await this.translationLocaleService.execute(platformId, locale);
    const item = await this.source(platformId, kind, id);
    return this.present(platformId, locales, item);
  }

  async source(platformId: string, kind: TranslationKind, id: string): Promise<SourceItem> {
    const [item] = await this.buildTranslationSourcesService.execute(platformId, { kind, id });
    if (!item) throw new NotFoundException('العنصر غير موجود');
    return item;
  }

  async present(platformId: string, { from, to }: TranslationLocales, item: SourceItem): Promise<TranslationItemView> {
    const index = await this.findTranslationsService.execute(platformId, to, item.entries.map((entry) => entry.key));
    const entries = presentEntries(item, index, to);
    return { kind: item.kind, id: item.id, title: item.title, from, to, entries, ...countFields(entries) };
  }
}
