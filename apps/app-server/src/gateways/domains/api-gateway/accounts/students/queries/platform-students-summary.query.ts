import { FindScopedStudentsService } from 'src/domains/courses/access/services';
import { UseGuards } from '@nestjs/common';
import { Query, Resolver } from '@nestjs/graphql';
import { SummarizePlatformStudentsService } from 'src/domains/accounts/platform-accounts/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction, CourseScoped } from 'src/gateways/shared/decorators';
import { ApiPlatformStudentsSummaryResponse } from '../models/student.model';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class PlatformStudentsSummaryQuery {
  constructor(
    private readonly summarizePlatformStudentsService: SummarizePlatformStudentsService,
    private readonly findScopedStudentsService: FindScopedStudentsService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_READ)
  @CourseScoped('الأعداد بنفس FindScopedStudentsService.ids')
  @Query(() => ApiPlatformStudentsSummaryResponse, {
    name: 'platformStudentsSummary',
    description: 'أعداد طلاب المنصّة',
  })
  async platformStudentsSummary(
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPlatformStudentsSummaryResponse> {
    const summary = await this.summarizePlatformStudentsService.execute(
      String(platform._id),
      await this.findScopedStudentsService.ids(String(platform._id)),
    );

    return { success: true, message: 'تم جلب أعداد الطلاب', summary };
  }
}
