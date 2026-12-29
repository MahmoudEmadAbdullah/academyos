import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { MAX_STUDENT_INVITES } from 'src/shared/constants';
import { SendStudentNoticeService } from 'src/domains/notifications/notices/services';
import { StudentInvite, StudentInviteDocument } from '../schemas/student-invite.schema';
import { FindStudentGroupService } from './find-student-group.service';
import { SetGroupMembershipService } from './set-group-membership.service';

export interface InviteStudentsResult {
  invited: number;
  added: number;
  pending: number;
  invalid: string[];
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

@Injectable()
export class InviteStudentsService {
  constructor(
    @InjectModel(StudentInvite.name) private readonly model: Model<StudentInviteDocument>,
    @InjectConnection() private readonly connection: Connection,
    private readonly findStudentGroupService: FindStudentGroupService,
    private readonly setGroupMembershipService: SetGroupMembershipService,
    private readonly sendStudentNoticeService: SendStudentNoticeService,
  ) {}

  async execute(
    platformId: string,
    input: { emails: string[]; group?: string | null; invitedBy?: string | null },
  ): Promise<InviteStudentsResult> {
    const cleaned = [...new Set(input.emails.map((email) => String(email ?? '').trim().toLowerCase()).filter(Boolean))];
    if (!cleaned.length) throw new BadRequestException('اكتب بريدًا واحدًا ع الأقل');
    if (cleaned.length > MAX_STUDENT_INVITES) {
      throw new BadRequestException(`أقصى عدد في المرّة ${MAX_STUDENT_INVITES} — قسّم الكشف`);
    }

    const invalid = cleaned.filter((email) => !EMAIL.test(email) || email.length > 254);
    const emails = cleaned.filter((email) => !invalid.includes(email));

    const platform = new Types.ObjectId(platformId);
    const group = input.group ? await this.findStudentGroupService.execute(platformId, input.group) : null;
    const groupId = (group?._id as Types.ObjectId | undefined) ?? null;

    const accounts = await this.connection
      .model('Account')
      .find({ email: { $in: emails } })
      .select('email')
      .lean<{ _id: Types.ObjectId; email: string }[]>();
    const members = accounts.length
      ? await this.connection
          .model('PlatformAccount')
          .find({ platform, account: { $in: accounts.map((row) => row._id) }, deleted: false })
          .select('account')
          .lean<{ _id: Types.ObjectId; account: Types.ObjectId }[]>()
      : [];
    const memberAccounts = new Set(members.map((row) => String(row.account)));
    const memberEmails = new Set(accounts.filter((row) => memberAccounts.has(String(row._id))).map((row) => row.email.toLowerCase()));

    if (groupId && members.length) {
      await this.setGroupMembershipService.execute(platformId, String(groupId), members.map((row) => String(row._id)), true);
    }

    const toInvite = emails.filter((email) => !memberEmails.has(email));
    const existing = await this.model.find({ platform, email: { $in: toInvite } }).select('email acceptedAt').lean();
    const known = new Map(existing.map((row) => [row.email, row]));

    let invited = 0;
    let pending = 0;
    for (const email of toInvite) {
      const before = known.get(email);

      await this.model.updateOne(
        { platform, email },
        {
          $set: { group: groupId, acceptedAt: null },
          $setOnInsert: { invitedBy: input.invitedBy ? new Types.ObjectId(input.invitedBy) : null },
        },
        { upsert: true },
      );

      if (before && !before.acceptedAt) {
        pending += 1;
        continue;
      }

      invited += 1;
      void this.sendStudentNoticeService.toEmail({
        platform,
        email,
        copy: (locale) =>
          locale === 'en'
            ? {
                subject: 'Invitation to join',
                title: 'You are invited to the platform',
                lines: [
                  group ? `The instructor added you to the group “${group.name}”.` : 'The instructor invited you to join the platform.',
                  'Sign in with this same email and the content will open for you right away — no password needed.',
                ],
                action: { label: 'Sign in to the platform', path: '/account/login' },
              }
            : {
                subject: 'دعوة للانضمام',
                title: 'تمت دعوتك إلى المنصّة',
                lines: [
                  group ? `أضافك المدرّس إلى مجموعة «${group.name}».` : 'دعاك المدرّس للانضمام إلى المنصّة.',
                  'سجّل الدخول بهذا البريد نفسه وسيُفتح لك المحتوى مباشرةً — دون كلمة مرور.',
                ],
                action: { label: 'الدخول إلى المنصّة', path: '/account/login' },
              },
      });
    }

    return { invited, added: members.length, pending, invalid };
  }
}
