import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Theme, ThemeDocument } from '../schemas/theme.schema';
import { ThemeStatus } from '@academyos/enums';

@Injectable()
export class FindPublishedThemesService {
  constructor(@InjectModel(Theme.name) private readonly themeModel: Model<ThemeDocument>) {}

  execute(): Promise<ThemeDocument[]> {
    return this.themeModel
      .find({ status: ThemeStatus.PUBLISHED, deleted: false, hidden: { $ne: true }, latestVersion: { $ne: null } })
      .populate([
        { path: 'preview', select: 'file path fileUrl' },
        { path: 'latestVersion', select: 'version semver layoutKey layoutVersion designTokens' },
      ])
      .sort({ isDefault: -1, createdAt: 1 })
      .exec();
  }
}
