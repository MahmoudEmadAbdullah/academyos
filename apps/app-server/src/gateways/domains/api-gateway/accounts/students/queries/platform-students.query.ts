import { FindScopedStudentsService } from 'src/domains/courses/access/services';
import { UseGuards } from '@nestjs/common';
import { Args, Query, Resolver } from '@nestjs/graphql';
import { ListPlatformStudentsService } from 'src/domains/accounts/platform-accounts/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction, CourseScoped } from 'src/gateways/shared/decorators';
import { ApiFindPlatformStudentsInput } from '../inputs/students.input';
import { ApiPlatformStudentsResponse } from '../models/student.model';
import { PlatformAction } from '@academyos/enums';

interface StudentRow {
  _id: unknown;
  scid: string;
  displayName: string | null;
  phone: string | null;
  status: string;
  joinedAt: Date;
  lastSeenAt: Date | null;
  accountDoc: { email: string | null; fullname: string; blocked: boolean };
}

@Resolver()
export class PlatformStudentsQuery {
  constructor(
    private readonly listPlatformStudentsService: ListPlatformStudentsService,
    private readonly findScopedStudentsService: FindScopedStudentsService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_READ)
  @CourseScoped('القايمة بـFindScopedStudentsService.ids — طلاب كورساته بس')
  @Query(() => ApiPlatformStudentsResponse, {
    name: 'platformStudents',
    description: 'الطلاب المسجّلين في المنصّة',
  })
  async platformStudents(
    @Args('input', { type: () => ApiFindPlatformStudentsInput, nullable: true })
    input: ApiFindPlatformStudentsInput | null,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPlatformStudentsResponse> {
    const result = await this.listPlatformStudentsService.execute({
      platform: String(platform._id),
      page: input?.page,
      limit: input?.limit,
      status: input?.status,
      search: input?.search,
      group: input?.group,
      only: await this.findScopedStudentsService.ids(String(platform._id)),
    });

    return {
      success: true,
      message: 'تم جلب الطلاب',
      data: (result.data as StudentRow[]).map((row) => ({
        _id: String(row._id),
        scid: row.scid,
        fullname: row.accountDoc.fullname,
        displayName: row.displayName,
        email: row.accountDoc.email,
        phone: row.phone ?? null,
        status: row.status as never,
        joinedAt: row.joinedAt,
        lastSeenAt: row.lastSeenAt,
        blocked: row.accountDoc.blocked,
      })),
      pagination: result.pagination,
    };
  }
}
