import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import {
  DraftTranslationsService,
  GetTranslationItemService,
  GetTranslationOverviewService,
  SaveTranslationsService,
} from 'src/domains/translations/translation-workbench/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import {
  ApiSaveTranslationsInput,
  ApiTranslationItemResponse,
  ApiTranslationOverviewResponse,
} from './translation.models';
import { PlatformAction, TranslationKind } from '@academyos/enums';

@Resolver()
@UseGuards(GqlAuthGuard, PlatformAccessGuard)
export class TranslationsResolver {
  constructor(
    private readonly getTranslationOverviewService: GetTranslationOverviewService,
    private readonly getTranslationItemService: GetTranslationItemService,
    private readonly saveTranslationsService: SaveTranslationsService,
    private readonly draftTranslationsService: DraftTranslationsService,
  ) {}

  @RequirePlatformAction(PlatformAction.PLATFORM_LANGUAGES_READ)
  @Query(() => ApiTranslationOverviewResponse, { name: 'translationOverview', description: 'كل عناصر المنصّة بنسبة ترجمتها' })
  async translationOverview(@Args('locale') locale: string, @CurrentPlatform() platform: PlatformDocument) {
    const overview = await this.getTranslationOverviewService.execute(String(platform._id), locale);
    return { success: true, message: 'تم جلب الترجمة', ...overview };
  }

  @RequirePlatformAction(PlatformAction.PLATFORM_LANGUAGES_READ)
  @Query(() => ApiTranslationItemResponse, { name: 'translationItem', description: 'عنصر واحد بحقوله: الأصل والترجمة والحالة' })
  async translationItem(
    @Args('locale') locale: string,
    @Args('kind', { type: () => TranslationKind }) kind: TranslationKind,
    @Args('id', { type: () => ID }) id: string,
    @CurrentPlatform() platform: PlatformDocument,
  ) {
    const item = await this.getTranslationItemService.execute(String(platform._id), locale, kind, id);
    return { success: true, message: 'تم جلب العنصر', item };
  }

  @RequirePlatformAction(PlatformAction.PLATFORM_LANGUAGES_WRITE)
  @Mutation(() => ApiTranslationItemResponse, { name: 'saveTranslations' })
  async saveTranslations(@Args('input') input: ApiSaveTranslationsInput, @CurrentPlatform() platform: PlatformDocument) {
    const item = await this.saveTranslationsService.execute(String(platform._id), input.locale, input.kind, input.id, input.values);
    return { success: true, message: 'تم حفظ الترجمة', item };
  }

  @RequirePlatformAction(PlatformAction.PLATFORM_LANGUAGES_WRITE)
  @Mutation(() => ApiTranslationItemResponse, {
    name: 'draftTranslations',
    description: 'مسوّدة آلية للناقص والقديم في عنصر — من رصيد أطلس، ومابتكتبش فوق ترجمة المدرّس',
  })
  async draftTranslations(
    @Args('locale') locale: string,
    @Args('kind', { type: () => TranslationKind }) kind: TranslationKind,
    @Args('id', { type: () => ID }) id: string,
    @CurrentPlatform() platform: PlatformDocument,
  ) {
    const item = await this.draftTranslationsService.execute(String(platform._id), platform.name, locale, kind, id);
    return { success: true, message: 'تمت الترجمة الآلية — يُرجى مراجعتها', item };
  }
}
