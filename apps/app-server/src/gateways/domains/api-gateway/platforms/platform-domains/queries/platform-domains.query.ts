import { UseGuards } from '@nestjs/common';
import { Query, Resolver } from '@nestjs/graphql';
import { FindPlatformDomainsService } from 'src/domains/platforms/platform-domains/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { ApiPlatformDomainsResponse } from '../models/platform-domain.model';
import { toApiDomain } from './to-api-domain';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class PlatformDomainsQuery {
  constructor(private readonly findPlatformDomainsService: FindPlatformDomainsService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_DOMAINS_READ)
  @Query(() => ApiPlatformDomainsResponse, { name: 'platformDomains' })
  async platformDomains(@CurrentPlatform() platform: PlatformDocument) {
    const rows = await this.findPlatformDomainsService.execute(String(platform._id));
    return { success: true, message: 'تم جلب الدومينات', data: rows.map(toApiDomain) };
  }
}
