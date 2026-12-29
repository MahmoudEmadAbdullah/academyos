import { Args, Query, Resolver } from '@nestjs/graphql';
import { RenderPageService } from 'src/domains/themes/render/services';
import { ApiRenderPageResponse } from '../models/rendered-page.model';

@Resolver()
export class RenderPageQuery {
  constructor(private readonly renderPageService: RenderPageService) {}

  @Query(() => ApiRenderPageResponse, {
    name: 'renderPage',
    description: 'عام — الـ storefront بيناديه لكل صفحة: host + path → المنصة والقالب والصفحة',
  })
  async renderPage(
    @Args('host') host: string,
    @Args('path') path: string,
    @Args('preview', { nullable: true, description: 'توكن معاينة المسوّدة' }) preview?: string,
    @Args('locale', {
      type: () => String,
      nullable: true,
      description: 'اللغة المطلوبة (بادئة الرابط أو اختيار الزائر) — لو مش منشورة بترجع الأصلية',
    })
    locale?: string | null,
  ): Promise<ApiRenderPageResponse> {
    const result = await this.renderPageService.execute(host, path, preview, locale);
    return { success: true, message: 'تم جلب الصفحة', ...result };
  }

  @Query(() => ApiRenderPageResponse, {
    name: 'renderTemplate',
    description: 'عام — صفحة قالب بمفتاحها (blog · article): الهيدر والفوتر والأقسام حوالين القسم المقفول. البيانات من storeBlogPosts · storeBlogPost',
  })
  async renderTemplate(
    @Args('host') host: string,
    @Args('key') key: string,
    @Args('preview', { nullable: true, description: 'توكن معاينة المسوّدة' }) preview?: string,
    @Args('locale', { type: () => String, nullable: true, description: 'اللغة المطلوبة — لو مش منشورة بترجع الأصلية' })
    locale?: string | null,
  ): Promise<ApiRenderPageResponse> {
    const result = await this.renderPageService.executeTemplate(host, key, preview, locale);
    return { success: true, message: 'تم جلب الصفحة', ...result };
  }
}
