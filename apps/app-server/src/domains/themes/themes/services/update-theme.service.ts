import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Theme, ThemeDocument } from '../schemas/theme.schema';
import { FindThemeByIdService } from './find-theme-by-id.service';
import { THEME_TAGS_MAX } from '@academyos/constants';

export interface UpdateThemeInput {
  theme: string;
  name?: string;
  description?: string | null;
  preview?: string | null;
  nameEn?: string | null;
  descriptionEn?: string | null;
  tags?: { ar: string; en: string }[];
  demoUrl?: string | null;
}

@Injectable()
export class UpdateThemeService {
  constructor(
    @InjectModel(Theme.name) private readonly themeModel: Model<ThemeDocument>,
    private readonly findThemeByIdService: FindThemeByIdService,
  ) {}

  async execute(input: UpdateThemeInput): Promise<ThemeDocument> {
    const theme = await this.findThemeByIdService.execute(input.theme);

    if (input.name !== undefined) theme.name = input.name.trim();
    if (input.description !== undefined) theme.description = input.description?.trim() || null;
    if (input.preview !== undefined) {
      theme.preview = input.preview ? new Types.ObjectId(input.preview) : null;
    }

    if (input.nameEn !== undefined) theme.nameEn = input.nameEn?.trim() || null;
    if (input.descriptionEn !== undefined) theme.descriptionEn = input.descriptionEn?.trim() || null;
    if (input.tags !== undefined) {
      theme.tags = input.tags
        .map((tag) => ({ ar: tag.ar.trim(), en: tag.en.trim() }))
        .filter((tag) => tag.ar && tag.en)
        .slice(0, THEME_TAGS_MAX);
    }
    if (input.demoUrl !== undefined) theme.demoUrl = input.demoUrl?.trim() || null;

    await theme.save();
    return theme;
  }
}
