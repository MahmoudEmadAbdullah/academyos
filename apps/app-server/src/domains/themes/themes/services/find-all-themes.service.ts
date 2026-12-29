import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { Theme, ThemeDocument } from '../schemas/theme.schema';
import { ThemeStatus } from '@academyos/enums';

@Injectable()
export class FindAllThemesService {
  constructor(@InjectModel(Theme.name) private readonly themeModel: Model<ThemeDocument>) {}

  execute(status?: ThemeStatus): Promise<ThemeDocument[]> {
    const filter: FilterQuery<ThemeDocument> = { deleted: false };
    if (status) filter.status = status;

    return this.themeModel
      .find(filter)
      .populate([
        { path: 'preview', select: 'file path fileUrl' },
        { path: 'latestVersion', select: 'version semver layoutKey layoutVersion status publishedAt' },
      ])
      .sort({ isDefault: -1, createdAt: -1 })
      .exec();
  }
}
