import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ATLAS_TOKENS_PER_CREDIT, TRANSLATION_AI_BATCH } from 'src/shared/constants';
import { AiProviderType, AiService } from 'src/infra/ai';
import {
  CheckEntitlementService,
  MeterQuotaService,
  ResolvePlatformBillingService,
} from 'src/domains/billing/entitlements/services';
import { PurgePlatformCacheService } from 'src/domains/themes/storefront-cache/services';
import { SaveTranslationService } from '../../translations/services';
import { DraftRequestItem, buildDraftPrompt, estimateTokens, parseDraftReply } from '../translation-draft.util';
import { GetTranslationItemService, TranslationItemView } from './get-translation-item.service';
import { TranslationLocaleService } from './translation-locale.service';
import {
  TranslationFieldState,
  TranslationKind,
  TranslationResourceType,
  TranslationSource,
} from '@academyos/enums';

const DRAFTABLE = new Set([TranslationFieldState.MISSING, TranslationFieldState.OUTDATED, TranslationFieldState.DRAFT]);

@Injectable()
export class DraftTranslationsService {
  private readonly logger = new Logger(DraftTranslationsService.name);

  constructor(
    private readonly translationLocaleService: TranslationLocaleService,
    private readonly getTranslationItemService: GetTranslationItemService,
    private readonly saveTranslationService: SaveTranslationService,
    private readonly purgePlatformCacheService: PurgePlatformCacheService,
    private readonly aiService: AiService,
    private readonly resolvePlatformBillingService: ResolvePlatformBillingService,
    private readonly checkEntitlementService: CheckEntitlementService,
    private readonly meterQuotaService: MeterQuotaService,
  ) {}

  async execute(
    platformId: string,
    platformName: string,
    locale: string,
    kind: TranslationKind,
    id: string,
  ): Promise<TranslationItemView> {
    const locales = await this.translationLocaleService.execute(platformId, locale);
    const item = await this.getTranslationItemService.source(platformId, kind, id);
    const current = await this.getTranslationItemService.present(platformId, locales, item);

    const pending = current.entries.flatMap((entry) =>
      entry.fields.filter((field) => DRAFTABLE.has(field.state)).map((field) => ({ entry, field })),
    );
    if (!pending.length) return current;

    const billing = await this.resolvePlatformBillingService.execute({ _id: platformId });
    this.checkEntitlementService.assertActive(billing);
    await this.meterQuotaService.assertAvailable(platformId, billing, 'atlas_credits');

    const provider = process.env.ATLAS_PROVIDER === 'chatgpt' ? AiProviderType.CHATGPT : AiProviderType.DEEPSEEK;
    let tokens = 0;
    let saved = 0;

    for (let start = 0; start < pending.length; start += TRANSLATION_AI_BATCH) {
      const batch = pending.slice(start, start + TRANSLATION_AI_BATCH);
      const request: DraftRequestItem[] = batch.map(({ field }, index) => ({ id: String(index), text: field.value }));
      const prompt = buildDraftPrompt(locales.from, locales.to, platformName, request);

      let reply: unknown;
      try {
        reply = await this.aiService.generateJson<unknown>({ prompt, provider });
      } catch (error) {
        this.logger.warn(`مسوّدة الترجمة فشلت · platform=${platformId}: ${(error as Error).message}`);
        if (!saved) throw new ServiceUnavailableException('تعذّرت الترجمة الآلية الآن. يُرجى المحاولة لاحقًا.');
        break;
      }
      tokens += estimateTokens(prompt, reply);

      const texts = parseDraftReply(reply, request);
      const byKey = new Map<string, { type: TranslationResourceType; fields: { path: string; value: string; source: string }[] }>();
      batch.forEach(({ entry, field }, index) => {
        const value = texts.get(String(index));
        if (!value) return;
        const group = byKey.get(entry.key) ?? { type: entry.type, fields: [] };
        group.fields.push({ path: field.path, value, source: field.value });
        byKey.set(entry.key, group);
      });
      for (const [key, group] of byKey) {
        saved += await this.saveTranslationService.execute({
          platform: platformId,
          locale: locales.to,
          type: group.type,
          key,
          fields: group.fields,
          origin: TranslationSource.AI,
          keepHuman: true,
        });
      }
    }

    await this.meterQuotaService
      .settle(platformId, billing, 'atlas_credits', Math.max(1, Math.ceil(tokens / ATLAS_TOKENS_PER_CREDIT)))
      .catch((error: Error) => this.logger.warn(`خصم كريدت الترجمة فشل · platform=${platformId}: ${error.message}`));
    if (saved) void this.purgePlatformCacheService.execute(platformId);

    return this.getTranslationItemService.present(platformId, locales, item);
  }
}
