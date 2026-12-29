import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { FindCountryByIdService } from 'src/domains/metadata/countries/services';
import { PhoneHelperService } from 'src/shared/helpers/services';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from '../schemas/platform-account.schema';

const FALLBACK_COUNTRY = 'EG';

@Injectable()
export class SetStudentPhoneService {
  constructor(
    @InjectModel(PlatformAccount.name)
    private readonly model: Model<PlatformAccountDocument>,
    private readonly phoneHelper: PhoneHelperService,
    private readonly findCountryByIdService: FindCountryByIdService,
  ) {}

  async execute(
    platform: PlatformDocument,
    id: string,
    rawPhone: string,
  ): Promise<PlatformAccountDocument> {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('الطالب غير موجود');

    const country = await this.countryCodeOf(platform);
    const { e164 } = this.phoneHelper.normalize(rawPhone, country);

    const platformAccount = await this.model.findOneAndUpdate(
      {
        _id: new Types.ObjectId(id),
        platform: platform._id,
        deleted: false,
      },
      { $set: { phone: e164 } },
      { new: true },
    );

    if (!platformAccount) throw new NotFoundException('الطالب غير موجود');
    return platformAccount;
  }

  private async countryCodeOf(platform: PlatformDocument): Promise<string> {
    const countryId = platform.settings?.country;
    if (!countryId) return FALLBACK_COUNTRY;

    try {
      const country = await this.findCountryByIdService.execute(String(countryId));
      return country.code;
    } catch {
      return FALLBACK_COUNTRY;
    }
  }
}
