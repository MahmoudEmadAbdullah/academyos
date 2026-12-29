import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { FaqCategory, FaqCategoryDocument, FaqItem, FaqItemDocument } from '../schemas/faq.schema';
import { FAQ_PAGES, FaqPage } from '@academyos/constants';

type Localized = { ar: string; en: string };

export interface FaqGroup {
  key: string;
  title: Localized;
  pages: FaqPage[];
  items: { key: string; question: Localized; answer: Localized }[];
}

export interface SaveFaqItemInput {
  key: string;
  category: string;
  question: Localized;
  answer: Localized;
  order?: number | null;
  active?: boolean | null;
  create?: boolean | null;
}

export interface SaveFaqCategoryInput {
  key: string;
  title: Localized;
  pages?: string[] | null;
  order?: number | null;
  active?: boolean | null;
  create?: boolean | null;
}

export const faqPages = (pages: string[] | null | undefined): FaqPage[] => {
  const known = FAQ_PAGES.filter((page) => (pages ?? []).includes(page));
  return known.length ? known : [...FAQ_PAGES];
};

const KEY = /^[a-z0-9-]{2,60}$/;

const localized = (value: Localized, label: string): Localized => {
  const ar = value.ar?.trim();
  const en = value.en?.trim();
  if (!ar || !en) throw new BadRequestException(`${label} مطلوب بالعربية والإنجليزية`);
  return { ar, en };
};

@Injectable()
export class ManageFaqService {
  constructor(
    @InjectModel(FaqCategory.name) private readonly categoryModel: Model<FaqCategoryDocument>,
    @InjectModel(FaqItem.name) private readonly itemModel: Model<FaqItemDocument>,
  ) {}

  async findPublic(): Promise<FaqGroup[]> {
    const [categories, items] = await Promise.all([
      this.categoryModel.find({ deleted: false, active: true }).sort({ order: 1, createdAt: 1 }).lean(),
      this.itemModel.find({ deleted: false, active: true }).sort({ order: 1, createdAt: 1 }).lean(),
    ]);

    return categories
      .map((category) => ({
        key: category.key,
        title: category.title,
        pages: faqPages(category.pages),
        items: items
          .filter((item) => item.category === category.key)
          .map((item) => ({ key: item.key, question: item.question, answer: item.answer })),
      }))
      .filter((group) => group.items.length);
  }

  findAllCategories(): Promise<FaqCategoryDocument[]> {
    return this.categoryModel.find({ deleted: false }).sort({ order: 1, createdAt: 1 }).exec();
  }

  findAllItems(): Promise<FaqItemDocument[]> {
    return this.itemModel.find({ deleted: false }).sort({ category: 1, order: 1, createdAt: 1 }).exec();
  }

  async saveCategory(input: SaveFaqCategoryInput): Promise<FaqCategoryDocument> {
    const key = input.key.trim().toLowerCase();
    if (!KEY.test(key)) throw new BadRequestException('المفتاح حروف لاتينية صغيرة وأرقام وشرطات فقط');
    if (input.create && (await this.categoryModel.exists({ key, deleted: false }))) throw new ConflictException('يوجد قسم بهذا المفتاح');
    if (input.pages && input.pages.some((page) => !(FAQ_PAGES as readonly string[]).includes(page))) {
      throw new BadRequestException('صفحة غير معروفة');
    }
    if (input.pages && input.pages.length === 0) throw new BadRequestException('يُرجى اختيار صفحة واحدة على الأقل');

    return this.categoryModel.findOneAndUpdate(
      { key, deleted: false },
      {
        $set: {
          title: localized(input.title, 'عنوان التبويب'),
          ...(input.pages ? { pages: faqPages(input.pages) } : {}),
          ...(typeof input.order === 'number' ? { order: input.order } : {}),
          ...(typeof input.active === 'boolean' ? { active: input.active } : {}),
        },
        $setOnInsert: { key },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
  }

  async saveItem(input: SaveFaqItemInput): Promise<FaqItemDocument> {
    const key = input.key.trim().toLowerCase();
    if (!KEY.test(key)) throw new BadRequestException('المفتاح حروف لاتينية صغيرة وأرقام وشرطات فقط');

    const category = input.category.trim().toLowerCase();
    if (!(await this.categoryModel.exists({ key: category, deleted: false }))) {
      throw new BadRequestException('التبويب غير موجود');
    }
    if (input.create && (await this.itemModel.exists({ key, deleted: false }))) throw new ConflictException('يوجد سؤال بهذا المفتاح');

    return this.itemModel.findOneAndUpdate(
      { key, deleted: false },
      {
        $set: {
          category,
          question: localized(input.question, 'السؤال'),
          answer: localized(input.answer, 'الإجابة'),
          ...(typeof input.order === 'number' ? { order: input.order } : {}),
          ...(typeof input.active === 'boolean' ? { active: input.active } : {}),
        },
        $setOnInsert: { key },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
  }

  async removeCategory(key: string): Promise<void> {
    const category = key.trim().toLowerCase();
    const items = await this.itemModel.countDocuments({ category, deleted: false });
    if (items) throw new BadRequestException(`القسم يحتوي على ${items} سؤالًا — انقلها أو احذفها أولًا`);
    const result = await this.categoryModel.updateOne({ key: category, deleted: false }, { $set: { deleted: true } });
    if (!result.matchedCount) throw new NotFoundException('القسم غير موجود');
  }

  async removeItem(key: string): Promise<void> {
    const result = await this.itemModel.updateOne({ key: key.trim().toLowerCase(), deleted: false }, { $set: { deleted: true } });
    if (!result.matchedCount) throw new NotFoundException('السؤال غير موجود');
  }
}
