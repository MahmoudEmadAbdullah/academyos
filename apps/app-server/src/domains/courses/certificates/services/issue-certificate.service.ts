import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { NotifyService } from 'src/domains/notifications/notify/notify.service';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CERTIFICATE_NAME_MAX } from 'src/shared/constants';
import { CourseDocument } from '../../courses/schemas/course.schema';
import { GetCourseCompletionService } from '../../progress/services';
import { Certificate, CertificateDocument } from '../schemas/certificate.schema';
import { formatCertificateCode, generateCertificateCode } from '../utils/certificate-code.util';
import { SendStudentNoticeService } from 'src/domains/notifications/notices/services';
import { LearningEvents } from 'src/domains/events/events/emitters';

export interface IssueCertificateInput {
  platform: string;
  platformAccount: string;
  course: CourseDocument;
  nameAr: string;
  nameEn: string;
}

@Injectable()
export class IssueCertificateService {
  constructor(
    @InjectModel(Certificate.name) private readonly model: Model<CertificateDocument>,
    private readonly getCourseCompletionService: GetCourseCompletionService,
    private readonly sendStudentNoticeService: SendStudentNoticeService,
    private readonly learningEvents: LearningEvents,
    private readonly notifyService: NotifyService,
  ) {}

  async execute(input: IssueCertificateInput): Promise<CertificateDocument> {
    const { course } = input;

    if (!course.certificate) {
      throw new ForbiddenException({
        code: 'CERTIFICATE_DISABLED',
        message: 'هذا الكورس لا يمنح شهادة',
      });
    }

    const nameAr = clean(input.nameAr);
    const nameEn = clean(input.nameEn);
    if (!nameAr || !nameEn) {
      throw new BadRequestException({ code: 'NAME_REQUIRED', message: 'اكتب اسمك بالعربي وبالإنجليزي' });
    }

    const completion = await this.getCourseCompletionService.execute(input.platformAccount, course._id as never);
    if (!completion.finished) {
      throw new ForbiddenException({
        code: 'COURSE_NOT_FINISHED',
        message: 'ما زالت هناك دروس لم تكتمل',
      });
    }

    const key = {
      platformAccount: new Types.ObjectId(input.platformAccount),
      course: course._id as Types.ObjectId,
    };

    const existed = await this.model.exists(key);

    const certificate = await this.model.findOneAndUpdate(
      key,
      {
        $set: { studentNameAr: nameAr, studentNameEn: nameEn },
        $setOnInsert: {
          platform: new Types.ObjectId(input.platform),
          code: generateCertificateCode(),
          courseTitle: course.title,
          issuedAt: new Date(),
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );

    if (!existed) {
      this.learningEvents.certificateIssued({
        platform: input.platform,
        platformAccount: input.platformAccount,
        course: course._id as Types.ObjectId,
        certificate: certificate._id as Types.ObjectId,
      });

      this.notifyService.studentCertificate(input.platform, input.platformAccount, certificate, course.title);

      void this.sendStudentNoticeService.execute({
        platform: input.platform,
        platformAccount: input.platformAccount,
        copy: (locale) => {
          const code = formatCertificateCode(certificate.code);
          const path = `/certificates/${certificate.code}`;
          return locale === 'en'
            ? {
                subject: 'Your certificate is ready',
                title: 'Congratulations — your certificate has been issued',
                lines: [`You completed “${course.title}” and your certificate is ready.`, `Verification code: ${code}`],
                action: { label: 'Open the certificate', path },
              }
            : {
                subject: 'شهادتك جاهزة',
                title: 'تهانينا — صدرت شهادتك',
                lines: [`أتممت «${course.title}» وشهادتك جاهزة.`, `كود التحقّق: ${code}`],
                action: { label: 'افتح الشهادة', path },
              };
        },
      });
    }

    return certificate;
  }
}

const clean = (value: string): string => value.trim().replace(/\s+/g, ' ').slice(0, CERTIFICATE_NAME_MAX);
