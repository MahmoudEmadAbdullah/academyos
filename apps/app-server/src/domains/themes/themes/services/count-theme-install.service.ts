import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Theme, ThemeDocument } from '../schemas/theme.schema';

@Injectable()
export class CountThemeInstallService {
  private readonly logger = new Logger(CountThemeInstallService.name);

  constructor(@InjectModel(Theme.name) private readonly model: Model<ThemeDocument>) {}

  async execute(themeId: string | Types.ObjectId): Promise<void> {
    try {
      await this.model.updateOne({ _id: themeId }, { $inc: { installsCount: 1 } });
    } catch (error) {
      this.logger.warn(`install count failed · theme=${String(themeId)}: ${(error as Error).message}`);
    }
  }
}
