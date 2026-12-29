import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { FindAccountByIdService } from 'src/domains/accounts/accounts/services';
import { SetStudentPhoneService } from 'src/domains/accounts/platform-accounts/services';
import { ResolvePlatformByHostService } from 'src/domains/platforms/platform-resolver/services';
import { CurrentStudent } from 'src/gateways/shared/decorators';
import { StudentAuthGuard } from 'src/gateways/shared/guards/student-auth.guard';
import { StudentContext } from 'src/gateways/shared/context/gateway-context';
import { ApiUpdateStudentPhoneInput } from '../inputs/account-auth.input';
import { ApiStudentResponse } from '../models/account.model';

@Resolver()
export class UpdateStudentPhoneMutation {
  constructor(
    private readonly resolvePlatformByHostService: ResolvePlatformByHostService,
    private readonly setStudentPhoneService: SetStudentPhoneService,
    private readonly findAccountByIdService: FindAccountByIdService,
  ) {}

  @UseGuards(StudentAuthGuard)
  @Mutation(() => ApiStudentResponse, {
    name: 'updateStudentPhone',
    description: 'رقم تليفون الطالب في المنصّة دي — مطلوب قبل مشاهدة المحتوى',
  })
  async updateStudentPhone(
    @Args('input') input: ApiUpdateStudentPhoneInput,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiStudentResponse> {
    const platform = await this.resolvePlatformByHostService.execute(input.host);

    const [platformAccount, account] = await Promise.all([
      this.setStudentPhoneService.execute(platform, student.platformAccount, input.phone),
      this.findAccountByIdService.execute(student.account),
    ]);

    return {
      success: true,
      message: 'تم حفظ الرقم',
      student: {
        _id: String(platformAccount._id),
        scid: platformAccount.scid,
        email: account.email,
        phone: platformAccount.phone,
        fullname: account.fullname,
        displayName: platformAccount.displayName,
        avatarUrl: null,
        joinedAt: platformAccount.joinedAt,
      },
    };
  }
}
