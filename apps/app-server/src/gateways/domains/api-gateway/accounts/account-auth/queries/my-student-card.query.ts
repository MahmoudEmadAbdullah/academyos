import { UseGuards } from '@nestjs/common';
import { Args, Field, Int, ObjectType, Query, Resolver } from '@nestjs/graphql';
import { ManageStudentCardsService } from 'src/domains/accounts/platform-accounts/services';
import { EnsureStudentCodesService } from 'src/domains/exams/paper/services/ensure-student-codes.service';
import { StudentContext } from 'src/gateways/shared/context/gateway-context';
import { CurrentStudent } from 'src/gateways/shared/decorators';
import { StudentAuthGuard } from 'src/gateways/shared/guards/student-auth.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';

@ObjectType('ApiMyStudentCard')
export class ApiMyStudentCard {
  @Field(() => String) code: string;
  @Field(() => Int) version: number;
  @Field(() => String, { description: 'محتوى الـQR — أرقام بس' }) token: string;
  @Field(() => String) svg: string;
}

@ObjectType('ApiMyStudentCardResponse')
export class ApiMyStudentCardResponse extends BaseResponse {
  @Field(() => ApiMyStudentCard, { nullable: true, description: '`null` = المنصّة مابتشتغلش حضوري (مفيش استقبال يمسح)' })
  card: ApiMyStudentCard | null;
}

@Resolver()
export class MyStudentCardQuery {
  constructor(
    private readonly manageStudentCardsService: ManageStudentCardsService,
    private readonly ensureStudentCodesService: EnsureStudentCodesService,
  ) {}

  @UseGuards(StudentAuthGuard)
  @Query(() => ApiMyStudentCardResponse, { name: 'myStudentCard', description: 'بطاقة الطالب بالـQR — لو المنصّة بتشتغل حضوري' })
  async myStudentCard(@Args('host') _host: string, @CurrentStudent() student: StudentContext): Promise<ApiMyStudentCardResponse> {
    if (!(await this.manageStudentCardsService.offered(student.platform))) return { success: true, message: 'لا توجد بطاقة', card: null };
    await this.ensureStudentCodesService.execute(student.platform, [student.platformAccount]);
    const [card] = await this.manageStudentCardsService.issue(student.platform, [student.platformAccount]);
    return {
      success: true,
      message: 'تم جلب البطاقة',
      card: card ? { code: card.code, version: card.version, token: card.token, svg: card.svg } : null,
    };
  }
}
