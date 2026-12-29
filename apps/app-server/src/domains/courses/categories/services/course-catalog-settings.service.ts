import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CategoryLevelLabels, CategoryText } from 'src/shared/constants';
import { CourseCatalogSettings, CourseCatalogSettingsDocument } from '../schemas/course-catalog-settings.schema';
import { cleanCategoryLine, resolveLevelLabels } from '../utils/category.util';
import { CATEGORY_LIMITS } from '@academyos/constants';
import { CourseCatalogPreset } from '@academyos/enums';

export interface CourseCatalogSettingsView {
  preset: CourseCatalogPreset;
  chosen: boolean;
  labels: CategoryLevelLabels;
}

export interface SaveCourseCatalogSettingsInput {
  preset?: CourseCatalogPreset | null;
  levelOne?: Partial<CategoryText> | null;
  levelTwo?: Partial<CategoryText> | null;
}

const cleanLabel = (value: Partial<CategoryText> | null | undefined) =>
  value ? { ar: cleanCategoryLine(value.ar, CATEGORY_LIMITS.label), en: cleanCategoryLine(value.en, CATEGORY_LIMITS.label) } : null;

@Injectable()
export class CourseCatalogSettingsService {
  constructor(@InjectModel(CourseCatalogSettings.name) private readonly model: Model<CourseCatalogSettingsDocument>) {}

  async find(platformId: string): Promise<CourseCatalogSettingsView> {
    const row = await this.model.findOne({ platform: new Types.ObjectId(platformId) }).lean();
    return this.view(row);
  }

  async save(platformId: string, input: SaveCourseCatalogSettingsInput): Promise<CourseCatalogSettingsView> {
    const set: Record<string, unknown> = {};
    if (input.preset) set.preset = input.preset;
    if (input.preset && input.levelOne === undefined) set.levelOne = null;
    if (input.preset && input.levelTwo === undefined) set.levelTwo = null;
    if (input.levelOne !== undefined) set.levelOne = cleanLabel(input.levelOne);
    if (input.levelTwo !== undefined) set.levelTwo = cleanLabel(input.levelTwo);

    const row = await this.model
      .findOneAndUpdate({ platform: new Types.ObjectId(platformId) }, { $set: set }, { upsert: true, new: true, setDefaultsOnInsert: true })
      .lean();
    return this.view(row);
  }

  private view(row: Partial<CourseCatalogSettings> | null): CourseCatalogSettingsView {
    const preset = row?.preset ?? CourseCatalogPreset.NONE;
    return { preset, chosen: Boolean(row), labels: resolveLevelLabels(preset, row) };
  }
}
