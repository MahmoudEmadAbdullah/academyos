import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { MAX_PLATFORMS_PER_OWNER } from 'src/shared/constants';
import { FindUserByIdService } from 'src/domains/users/users/services';
import { FindCountryByIdService } from 'src/domains/metadata/countries/services';
import { FindCurrencyByIdService } from 'src/domains/metadata/currencies/services';
import { CreateOwnerPermissionService } from '../../platform-permissions/services';
import { InitPlatformLanguagesService } from '../../platform-languages/services';
import { ActivateDefaultThemeService } from 'src/domains/themes/platform-themes/services';
import { Platform, PlatformDocument } from '../schemas/platform.schema';
import { CreatePlatformDto } from '../dto/create-platform.dto';
import { CountPlatformsByOwnerService } from './count-platforms-by-owner.service';
import { CheckSubdomainAvailabilityService } from './check-subdomain-availability.service';
import { FindPlatformByIdService } from './find-platform-by-id.service';
import { PlatformEvents } from 'src/domains/events/events/emitters';
import { StartTrialService } from 'src/domains/billing/subscriptions/services';

@Injectable()
export class CreatePlatformService {
  constructor(
    @InjectModel(Platform.name) private readonly platformModel: Model<PlatformDocument>,
    private readonly findUserByIdService: FindUserByIdService,
    private readonly findCountryByIdService: FindCountryByIdService,
    private readonly findCurrencyByIdService: FindCurrencyByIdService,
    private readonly countPlatformsByOwnerService: CountPlatformsByOwnerService,
    private readonly checkSubdomainAvailabilityService: CheckSubdomainAvailabilityService,
    private readonly createOwnerPermissionService: CreateOwnerPermissionService,
    private readonly initPlatformLanguagesService: InitPlatformLanguagesService,
    private readonly activateDefaultThemeService: ActivateDefaultThemeService,
    private readonly findPlatformByIdService: FindPlatformByIdService,
    private readonly platformEvents: PlatformEvents,
    private readonly startTrialService: StartTrialService,
  ) {}

  async execute(ownerId: string, data: CreatePlatformDto): Promise<PlatformDocument> {
    const owner = await this.findUserByIdService.execute(ownerId);
    if (!owner) throw new NotFoundException('المستخدم غير موجود');

    const limit = owner.platformLimit ?? MAX_PLATFORMS_PER_OWNER;
    const count = await this.countPlatformsByOwnerService.execute(ownerId);
    if (count >= limit) {
      throw new BadRequestException(`بلغت الحدّ الأقصى (${limit}) من المنصّات`);
    }

    const subdomain = await this.checkSubdomainAvailabilityService.execute(data.subdomain);

    const countryId = data.country ?? (owner.country ? String(owner.country) : null);
    const country = countryId ? await this.findCountryByIdService.execute(countryId) : null;

    let currencyId: string | null = null;
    if (data.currency) {
      const currency = await this.findCurrencyByIdService.execute(data.currency);
      currencyId = String(currency._id);
    } else if (country?.currency) {
      currencyId = String((country.currency as any)._id ?? country.currency);
    }

    const platform = await this.platformModel.create({
      owner: new Types.ObjectId(ownerId),
      name: data.name.trim(),
      subdomain,
      description: data.description ?? null,
      settings: {
        country: country ? new Types.ObjectId(String(country._id)) : null,
        currency: currencyId ? new Types.ObjectId(currencyId) : null,
      },
    });

    await this.createOwnerPermissionService.execute(platform._id as Types.ObjectId, ownerId);
    await this.initPlatformLanguagesService.execute(String(platform._id), data.locale);
    await this.activateDefaultThemeService.execute(String(platform._id));
    await this.startTrialService.execute(platform._id as Types.ObjectId, ownerId);

    this.platformEvents.created({ _id: platform._id as Types.ObjectId }, ownerId);

    return this.findPlatformByIdService.execute(String(platform._id));
  }
}
