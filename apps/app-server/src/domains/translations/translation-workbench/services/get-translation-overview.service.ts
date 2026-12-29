import { Injectable } from '@nestjs/common';
import { FindTranslationsService } from '../../translations/services';
import { BuildTranslationSourcesService } from './build-translation-sources.service';
import { TranslationCounts, countFields, presentEntries } from './present-translation-item';
import { TranslationLocaleService } from './translation-locale.service';
import { TranslationKind } from '@academyos/enums';

export interface TranslationOverviewItem extends TranslationCounts {
  kind: TranslationKind;
  id: string;
  title: string;
}

export interface TranslationOverview {
  from: string;
  to: string;
  totals: TranslationCounts;
  items: TranslationOverviewItem[];
}

@Injectable()
export class GetTranslationOverviewService {
  constructor(
    private readonly translationLocaleService: TranslationLocaleService,
    private readonly buildTranslationSourcesService: BuildTranslationSourcesService,
    private readonly findTranslationsService: FindTranslationsService,
  ) {}

  async execute(platformId: string, locale: string): Promise<TranslationOverview> {
    const { from, to } = await this.translationLocaleService.execute(platformId, locale);
    const items = await this.buildTranslationSourcesService.execute(platformId);
    const index = await this.findTranslationsService.execute(
      platformId,
      to,
      items.flatMap((item) => item.entries.map((entry) => entry.key)),
    );

    const rows = items.map((item) => ({
      kind: item.kind,
      id: item.id,
      title: item.title,
      ...countFields(presentEntries(item, index, to)),
    }));
    const totals = rows.reduce<TranslationCounts>(
      (sum, row) => ({
        total: sum.total + row.total,
        done: sum.done + row.done,
        draft: sum.draft + row.draft,
        outdated: sum.outdated + row.outdated,
        missing: sum.missing + row.missing,
      }),
      { total: 0, done: 0, draft: 0, outdated: 0, missing: 0 },
    );
    return { from, to, totals, items: rows.filter((row) => row.total > 0) };
  }
}
