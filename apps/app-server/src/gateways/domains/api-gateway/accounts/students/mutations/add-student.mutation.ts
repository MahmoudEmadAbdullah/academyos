import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { AddStudentService } from 'src/domains/courses/access/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, CurrentUser, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { ApiAddStudentInput } from '../inputs/students.input';
import { ApiAddStudentResponse } from '../models/student.model';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class AddStudentMutation {
  constructor(private readonly addStudentService: AddStudentService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_WRITE)
  @Mutation(() => ApiAddStudentResponse, { name: 'addStudent', description: 'تسجيل طالب من الإدارة بالبريد' })
  async addStudent(
    @Args('input') input: ApiAddStudentInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiAddStudentResponse> {
    const student = await this.addStudentService.execute(platform, { ...input, grantedBy: String(userId) });
    return { success: true, message: 'تمت إضافة الطالب وإرسال بريد ترحيب إليه', student };
  }
}
