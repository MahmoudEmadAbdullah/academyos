import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { IssueCertificateService } from 'src/domains/courses/certificates/services';
import { FindPublishedCourseService } from 'src/domains/courses/courses/services';
import { FindPlatformByIdService } from 'src/domains/platforms/platforms/services';
import { CurrentStudent } from 'src/gateways/shared/decorators';
import { StudentContext } from 'src/gateways/shared/context/gateway-context';
import { StudentAuthGuard } from 'src/gateways/shared/guards/student-auth.guard';
import { ApiIssueCertificateInput } from '../inputs/certificate.inputs';
import { ApiCertificateResponse } from '../models/certificate.model';
import { toApiCertificate } from '../models/certificate.mapper';

@Resolver()
export class CertificateMutations {
  constructor(
    private readonly findPublishedCourseService: FindPublishedCourseService,
    private readonly issueCertificateService: IssueCertificateService,
    private readonly findPlatformByIdService: FindPlatformByIdService,
  ) {}

  @UseGuards(StudentAuthGuard)
  @Mutation(() => ApiCertificateResponse, {
    name: 'issueCertificate',
    description: 'استلام شهادة الكورس بعد إتمامه — أو تصحيح الاسم عليها',
  })
  async issueCertificate(
    @Args('input') input: ApiIssueCertificateInput,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiCertificateResponse> {
    const { course } = await this.findPublishedCourseService.execute(student.platform, input.course);

    const certificate = await this.issueCertificateService.execute({
      platform: student.platform,
      platformAccount: student.platformAccount,
      course,
      nameAr: input.nameAr,
      nameEn: input.nameEn,
    });

    const platform = await this.findPlatformByIdService.execute(student.platform);

    return {
      success: true,
      message: 'شهادتك جاهزة',
      certificate: toApiCertificate(certificate, platform.name),
    };
  }
}
