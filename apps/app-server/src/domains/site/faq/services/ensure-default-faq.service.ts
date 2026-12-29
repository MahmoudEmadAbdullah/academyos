import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DEFAULT_FAQ_CATEGORIES, DEFAULT_FAQ_ITEMS } from 'src/shared/constants';
import { FaqCategory, FaqCategoryDocument, FaqItem, FaqItemDocument } from '../schemas/faq.schema';

@Injectable()
export class EnsureDefaultFaqService {
  private readonly logger = new Logger(EnsureDefaultFaqService.name);

  constructor(
    @InjectModel(FaqCategory.name) private readonly categoryModel: Model<FaqCategoryDocument>,
    @InjectModel(FaqItem.name) private readonly itemModel: Model<FaqItemDocument>,
  ) {}

  async execute(): Promise<void> {
    const [categories, items] = await Promise.all([this.categoryModel.distinct('key'), this.itemModel.distinct('key')]);
    const knownCategories = new Set(categories.map(String));
    const knownItems = new Set(items.map(String));

    const newCategories = DEFAULT_FAQ_CATEGORIES.map((seed, order) => ({ ...seed, order })).filter(
      (seed) => !knownCategories.has(seed.key),
    );
    const newItems = DEFAULT_FAQ_ITEMS.map((seed, order) => ({ ...seed, order })).filter((seed) => !knownItems.has(seed.key));

    if (newCategories.length) await this.categoryModel.insertMany(newCategories);
    if (newItems.length) await this.itemModel.insertMany(newItems);
    if (newCategories.length || newItems.length) {
      this.logger.log(`✅ site faq seeded · ${newCategories.length} categories · ${newItems.length} items`);
    }
  }
}
