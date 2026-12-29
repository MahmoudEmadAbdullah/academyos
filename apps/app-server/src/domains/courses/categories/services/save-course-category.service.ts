import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CourseCategory, CourseCategoryDocument } from '../schemas/course-category.schema';
import {
  categoryPlacementError,
  categorySlugCandidate,
  cleanCategoryLine,
  normalizeCategoryCover,
  normalizeCategoryIcon,
  normalizeCategorySlug,
} from '../utils/category.util';
import { CATEGORY_LIMITS } from '@academyos/constants';

export interface SaveCourseCategoryInput {
  id?: string | null;
  parent?: string | null;
  name: string;
  shortName?: string | null;
  slug?: string | null;
  description?: string | null;
  icon?: string | null;
  cover?: string | null;
  hidden?: boolean | null;
}

const SLUG_ATTEMPTS = 20;

const PLACEMENT_MESSAGES = {
  PARENT_NOT_FOUND: 'التصنيف الرئيسي المختار غير موجود',
  PARENT_IS_CHILD: 'لا يمكن وضع تصنيف تحت تصنيف فرعي — المستويات اثنان فقط',
  PARENT_IS_SELF: 'لا يمكن وضع التصنيف تحت نفسه',
  HAS_CHILDREN: 'هذا التصنيف يحتوي على تصنيفات فرعية، فلا يمكن نقله تحت تصنيف آخر',
} as const;

@Injectable()
export class SaveCourseCategoryService {
  constructor(@InjectModel(CourseCategory.name) private readonly model: Model<CourseCategoryDocument>) {}

  async execute(platformId: string, input: SaveCourseCategoryInput): Promise<CourseCategoryDocument> {
    const platform = new Types.ObjectId(platformId);
    const name = cleanCategoryLine(input.name, CATEGORY_LIMITS.name);
    if (!name) throw new BadRequestException('يُرجى كتابة اسم التصنيف');

    const existing = input.id ? await this.findOwned(platform, input.id) : null;
    if (!existing && (await this.model.countDocuments({ platform, deleted: false })) >= CATEGORY_LIMITS.perPlatform) {
      throw new BadRequestException({
        code: 'CATEGORY_LIMIT',
        message: `الحدّ الأقصى ${CATEGORY_LIMITS.perPlatform} تصنيفًا في المنصّة`,
      });
    }

    const parentId = input.parent === undefined && existing ? (existing.parent ? String(existing.parent) : null) : (input.parent ?? null);
    const currentParent = existing?.parent ? String(existing.parent) : null;
    const moving = !existing || parentId !== currentParent;
    if (moving) await this.assertPlacement(platform, existing, parentId);

    const manualSlug = input.slug?.trim() ? normalizeCategorySlug(input.slug) : null;
    if (input.slug?.trim() && !manualSlug) {
      throw new BadRequestException('الرابط غير صالح. يُرجى استخدام حروف إنجليزية وأرقام وشُرَط فقط.');
    }

    const values = {
      name,
      shortName: cleanCategoryLine(input.shortName, CATEGORY_LIMITS.shortName) || null,
      description: cleanCategoryLine(input.description, CATEGORY_LIMITS.description) || null,
      ...(input.icon !== undefined ? { icon: normalizeCategoryIcon(input.icon) } : {}),
      ...(input.cover !== undefined ? { cover: normalizeCategoryCover(input.cover) } : {}),
      ...(typeof input.hidden === 'boolean' ? { hidden: input.hidden } : {}),
    };

    const parent = parentId ? new Types.ObjectId(parentId) : null;

    if (existing) {
      if (manualSlug && manualSlug !== existing.slug) {
        if (await this.slugTaken(platform, manualSlug, existing._id as Types.ObjectId)) this.slugConflict();
        const previous = [existing.slug, ...(existing.previousSlugs ?? []).filter((slug) => slug !== manualSlug)];
        existing.set({ slug: manualSlug, previousSlugs: previous.slice(0, CATEGORY_LIMITS.previousSlugs) });
      }
      if (moving) existing.set({ parent, position: await this.nextPosition(platform, parent) });
      existing.set(values);
      return this.save(() => existing.save());
    }

    if (manualSlug && (await this.slugTaken(platform, manualSlug))) this.slugConflict();
    const slug = manualSlug ?? (await this.freeSlug(platform, normalizeCategorySlug(name)));
    const position = await this.nextPosition(platform, parent);
    return this.save(() => this.model.create({ platform, parent, slug, position, hidden: false, ...values }));
  }

  private async assertPlacement(platform: Types.ObjectId, existing: CourseCategoryDocument | null, parentId: string | null) {
    if (parentId && !Types.ObjectId.isValid(parentId)) throw new BadRequestException(PLACEMENT_MESSAGES.PARENT_NOT_FOUND);
    const [parent, hasChildren, siblings] = await Promise.all([
      parentId ? this.model.findOne({ _id: parentId, platform, deleted: false }).select('parent').lean() : null,
      existing ? this.model.exists({ platform, parent: existing._id, deleted: false }) : null,
      parentId ? this.model.countDocuments({ platform, parent: new Types.ObjectId(parentId), deleted: false }) : 0,
    ]);
    const error = categoryPlacementError({
      id: existing ? String(existing._id) : null,
      parentId,
      parent: parent ?? null,
      hasChildren: Boolean(hasChildren),
    });
    if (error) throw new BadRequestException({ code: 'CATEGORY_DEPTH', message: PLACEMENT_MESSAGES[error] });
    if (parentId && siblings >= CATEGORY_LIMITS.perParent) {
      throw new BadRequestException({
        code: 'CATEGORY_LIMIT',
        message: `الحدّ الأقصى ${CATEGORY_LIMITS.perParent} تصنيفًا فرعيًّا تحت التصنيف الواحد`,
      });
    }
  }

  private async nextPosition(platform: Types.ObjectId, parent: Types.ObjectId | null): Promise<number> {
    const last = await this.model
      .findOne({ platform, parent, deleted: false })
      .sort({ position: -1 })
      .select('position')
      .lean();
    return (last?.position ?? -1) + 1;
  }

  private async findOwned(platform: Types.ObjectId, id: string): Promise<CourseCategoryDocument> {
    const found = Types.ObjectId.isValid(id) ? await this.model.findOne({ _id: id, platform, deleted: false }) : null;
    if (!found) throw new NotFoundException('التصنيف غير موجود');
    return found;
  }

  private async slugTaken(platform: Types.ObjectId, slug: string, except?: Types.ObjectId): Promise<boolean> {
    return Boolean(await this.model.exists({ platform, slug, deleted: false, ...(except ? { _id: { $ne: except } } : {}) }));
  }

  private async freeSlug(platform: Types.ObjectId, base: string | null): Promise<string> {
    if (base) {
      for (let attempt = 1; attempt <= SLUG_ATTEMPTS; attempt++) {
        const candidate = categorySlugCandidate(base, attempt);
        if (!(await this.slugTaken(platform, candidate))) return candidate;
      }
    }
    return `cat-${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
  }

  private slugConflict(): never {
    throw new ConflictException({ code: 'CATEGORY_SLUG_TAKEN', message: 'يوجد تصنيف آخر بالرابط نفسه' });
  }

  private async save(run: () => Promise<CourseCategoryDocument>): Promise<CourseCategoryDocument> {
    try {
      return await run();
    } catch (error) {
      if ((error as { code?: number }).code === 11000) this.slugConflict();
      throw error;
    }
  }
}
