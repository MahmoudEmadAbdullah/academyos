import { Args, Field, ObjectType, Query, Resolver } from '@nestjs/graphql';
import { ManageFaqService } from 'src/domains/site/faq/services';
import { FindLegalPageService } from 'src/domains/site/legal-pages/services';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { LEGAL_PAGE_KEYS, LegalPageKey } from '@academyos/constants';

@ObjectType('ApiSiteText')
export class ApiSiteText {
  @Field(() => String) ar: string;
  @Field(() => String) en: string;
}

@ObjectType('ApiSiteFaqItem')
export class ApiSiteFaqItem {
  @Field(() => String) key: string;
  @Field(() => ApiSiteText) question: ApiSiteText;
  @Field(() => ApiSiteText) answer: ApiSiteText;
}

@ObjectType('ApiSiteFaqCategory')
export class ApiSiteFaqCategory {
  @Field(() => String) key: string;
  @Field(() => ApiSiteText) title: ApiSiteText;
  @Field(() => [String], { description: 'صفحات الموقع اللي التبويب بيتعرض فيها: home · pricing' }) pages: string[];
  @Field(() => [ApiSiteFaqItem]) items: ApiSiteFaqItem[];
}

@ObjectType('ApiSiteFaqResponse')
export class ApiSiteFaqResponse extends BaseResponse {
  @Field(() => [ApiSiteFaqCategory]) categories: ApiSiteFaqCategory[];
}

@ObjectType('ApiLegalSection')
export class ApiLegalSection {
  @Field(() => ApiSiteText) title: ApiSiteText;
  @Field(() => ApiSiteText, { description: 'نصّ: فقرات بسطر فاضي، و«- » في أول السطر بند' }) body: ApiSiteText;
}

@ObjectType('ApiLegalPage')
export class ApiLegalPage {
  @Field(() => String) key: string;
  @Field(() => ApiSiteText) title: ApiSiteText;
  @Field(() => ApiSiteText) headline: ApiSiteText;
  @Field(() => ApiSiteText) lead: ApiSiteText;
  @Field(() => [ApiLegalSection]) sections: ApiLegalSection[];
  @Field(() => Date, { description: 'آخر تغيير في النصّ نفسه' }) updatedAt: Date;
}

@ObjectType('ApiLegalPageResponse')
export class ApiLegalPageResponse extends BaseResponse {
  @Field(() => ApiLegalPage) page: ApiLegalPage;
}

@Resolver()
export class SiteResolver {
  constructor(
    private readonly manageFaqService: ManageFaqService,
    private readonly findLegalPageService: FindLegalPageService,
  ) {}

  @Query(() => ApiSiteFaqResponse, { name: 'siteFaq', description: 'الأسئلة الشائعة مجمّعة بتبويباتها — الفعّال بس' })
  async siteFaq(): Promise<ApiSiteFaqResponse> {
    return { success: true, message: 'تم جلب الأسئلة', categories: await this.manageFaqService.findPublic() };
  }

  @Query(() => ApiLegalPageResponse, { name: 'legalPage', description: `صفحة قانونية: ${LEGAL_PAGE_KEYS.join(' · ')}` })
  async legalPage(@Args('key', { type: () => String }) key: string): Promise<ApiLegalPageResponse> {
    const page = await this.findLegalPageService.execute((LEGAL_PAGE_KEYS as readonly string[]).includes(key) ? (key as LegalPageKey) : ('' as LegalPageKey));
    return {
      success: true,
      message: 'تم جلب الصفحة',
      page: { key: page.key, title: page.title, headline: page.headline, lead: page.lead, sections: page.sections, updatedAt: page.contentUpdatedAt },
    };
  }
}
