import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { Types } from 'mongoose';
import { FindOrCreateAccountService } from 'src/domains/accounts/accounts/services';
import { EnrollAccountService, SetStudentPhoneService } from 'src/domains/accounts/platform-accounts/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { SendStudentNoticeService } from 'src/domains/notifications/notices/services';
import { FindPlatformCourseService } from '../../courses/services/find-platform-course.service';
import { FindStudentGroupService } from './find-student-group.service';
import { GrantAccessService } from './grant-access.service';
import { SetGroupMembershipService } from './set-group-membership.service';
import { EntitlementScope, PlatformAccountSource } from '@academyos/enums';

export interface AddStudentInput {
  name: string;
  email: string;
  phone?: string | null;
  course?: string | null;
  group?: string | null;
  endsAt?: Date | null;
  grantedBy?: string | null;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

@Injectable()
export class AddStudentService {
  constructor(
    private readonly findOrCreateAccountService: FindOrCreateAccountService,
    private readonly enrollAccountService: EnrollAccountService,
    private readonly setStudentPhoneService: SetStudentPhoneService,
    private readonly setGroupMembershipService: SetGroupMembershipService,
    private readonly grantAccessService: GrantAccessService,
    private readonly sendStudentNoticeService: SendStudentNoticeService,
    private readonly findPlatformCourseService: FindPlatformCourseService,
    private readonly findStudentGroupService: FindStudentGroupService,
  ) {}

  async execute(platform: PlatformDocument, input: AddStudentInput): Promise<string> {
    const platformId = String(platform._id);
    const name = input.name.trim().slice(0, 120);
    const email = input.email.trim().toLowerCase();
    if (!name) throw new BadRequestException('يُرجى كتابة اسم الطالب');
    if (!EMAIL.test(email) || email.length > 254) throw new BadRequestException('البريد الإلكتروني غير صحيح');

    if (input.course) await this.findPlatformCourseService.execute(platformId, input.course);
    if (input.group) await this.findStudentGroupService.execute(platformId, input.group);

    const account = await this.findOrCreateAccountService.byEmail(email, name);
    const { platformAccount, created } = await this.enrollAccountService.execute({
      platform: platformId,
      account: String(account._id),
      displayName: name,
      source: PlatformAccountSource.STAFF,
    });
    if (!created) {
      throw new ConflictException({ code: 'STUDENT_EXISTS', message: 'هذا الطالب مسجّل في المنصّة بالفعل' });
    }
    const id = String(platformAccount._id);

    if (input.phone?.trim()) await this.setStudentPhoneService.execute(platform, id, input.phone);
    if (input.group) await this.setGroupMembershipService.execute(platformId, input.group, [id], true, { source: 'admin', by: input.grantedBy });
    if (input.course) {
      await this.grantAccessService.execute(platformId, {
        student: id,
        scope: EntitlementScope.COURSE,
        course: input.course,
        endsAt: input.endsAt ?? null,
        grantedBy: input.grantedBy ?? null,
      });
    }

    void this.sendStudentNoticeService.execute({
      platform: platform._id as Types.ObjectId,
      platformAccount: platformAccount._id as Types.ObjectId,
      copy: (locale) =>
        locale === 'en'
          ? {
              subject: 'Welcome to the platform',
              title: 'Your account is ready',
              lines: [
                'The platform management registered you as a student.',
                'Sign in with this same email and your content will open right away — no password needed.',
              ],
              action: { label: 'Sign in to the platform', path: '/account/login' },
            }
          : {
              subject: 'مرحبًا بك في المنصّة',
              title: 'حسابك جاهز',
              lines: [
                'سجّلتك إدارة المنصّة طالبًا لديها.',
                'سجّل الدخول بهذا البريد نفسه وسيُفتح لك المحتوى مباشرةً — دون كلمة مرور.',
              ],
              action: { label: 'الدخول إلى المنصّة', path: '/account/login' },
            },
    });
    return id;
  }
}
