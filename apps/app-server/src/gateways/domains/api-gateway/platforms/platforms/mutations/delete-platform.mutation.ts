import { ForbiddenException, UseGuards } from '@nestjs/common';
import { Mutation, Resolver } from '@nestjs/graphql';
import { DeletePlatformService } from 'src/domains/platforms/platforms/services';
import { ResolvedPlatformAccess } from 'src/domains/platforms/platform-permissions/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { BillingExempt, CurrentPlatform, CurrentPlatformAccess } from 'src/gateways/shared/decorators';
import { ApiPlatformResponse } from '../models/platform.model';

@Resolver()
export class DeletePlatformMutation {
  constructor(private readonly deletePlatformService: DeletePlatformService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @BillingExempt()
  @Mutation(() => ApiPlatformResponse, { name: 'deletePlatform', description: 'المنصة الحالية (x-platform) — المالك فقط' })
  async deletePlatform(@CurrentPlatform() current: PlatformDocument, @CurrentPlatformAccess() access: ResolvedPlatformAccess) {
    if (!access.isOwner) throw new ForbiddenException('حذف المنصة للمالك فقط');
    const platform = await this.deletePlatformService.execute(String(current._id));
    return { success: true, message: 'تم حذف المنصة', platform };
  }
}
