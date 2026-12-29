import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PlatformDomain, PlatformDomainSchema } from './schemas/platform-domain.schema';
import {
  FindPlatformDomainsService,
  FindPlatformDomainByIdService,
  FindVerifiedDomainService,
  AddPlatformDomainService,
  VerifyPlatformDomainService,
  SetPrimaryPlatformDomainService,
  TogglePlatformDomainService,
  RemovePlatformDomainService,
  RemovePlatformDomainsService,
  CountPlatformDomainsService,
} from './services';

const services = [
  CountPlatformDomainsService,
  FindPlatformDomainsService,
  FindPlatformDomainByIdService,
  FindVerifiedDomainService,
  AddPlatformDomainService,
  VerifyPlatformDomainService,
  SetPrimaryPlatformDomainService,
  TogglePlatformDomainService,
  RemovePlatformDomainService,
  RemovePlatformDomainsService,
];

@Module({
  imports: [MongooseModule.forFeature([{ name: PlatformDomain.name, schema: PlatformDomainSchema }])],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class PlatformDomainsModule {}
