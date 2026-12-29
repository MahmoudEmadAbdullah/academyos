import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { resolveIdQuery } from 'src/shared/utils/scid.util';
import { Theme, ThemeDocument } from '../schemas/theme.schema';

@Injectable()
export class FindThemeByIdService {
  constructor(@InjectModel(Theme.name) private readonly themeModel: Model<ThemeDocument>) {}

  async execute(themeId: string): Promise<ThemeDocument> {
    const query = resolveIdQuery(themeId);
    if (!query) throw new NotFoundException('القالب غير موجود');

    const theme = await this.themeModel.findOne({ ...query, deleted: false });
    if (!theme) throw new NotFoundException('القالب غير موجود');
    return theme;
  }
}
