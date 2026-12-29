import { UseGuards } from '@nestjs/common';
import { Query, Resolver } from '@nestjs/graphql';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { ResolvedPlatformAccess } from 'src/domains/platforms/platform-permissions/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, CurrentPlatformAccess, CourseScoped } from 'src/gateways/shared/decorators';
import { ApiPlatformResponse } from '../models/platform.model';

@Resolver()
export class PlatformQuery {
  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @CourseScoped('قشرة اللوحة — بيانات المنصّة ونطاق العضو نفسه')
  @Query(() => ApiPlatformResponse, { name: 'platform', description: 'المنصة الحالية (x-platform) + صلاحياتي فيها' })
  platform(@CurrentPlatform() platform: PlatformDocument, @CurrentPlatformAccess() access: ResolvedPlatformAccess) {
    return { success: true, message: 'تم جلب المنصة', platform, access: { ...access, scopedCourses: access.scope?.courseIds ?? null } };
  }
}
