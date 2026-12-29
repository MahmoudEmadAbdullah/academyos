import { UseGuards } from '@nestjs/common';
import { Args, Field, ID, InputType, Int, ObjectType, Query, Resolver } from '@nestjs/graphql';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { TraceLeakService } from 'src/domains/protection/services';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequireFeature, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { PlatformAccountStatus, PlatformAction } from '@academyos/enums';

@ObjectType('ApiLeakDevice')
class ApiLeakDevice {
  @Field(() => String, { nullable: true }) name: string | null;
  @Field(() => String, { nullable: true }) userAgent: string | null;
  @Field(() => String, { nullable: true }) ip: string | null;
  @Field(() => Date) lastUsedAt: Date;
  @Field(() => Boolean) active: boolean;
}

@ObjectType('ApiLeakLessonView')
class ApiLeakLessonView {
  @Field(() => ID) lesson: string;
  @Field(() => String) title: string;
  @Field(() => String, { nullable: true }) courseTitle: string | null;
  @Field(() => Int) watchedSec: number;
  @Field(() => Int) durationSec: number;
  @Field(() => Date, { nullable: true }) lastWatchedAt: Date | null;
}

@ObjectType('ApiLeakSuspect')
class ApiLeakSuspect {
  @Field(() => ID) platformAccount: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) email: string | null;
  @Field(() => String) phone: string;
  @Field(() => PlatformAccountStatus) status: PlatformAccountStatus;
  @Field(() => Date, { nullable: true }) joinedAt: Date | null;
  @Field(() => String, { description: 'exact = آخر الرقم · partial = جزء منه · fuzzy = رقم واحد مختلف' }) match: string;
  @Field(() => [ApiLeakDevice]) devices: ApiLeakDevice[];
  @Field(() => [ApiLeakLessonView]) views: ApiLeakLessonView[];
  @Field(() => Boolean, { nullable: true, description: 'null = مااتحدّدش درس' }) watchedLesson: boolean | null;
}

@ObjectType('ApiLeakTraceResponse')
class ApiLeakTraceResponse extends BaseResponse {
  @Field(() => String, { description: 'الأرقام اللي اتبحث بيها بعد التنضيف' }) digits: string;
  @Field(() => [ApiLeakSuspect]) suspects: ApiLeakSuspect[];
  @Field(() => Boolean) truncated: boolean;
}

@InputType('ApiTraceLeakInput')
class ApiTraceLeakInput {
  @Field(() => String, { description: 'الرقم الظاهر في التسريب — كامل أو الجزء المقروء منه' })
  @IsString() @IsNotEmpty() @MaxLength(40) digits: string;

  @Field(() => ID, { nullable: true, description: 'الدرس المسرَّب — بيقول مين من المطابقين شافه' })
  @IsOptional() @IsString() @MaxLength(64) lesson?: string | null;
}

@Resolver()
export class LeakTraceResolver {
  constructor(private readonly traceLeakService: TraceLeakService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_READ)
  @RequireFeature('leak_tracer')
  @Query(() => ApiLeakTraceResponse, { name: 'traceLeak', description: 'الحساب صاحب العلامة المائية وقرائنه' })
  async traceLeak(
    @Args('input') input: ApiTraceLeakInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiLeakTraceResponse> {
    const trace = await this.traceLeakService.execute(String(platform._id), input);
    return {
      success: true,
      message: trace.suspects.length ? 'تم العثور على حسابات مطابقة' : 'لا يوجد حساب مطابق لهذه الأرقام',
      ...trace,
    };
  }
}
