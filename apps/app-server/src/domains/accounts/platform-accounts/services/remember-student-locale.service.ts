import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { isSupportedLocale } from 'src/shared/constants';
import { PlatformAccount, PlatformAccountDocument } from '../schemas/platform-account.schema';

@Injectable()
export class RememberStudentLocaleService {
  private readonly logger = new Logger(RememberStudentLocaleService.name);

  constructor(@InjectModel(PlatformAccount.name) private readonly model: Model<PlatformAccountDocument>) {}

  execute(platformId: string, platformAccountId: string, current: string | null | undefined, locale: string | null): void {
    if (!isSupportedLocale(locale) || current === locale) return;
    this.model
      .updateOne(
        { _id: new Types.ObjectId(platformAccountId), platform: new Types.ObjectId(platformId), locale: { $ne: locale } },
        { $set: { locale } },
      )
      .catch((error: Error) => this.logger.warn(`لغة الطالب ماتحفظتش: ${error.message}`));
  }
}
