import { UseGuards } from '@nestjs/common';
import { Args, Int, Query, Resolver } from '@nestjs/graphql';
import { FindPlatformCertificatesService } from 'src/domains/courses/certificates/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { CurrentPlatform, RequirePlatformAction, CourseScoped } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { ApiPlatformCertificatesResponse } from '../models/certificate.model';
import { toApiCertificate } from '../models/certificate.mapper';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class PlatformCertificatesQuery {
  constructor(private readonly findPlatformCertificatesService: FindPlatformCertificatesService) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_READ)
  @CourseScoped('التقييد ضمني في FindPlatformCertificatesService (currentStaffScope)')
  @Query(() => ApiPlatformCertificatesResponse, {
    name: 'platformCertificates',
    description: 'الشهادات اللي اتصدرت في المنصّة — الأحدث الأول',
  })
  async platformCertificates(
    @Args('page', { type: () => Int, nullable: true }) page: number | null,
    @Args('limit', { type: () => Int, nullable: true }) limit: number | null,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPlatformCertificatesResponse> {
    const at = Math.max(1, page ?? 1);
    const size = Math.min(100, Math.max(1, limit ?? 24));
    const { rows, total } = await this.findPlatformCertificatesService.execute(String(platform._id), { page: at, limit: size });
    const totalPages = Math.max(1, Math.ceil(total / size));

    return {
      success: true,
      message: 'تم جلب الشهادات',
      data: rows.map((row) => ({ ...toApiCertificate(row.certificate, platform.name), student: row.student })),
      pagination: { page: at, limit: size, totalItems: total, totalPages, hasNext: at < totalPages, hasPrev: at > 1 },
    };
  }
}
