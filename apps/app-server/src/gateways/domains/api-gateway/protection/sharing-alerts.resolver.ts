import { UseGuards } from '@nestjs/common';
import { Args, Field, ID, Int, Mutation, ObjectType, Query, Resolver, registerEnumType } from '@nestjs/graphql';
import { FindSharingAlertsService } from 'src/domains/protection/sharing/services';
import { SharingAlertDocument } from 'src/domains/protection/sharing/schemas/sharing-alert.schema';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { CurrentPlatform, CurrentUser, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { PlatformAccountStatus, PlatformAction, SharingReason } from '@academyos/enums';

registerEnumType(SharingReason, { name: 'ApiSharingReason' });

@ObjectType('ApiSharingAlertStudent')
export class ApiSharingAlertStudent {
  @Field(() => ID) _id: string;
  @Field(() => String, { nullable: true }) name: string | null;
  @Field(() => String, { nullable: true }) phone: string | null;
  @Field(() => PlatformAccountStatus, { nullable: true }) status: PlatformAccountStatus | null;
}

@ObjectType('ApiSharingAlert')
export class ApiSharingAlert {
  @Field(() => ID) _id: string;
  @Field(() => String, { description: 'اليوم بتوقيت القاهرة `YYYY-MM-DD`' }) day: string;
  @Field(() => [SharingReason]) reasons: SharingReason[];
  @Field(() => [String]) cities: string[];
  @Field(() => Int) devices: number;
  @Field(() => ApiSharingAlertStudent, { nullable: true }) student: ApiSharingAlertStudent | null;
  @Field(() => Date, { nullable: true }) dismissedAt: Date | null;
  @Field(() => Date) updatedAt: Date;
}

@ObjectType('ApiSharingAlertsResponse')
export class ApiSharingAlertsResponse extends BaseResponse {
  @Field(() => [ApiSharingAlert]) alerts: ApiSharingAlert[];
  @Field(() => Int, { description: 'المفتوحة كلها — لعدّاد البند' }) open: number;
  @Field(() => Int) total: number;
  @Field(() => Int) page: number;
  @Field(() => Int) pages: number;
}

type Student = { _id: unknown; displayName?: string | null; phone?: string | null; status?: PlatformAccountStatus | null } | null;

function toApiSharingAlert(alert: SharingAlertDocument): ApiSharingAlert {
  const student = alert.platformAccount as unknown as Student;
  return {
    _id: String(alert._id),
    day: alert.day,
    reasons: alert.reasons,
    cities: alert.cities,
    devices: alert.devices,
    student: student && typeof student === 'object' && '_id' in student
      ? { _id: String(student._id), name: student.displayName ?? null, phone: student.phone ?? null, status: student.status ?? null }
      : null,
    dismissedAt: alert.dismissedAt,
    updatedAt: alert.updatedAt ?? new Date(),
  };
}

@Resolver()
export class SharingAlertsResolver {
  constructor(private readonly findSharingAlertsService: FindSharingAlertsService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_READ)
  @Query(() => ApiSharingAlertsResponse, { name: 'sharingAlerts', description: 'حسابات اتفتحت من مدن أو أجهزة كتير في يوم' })
  async sharingAlerts(
    @Args('includeDismissed', { type: () => Boolean, nullable: true }) includeDismissed: boolean | null,
    @Args('page', { type: () => Int, nullable: true }) page: number | null,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiSharingAlertsResponse> {
    const result = await this.findSharingAlertsService.page(String(platform._id), {
      includeDismissed: Boolean(includeDismissed),
      page: page ?? 1,
    });
    return {
      success: true,
      message: 'تم جلب التنبيهات',
      alerts: result.rows.map(toApiSharingAlert),
      open: result.open,
      total: result.total,
      page: result.page,
      pages: result.pages,
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_WRITE)
  @Mutation(() => BaseResponse, { name: 'dismissSharingAlert', description: 'تجاهل تنبيه بعد مراجعته' })
  async dismissSharingAlert(
    @Args('id', { type: () => ID }) id: string,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser() user: { _id: unknown },
  ): Promise<BaseResponse> {
    await this.findSharingAlertsService.dismiss(String(platform._id), id, String(user._id));
    return { success: true, message: 'تم تجاهل التنبيه' };
  }
}
