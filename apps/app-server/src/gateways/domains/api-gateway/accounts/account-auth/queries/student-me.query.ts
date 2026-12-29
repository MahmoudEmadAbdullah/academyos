import { EnsureStudentCodesService } from 'src/domains/exams/paper/services/ensure-student-codes.service';
import { UseGuards } from '@nestjs/common';
import { Args, Query, Resolver } from '@nestjs/graphql';
import { FindAccountByIdService } from 'src/domains/accounts/accounts/services';
import { FindPlatformAccountService, RememberStudentLocaleService } from 'src/domains/accounts/platform-accounts/services';
import { requestLocale } from 'src/shared/i18n/request-locale';
import { CurrentStudent } from 'src/gateways/shared/decorators';
import { StudentAuthGuard } from 'src/gateways/shared/guards/student-auth.guard';
import { StudentContext } from 'src/gateways/shared/context/gateway-context';
import { ApiStudentResponse } from '../models/account.model';

@Resolver()
export class StudentMeQuery {
  constructor(
    private readonly findAccountByIdService: FindAccountByIdService,
    private readonly findPlatformAccountService: FindPlatformAccountService,
    private readonly rememberStudentLocaleService: RememberStudentLocaleService,
    private readonly ensureStudentCodesService: EnsureStudentCodesService,
  ) {}

  @UseGuards(StudentAuthGuard)
  @Query(() => ApiStudentResponse, {
    name: 'studentMe',
    description: 'بيانات الطالب الحالي على المنصّة دي',
  })
  async studentMe(
    @Args('host') _host: string,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiStudentResponse> {
    const [account, platformAccount] = await Promise.all([
      this.findAccountByIdService.execute(student.account),
      this.findPlatformAccountService.byId(student.platform, student.platformAccount),
    ]);
    this.rememberStudentLocaleService.execute(student.platform, student.platformAccount, platformAccount?.locale, requestLocale());
    const studentCode =
      platformAccount!.studentCode ?? (await this.ensureStudentCodesService.execute(student.platform, [student.platformAccount])).get(student.platformAccount) ?? null;

    return {
      success: true,
      message: 'تم جلب البيانات',
      student: {
        _id: String(platformAccount!._id),
        scid: platformAccount!.scid,
        email: account.email,
        phone: platformAccount!.phone,
        fullname: account.fullname,
        displayName: platformAccount!.displayName,
        avatarUrl: null,
        joinedAt: platformAccount!.joinedAt,
        studentCode,
      },
    };
  }
}
