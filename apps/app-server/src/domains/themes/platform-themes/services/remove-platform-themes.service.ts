import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { RemovePlatformThemePagesService } from '../../theme-pages/services';
import { PlatformTheme, PlatformThemeDocument } from '../schemas/platform-theme.schema';

@Injectable()
export class RemovePlatformThemesService {
  constructor(
    @InjectModel(PlatformTheme.name) private readonly model: Model<PlatformThemeDocument>,
    private readonly removePlatformThemePagesService: RemovePlatformThemePagesService,
  ) {}

  async execute(platformId: string | Types.ObjectId): Promise<number> {
    const platform = new Types.ObjectId(String(platformId));

    const rows = await this.model.find({ platform, deleted: false }).select('_id').lean();
    await Promise.all(rows.map((row) => this.removePlatformThemePagesService.execute(row._id)));

    const result = await this.model.updateMany(
      { platform, deleted: false },
      { $set: { deleted: true, isActive: false } },
    );
    return result.modifiedCount;
  }
}
