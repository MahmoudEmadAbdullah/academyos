import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import {
  AnswerPracticeService,
  GetPracticeOverviewService,
  StartPracticeSessionService,
} from 'src/domains/exams/practice/services';
import { CurrentStudent } from 'src/gateways/shared/decorators';
import { StudentAuthGuard } from 'src/gateways/shared/guards/student-auth.guard';
import { StudentContext } from 'src/gateways/shared/context/gateway-context';
import {
  ApiAnswerPracticeInput,
  ApiPracticeOverviewResponse,
  ApiPracticeSessionResponse,
  toStoreOverview,
  toStorePractice,
} from '../models/practice.models';

@Resolver()
export class StorePracticeResolver {
  constructor(
    private readonly getPracticeOverviewService: GetPracticeOverviewService,
    private readonly startPracticeSessionService: StartPracticeSessionService,
    private readonly answerPracticeService: AnswerPracticeService,
  ) {}

  @UseGuards(StudentAuthGuard)
  @Query(() => ApiPracticeOverviewResponse, {
    name: 'myPractice',
    description: 'تدريب اليوم والسلسلة ومستوى الطالب في كل باب',
  })
  async myPractice(
    @Args('host') _host: string,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiPracticeOverviewResponse> {
    const overview = await this.getPracticeOverviewService.execute(
      student.platform,
      student.platformAccount,
    );
    return {
      success: true,
      message: 'تم جلب التدريب',
      practice: toStoreOverview(overview),
    };
  }

  @UseGuards(StudentAuthGuard)
  @Mutation(() => ApiPracticeSessionResponse, {
    name: 'startPractice',
    description: 'جلسة النهارده — بتتبني أول مرّة وبترجع هي هي بعدها',
  })
  async startPractice(
    @Args('host') _host: string,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiPracticeSessionResponse> {
    const session = await this.startPracticeSessionService.execute(
      student.platform,
      student.platformAccount,
    );
    return {
      success: true,
      message: 'تدريب اليوم جاهز',
      session: toStorePractice(session),
    };
  }

  @UseGuards(StudentAuthGuard)
  @Mutation(() => ApiPracticeSessionResponse, {
    name: 'answerPractice',
    description: 'إجابة سؤال — بتتصحّح في لحظتها ومابتتغيّرش',
  })
  async answerPractice(
    @Args('input') input: ApiAnswerPracticeInput,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiPracticeSessionResponse> {
    const session = await this.answerPracticeService.execute(
      student.platform,
      student.platformAccount,
      input,
    );
    const view = toStorePractice(session);

    const streak = view.completed
      ? (
          await this.getPracticeOverviewService.execute(
            student.platform,
            student.platformAccount,
          )
        ).streak
      : null;
    return {
      success: true,
      message: view.completed ? 'أتممت تدريب اليوم' : 'تم تسجيل إجابتك',
      session: view,
      streak,
    };
  }
}
