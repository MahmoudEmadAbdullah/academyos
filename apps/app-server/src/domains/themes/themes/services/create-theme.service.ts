import { ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Theme, ThemeDocument } from '../schemas/theme.schema';
import { ThemeStatus } from '@academyos/enums';

export interface CreateThemeInput {
  key: string;
  name: string;
  description?: string | null;
  preview?: string | null;
}

@Injectable()
export class CreateThemeService {
  constructor(@InjectModel(Theme.name) private readonly themeModel: Model<ThemeDocument>) {}

  async execute(input: CreateThemeInput): Promise<ThemeDocument> {
    const key = input.key.trim().toLowerCase();

    if (await this.themeModel.exists({ key, deleted: false })) {
      throw new ConflictException('فيه قالب بنفس المعرّف');
    }

    return this.themeModel.create({
      key,
      name: input.name.trim(),
      description: input.description?.trim() || null,
      preview: input.preview ? new Types.ObjectId(input.preview) : null,
      status: ThemeStatus.DRAFT,
    });
  }
}
