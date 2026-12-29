import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ThemeVersion, ThemeVersionDocument } from '../schemas/theme-version.schema';
import { FindThemeByIdService } from './find-theme-by-id.service';

@Injectable()
export class FindThemeVersionsService {
  constructor(
    @InjectModel(ThemeVersion.name) private readonly versionModel: Model<ThemeVersionDocument>,
    private readonly findThemeByIdService: FindThemeByIdService,
  ) {}

  async execute(themeId: string): Promise<ThemeVersionDocument[]> {
    const theme = await this.findThemeByIdService.execute(themeId);

    return this.versionModel
      .find({ theme: theme._id as Types.ObjectId })
      .sort({ version: -1 })
      .exec();
  }
}
