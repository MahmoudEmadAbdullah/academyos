import { UseGuards } from '@nestjs/common';
import { Args, Query, Resolver } from '@nestjs/graphql';
import {
  FindCertificateByCodeService,
  FindStudentCertificatesService,
} from 'src/domains/courses/certificates/services';
import { FindPlatformByIdService } from 'src/domains/platforms/platforms/services';
import { CurrentStudent } from 'src/gateways/shared/decorators';
import { StudentContext } from 'src/gateways/shared/context/gateway-context';
import { StudentAuthGuard } from 'src/gateways/shared/guards/student-auth.guard';
import { ApiCertificateResponse, ApiCertificatesResponse } from '../models/certificate.model';
import { toApiCertificate } from '../models/certificate.mapper';

@Resolver()
export class CertificateQueries {
  constructor(
    private readonly findCertificateByCodeService: FindCertificateByCodeService,
    private readonly findStudentCertificatesService: FindStudentCertificatesService,
    private readonly findPlatformByIdService: FindPlatformByIdService,
  ) {}

  @Query(() => ApiCertificateResponse, {
    name: 'certificate',
    description: 'عام — التحقّق من شهادة بالكود المطبوع عليها',
  })
  async certificate(@Args('code') code: string): Promise<ApiCertificateResponse> {
    const found = await this.findCertificateByCodeService.execute(code);
    const platform = await this.findPlatformByIdService.execute(String(found.platform));

    return {
      success: true,
      message: 'الشهادة صحيحة',
      certificate: toApiCertificate(found, platform.name),
    };
  }

  @UseGuards(StudentAuthGuard)
  @Query(() => ApiCertificatesResponse, { name: 'myCertificates', description: 'شهادات الطالب في المنصّة دي' })
  async myCertificates(
    @Args('host') _host: string,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiCertificatesResponse> {
    const rows = await this.findStudentCertificatesService.execute(student.platform, student.platformAccount);
    const platform = await this.findPlatformByIdService.execute(student.platform);

    return {
      success: true,
      message: 'تم جلب شهاداتك',
      certificates: rows.map((row) => toApiCertificate(row, platform.name)),
    };
  }
}
