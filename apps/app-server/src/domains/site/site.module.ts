import { Module, OnModuleInit } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FaqCategory, FaqCategorySchema, FaqItem, FaqItemSchema } from './faq/schemas/faq.schema';
import { EnsureDefaultFaqService, ManageFaqService } from './faq/services';
import { LegalPage, LegalPageSchema } from './legal-pages/schemas/legal-page.schema';
import { EnsureDefaultLegalPagesService, FindLegalPageService } from './legal-pages/services';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: FaqCategory.name, schema: FaqCategorySchema },
      { name: FaqItem.name, schema: FaqItemSchema },
      { name: LegalPage.name, schema: LegalPageSchema },
    ]),
  ],
  providers: [EnsureDefaultFaqService, ManageFaqService, EnsureDefaultLegalPagesService, FindLegalPageService],
  exports: [ManageFaqService, FindLegalPageService, MongooseModule],
})
export class SiteDomainModule implements OnModuleInit {
  constructor(
    private readonly ensureDefaultFaqService: EnsureDefaultFaqService,
    private readonly ensureDefaultLegalPagesService: EnsureDefaultLegalPagesService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.ensureDefaultFaqService.execute();
    await this.ensureDefaultLegalPagesService.execute();
  }
}
