import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersModule } from 'src/domains/users/users/users.module';
import { CountriesModule } from 'src/domains/metadata/countries/countries.module';
import { CurrenciesModule } from 'src/domains/metadata/currencies/currencies.module';
import { MediaModule } from 'src/domains/media/media/media.module';
import { PlatformPermissionsModule } from '../platform-permissions/platform-permissions.module';
import { PlatformLanguagesModule } from '../platform-languages/platform-languages.module';
import { PlatformDomainsModule } from '../platform-domains/platform-domains.module';
import { PlatformThemesModule } from 'src/domains/themes/platform-themes/platform-themes.module';
import { Platform, PlatformSchema } from './schemas/platform.schema';
import {
  FindPlatformByIdService,
  FindPlatformBySubdomainService,
  FindPlatformNamesService,
  CountPlatformsByOwnerService,
  CheckSubdomainAvailabilityService,
  CreatePlatformService,
  FindPlatformsByUserService,
  UpdatePlatformService,
  SetCenterFeatureService,
  UpdatePlatformSubdomainService,
  UpdatePlatformLogoService,
  DeletePlatformService,
} from './services';

const services = [
  FindPlatformByIdService,
  FindPlatformBySubdomainService,
  FindPlatformNamesService,
  CountPlatformsByOwnerService,
  CheckSubdomainAvailabilityService,
  CreatePlatformService,
  FindPlatformsByUserService,
  UpdatePlatformService,
  SetCenterFeatureService,
  UpdatePlatformSubdomainService,
  UpdatePlatformLogoService,
  DeletePlatformService,
];

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Platform.name, schema: PlatformSchema }]),
    UsersModule,
    CountriesModule,
    CurrenciesModule,
    MediaModule,
    PlatformPermissionsModule,
    PlatformLanguagesModule,
    PlatformDomainsModule,
    PlatformThemesModule,
  ],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class PlatformsModule {}
