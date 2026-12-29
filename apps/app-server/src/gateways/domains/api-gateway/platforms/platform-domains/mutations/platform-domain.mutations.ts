import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Resolver } from '@nestjs/graphql';
import {
  AddPlatformDomainService,
  VerifyPlatformDomainService,
  SetPrimaryPlatformDomainService,
  TogglePlatformDomainService,
  RemovePlatformDomainService,
} from 'src/domains/platforms/platform-domains/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { ConsumeLimit, CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { ApiTogglePlatformDomainInput } from '../inputs/platform-domain.inputs';
import { ApiPlatformDomainResponse } from '../models/platform-domain.model';
import { toApiDomain } from '../queries/to-api-domain';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class AddPlatformDomainMutation {
  constructor(private readonly service: AddPlatformDomainService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_DOMAINS_WRITE)
  @ConsumeLimit('custom_domains')
  @Mutation(() => ApiPlatformDomainResponse, { name: 'addPlatformDomain', description: 'بيرجّع كود التحقق — ضيفه كـ TXT ثم نادِ verifyPlatformDomain' })
  async addPlatformDomain(@Args('domain') domain: string, @CurrentPlatform() platform: PlatformDocument) {
    const row = await this.service.execute(String(platform._id), domain);
    return { success: true, message: 'أضف سجل TXT ثم تحقق', domain: toApiDomain(row) };
  }
}

@Resolver()
export class VerifyPlatformDomainMutation {
  constructor(private readonly service: VerifyPlatformDomainService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_DOMAINS_WRITE)
  @Mutation(() => ApiPlatformDomainResponse, { name: 'verifyPlatformDomain' })
  async verifyPlatformDomain(@Args('id', { type: () => ID }) id: string, @CurrentPlatform() platform: PlatformDocument) {
    const row = await this.service.execute(id, String(platform._id));
    return { success: true, message: 'تم التحقق من الدومين وتفعيله', domain: toApiDomain(row) };
  }
}

@Resolver()
export class SetPrimaryPlatformDomainMutation {
  constructor(private readonly service: SetPrimaryPlatformDomainService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_DOMAINS_WRITE)
  @Mutation(() => ApiPlatformDomainResponse, { name: 'setPrimaryPlatformDomain' })
  async setPrimaryPlatformDomain(@Args('id', { type: () => ID }) id: string, @CurrentPlatform() platform: PlatformDocument) {
    const row = await this.service.execute(id, String(platform._id));
    return { success: true, message: 'تم تعيين الدومين الأساسي', domain: toApiDomain(row) };
  }
}

@Resolver()
export class TogglePlatformDomainMutation {
  constructor(private readonly service: TogglePlatformDomainService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_DOMAINS_WRITE)
  @Mutation(() => ApiPlatformDomainResponse, { name: 'togglePlatformDomain' })
  async togglePlatformDomain(@Args('input') input: ApiTogglePlatformDomainInput, @CurrentPlatform() platform: PlatformDocument) {
    const row = await this.service.execute(input.domain, String(platform._id), input.enabled);
    return { success: true, message: input.enabled ? 'تم تفعيل الدومين' : 'تم تعطيل الدومين', domain: toApiDomain(row) };
  }
}

@Resolver()
export class RemovePlatformDomainMutation {
  constructor(private readonly service: RemovePlatformDomainService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_DOMAINS_WRITE)
  @Mutation(() => ApiPlatformDomainResponse, { name: 'removePlatformDomain' })
  async removePlatformDomain(@Args('id', { type: () => ID }) id: string, @CurrentPlatform() platform: PlatformDocument) {
    const row = await this.service.execute(id, String(platform._id));
    return { success: true, message: 'تم حذف الدومين', domain: toApiDomain(row) };
  }
}
