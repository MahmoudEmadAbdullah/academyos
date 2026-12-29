import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { SetStudentStatusService } from 'src/domains/accounts/platform-accounts/services';
import { FindAccountByIdService } from 'src/domains/accounts/accounts/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { ApiSetStudentStatusInput } from '../inputs/students.input';
import { ApiPlatformStudentResponse } from '../models/student.model';
import { PlatformAccountStatus, PlatformAction } from '@academyos/enums';

@Resolver()
export class SetStudentStatusMutation {
  constructor(
    private readonly setStudentStatusService: SetStudentStatusService,
    private readonly findAccountByIdService: FindAccountByIdService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_WRITE)
  @Mutation(() => ApiPlatformStudentResponse, {
    name: 'setStudentStatus',
    description: 'إيقاف طالب في المنصّة دي أو إعادة تفعيله',
  })
  async setStudentStatus(
    @Args('input') input: ApiSetStudentStatusInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPlatformStudentResponse> {
    const student = await this.setStudentStatusService.execute(
      String(platform._id),
      input.student,
      input.status,
    );

    const account = await this.findAccountByIdService.execute(String(student.account));
    const suspended = input.status === PlatformAccountStatus.SUSPENDED;

    return {
      success: true,
      message: suspended ? 'تم إيقاف الطالب' : 'تم إعادة التفعيل',
      student: {
        _id: String(student._id),
        scid: student.scid,
        fullname: account.fullname,
        displayName: student.displayName,
        email: account.email,
        phone: student.phone,
        status: student.status,
        joinedAt: student.joinedAt,
        lastSeenAt: student.lastSeenAt,
        blocked: account.blocked,
      },
    };
  }
}
