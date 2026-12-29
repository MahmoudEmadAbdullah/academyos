import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CourseCategory, CourseCategoryDocument } from '../schemas/course-category.schema';
import { PresetStageRequest, categorySlugCandidate, presetCategories } from '../utils/category.util';
import { CourseCatalogSettingsService } from './course-catalog-settings.service';
import { CATEGORY_LIMITS } from '@academyos/constants';
import { CourseCatalogPreset } from '@academyos/enums';

@Injectable()
export class ApplyCategoryPresetService {
  constructor(
    @InjectModel(CourseCategory.name) private readonly model: Model<CourseCategoryDocument>,
    private readonly settings: CourseCatalogSettingsService,
  ) {}

  async execute(platformId: string, stages: readonly PresetStageRequest[], locale: string): Promise<{ created: number }> {
    const plan = presetCategories(stages, locale);
    if (!plan.length) throw new BadRequestException('يُرجى اختيار مرحلة واحدة على الأقل');

    const platform = new Types.ObjectId(platformId);
    const existing = await this.model.find({ platform, deleted: false }).select('slug parent position').lean();
    const taken = new Set(existing.map((row) => row.slug));
    const needed = plan.reduce(
      (sum, stage) =>
        sum + (existing.some((row) => row.slug === stage.slug && !row.parent) ? 0 : 1) + stage.children.filter((child) => !taken.has(child.slug)).length,
      0,
    );
    if (existing.length + needed > CATEGORY_LIMITS.perPlatform) {
      throw new BadRequestException({
        code: 'CATEGORY_LIMIT',
        message: `الحدّ الأقصى ${CATEGORY_LIMITS.perPlatform} تصنيفًا في المنصّة`,
      });
    }

    const free = (slug: string) => {
      let attempt = 1;
      while (taken.has(categorySlugCandidate(slug, attempt))) attempt++;
      const result = categorySlugCandidate(slug, attempt);
      taken.add(result);
      return result;
    };

    let created = 0;
    let rootPosition = existing.filter((row) => !row.parent).reduce((max, row) => Math.max(max, row.position ?? 0), -1);
    for (const stage of plan) {
      let parentId = existing.find((row) => row.slug === stage.slug && !row.parent)?._id as Types.ObjectId | undefined;
      if (!parentId) {
        const parent = await this.model.create({
          platform,
          parent: null,
          slug: free(stage.slug),
          name: stage.name,
          icon: stage.icon,
          position: ++rootPosition,
        });
        parentId = parent._id as Types.ObjectId;
        created++;
      }

      const siblings = existing.filter((row) => String(row.parent) === String(parentId));
      let position = siblings.reduce((max, row) => Math.max(max, row.position ?? 0), -1);
      const fresh = stage.children.filter((child) => !siblings.some((row) => row.slug === child.slug) && !taken.has(child.slug));
      if (siblings.length + fresh.length > CATEGORY_LIMITS.perParent) continue;
      if (fresh.length) {
        await this.model.insertMany(
          fresh.map((child) => ({
            platform,
            parent: parentId,
            slug: free(child.slug),
            name: child.name,
            shortName: child.shortName,
            position: ++position,
          })),
        );
        created += fresh.length;
      }
    }

    await this.settings.save(platformId, { preset: CourseCatalogPreset.SCHOOL });
    return { created };
  }
}
