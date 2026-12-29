import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformAccount, PlatformAccountDocument } from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import { GUARDIAN_LINK_LIMITS, GUARDIAN_NAME_MAX, GUARDIAN_PAGE_PATH, SupportedLocale } from 'src/shared/constants';
import { SendStudentNoticeService } from 'src/domains/notifications/notices/services/send-student-notice.service';
import { normalizeEmail } from 'src/shared/utils/phone.util';
import { GuardianLink, GuardianLinkDocument } from '../schemas/guardian-link.schema';
import { GuardianLinkSource, GuardianLinkStatus, PlatformAccountStatus } from '@academyos/enums';

const ACTIVE = [GuardianLinkStatus.PENDING, GuardianLinkStatus.APPROVED];
const oid = (id: string) => new Types.ObjectId(id);

export interface GuardianLinkRow {
  link: GuardianLinkDocument;
  studentName: string;
  studentCode: string | null;
  matchesContact: boolean;
}

@Injectable()
export class ManageGuardianLinksService {
  constructor(
    @InjectModel(GuardianLink.name) private readonly model: Model<GuardianLinkDocument>,
    @InjectModel(PlatformAccount.name) private readonly accountModel: Model<PlatformAccountDocument>,
    private readonly sendStudentNoticeService: SendStudentNoticeService,
  ) {}

  async list(platformId: string, filter: { status?: GuardianLinkStatus | null; student?: string | null } = {}): Promise<GuardianLinkRow[]> {
    const query: Record<string, unknown> = { platform: oid(platformId) };
    if (filter.status) query.status = filter.status;
    if (filter.student && Types.ObjectId.isValid(filter.student)) query.student = oid(filter.student);
    const links = await this.model.find(query).sort({ createdAt: -1 }).limit(300).exec();
    return this.decorate(platformId, links);
  }

  pendingCount(platformId: string): Promise<number> {
    return this.model.countDocuments({ platform: oid(platformId), status: GuardianLinkStatus.PENDING });
  }

  async add(platformId: string, studentId: string, input: { email: string; name?: string | null; phone?: string | null }, by: string): Promise<GuardianLinkDocument> {
    const email = normalizeEmail(input.email);
    if (!email) throw new BadRequestException('البريد الإلكتروني غير صالح');
    const student = await this.student(platformId, studentId);
    const now = new Date();
    const existing = await this.model.findOne({ platform: oid(platformId), student: student._id, email, status: { $in: ACTIVE } });
    if (existing) {
      if (existing.status === GuardianLinkStatus.PENDING) {
        existing.status = GuardianLinkStatus.APPROVED;
        existing.decidedBy = oid(by);
        existing.decidedAt = now;
        await existing.save();
        void this.welcome(existing);
      }
      return existing;
    }
    await this.assertRoom(platformId, String(student._id));
    const created = await this.model.create({
      platform: oid(platformId),
      student: student._id,
      email,
      name: input.name?.trim().slice(0, GUARDIAN_NAME_MAX) || null,
      phone: input.phone?.trim().slice(0, 20) || null,
      status: GuardianLinkStatus.APPROVED,
      source: GuardianLinkSource.MANAGEMENT,
      decidedBy: oid(by),
      decidedAt: now,
    });
    void this.welcome(created);
    return created;
  }

  private async welcome(link: GuardianLinkDocument): Promise<void> {
    try {
      const student = await this.accountModel
        .findOne({ _id: link.student, platform: link.platform })
        .select('displayName account')
        .populate<{ account: { fullname?: string } | null }>({ path: 'account', select: 'fullname' })
        .lean();
      const name = student?.displayName || student?.account?.fullname || '';
      await this.sendStudentNoticeService.toEmail({
        platform: link.platform,
        email: link.email,
        copy: (locale: SupportedLocale) =>
          locale === 'en'
            ? {
                subject: `You can now follow ${name}`,
                title: 'Your guardian account is ready',
                lines: [
                  `The platform has linked your email to ${name}.`,
                  'Choose “Guardian” on the sign-in page and enter this email; we will send you a code. You will see attendance, lessons, homework, and announced results.',
                ],
                action: { label: 'Sign in as a guardian', path: GUARDIAN_PAGE_PATH },
              }
            : {
                subject: `يمكنك الآن متابعة ${name}`,
                title: 'حساب وليّ الأمر جاهز',
                lines: [
                  `ربطت المنصّة بريدك بالطالب ${name}.`,
                  'اختر «وليّ أمر» في صفحة تسجيل الدخول واكتب هذا البريد، وسنرسل إليك رمزًا. ستتابع الحضور والدروس والواجبات والنتائج المعلنة.',
                ],
                action: { label: 'الدخول كوليّ أمر', path: GUARDIAN_PAGE_PATH },
              },
      });
    } catch {
    }
  }

  async decide(platformId: string, linkId: string, approve: boolean, reason: string | null, by: string): Promise<GuardianLinkDocument> {
    const text = reason?.trim().slice(0, GUARDIAN_LINK_LIMITS.reason) || null;
    if (!approve && !text) throw new BadRequestException('يُرجى كتابة سبب الرفض');
    const link = await this.find(platformId, linkId);
    const done = await this.model.findOneAndUpdate(
      { _id: link._id, status: GuardianLinkStatus.PENDING },
      { $set: { status: approve ? GuardianLinkStatus.APPROVED : GuardianLinkStatus.REJECTED, decidedBy: oid(by), decidedAt: new Date(), reason: text } },
      { new: true },
    );
    if (!done) throw new BadRequestException('تم البتّ في هذا الطلب بالفعل');
    if (approve) void this.welcome(done);
    return done;
  }

  async revoke(platformId: string, linkId: string, reason: string, by: string): Promise<GuardianLinkDocument> {
    const text = reason.trim().slice(0, GUARDIAN_LINK_LIMITS.reason);
    if (!text) throw new BadRequestException('يُرجى كتابة سبب السحب');
    const link = await this.find(platformId, linkId);
    const done = await this.model.findOneAndUpdate(
      { _id: link._id, status: { $in: ACTIVE } },
      { $set: { status: GuardianLinkStatus.REVOKED, decidedBy: oid(by), decidedAt: new Date(), reason: text } },
      { new: true },
    );
    if (!done) throw new BadRequestException('هذا الربط غير نشط');
    return done;
  }

  async request(platformId: string, accountId: string, rawEmail: string, input: { studentCode: string; name?: string | null; phone?: string | null }): Promise<void> {
    const email = normalizeEmail(rawEmail);
    if (!email) return;
    const today = new Date(Date.now() - 24 * 3_600_000);
    const recent = await this.model.countDocuments({ platform: oid(platformId), account: oid(accountId), source: GuardianLinkSource.REQUEST, createdAt: { $gte: today } });
    if (recent >= GUARDIAN_LINK_LIMITS.requestsPerDay) {
      throw new BadRequestException({ code: 'GUARDIAN_REQUESTS_LIMIT', message: 'تجاوزت عدد طلبات الربط المسموح به اليوم — يُرجى المحاولة غدًا' });
    }
    const code = String(input.studentCode ?? '').replace(/\D/g, '').slice(0, 12);
    const student = code
      ? await this.accountModel.findOne({ platform: oid(platformId), studentCode: code, deleted: false, status: PlatformAccountStatus.ACTIVE }).select('_id').lean()
      : null;
    if (!student) {
      await this.model.create({ platform: oid(platformId), student: new Types.ObjectId(), email, account: oid(accountId), status: GuardianLinkStatus.REJECTED, source: GuardianLinkSource.REQUEST, reason: 'unknown_code' });
      return;
    }
    const active = await this.model.exists({ platform: oid(platformId), student: student._id, email, status: { $in: ACTIVE } });
    if (active) return;
    const room = await this.model.countDocuments({ platform: oid(platformId), student: student._id, status: { $in: ACTIVE } });
    if (room >= GUARDIAN_LINK_LIMITS.perStudent) return;
    await this.model
      .create({
        platform: oid(platformId),
        student: student._id,
        email,
        account: oid(accountId),
        name: input.name?.trim().slice(0, GUARDIAN_NAME_MAX) || null,
        phone: input.phone?.trim().slice(0, 20) || null,
        status: GuardianLinkStatus.PENDING,
        source: GuardianLinkSource.REQUEST,
      })
      .catch((error: { code?: number }) => {
        if (error.code !== 11000) throw error;
      });
  }

  async forGuardian(platformId: string, accountId: string, rawEmail: string): Promise<{ approved: GuardianLinkDocument[]; pending: number }> {
    const email = normalizeEmail(rawEmail);
    const platform = oid(platformId);
    if (email) await this.model.updateMany({ platform, email, account: null, status: { $in: ACTIVE } }, { $set: { account: oid(accountId) } });
    const [approved, pending] = await Promise.all([
      this.model.find({ platform, account: oid(accountId), status: GuardianLinkStatus.APPROVED }).sort({ createdAt: 1 }).exec(),
      this.model.countDocuments({ platform, account: oid(accountId), status: GuardianLinkStatus.PENDING }),
    ]);
    return { approved, pending };
  }

  async approvedLink(platformId: string, accountId: string, linkId: string): Promise<GuardianLinkDocument> {
    const link = Types.ObjectId.isValid(linkId)
      ? await this.model.findOne({ _id: oid(linkId), platform: oid(platformId), account: oid(accountId), status: GuardianLinkStatus.APPROVED })
      : null;
    if (!link) throw new NotFoundException('الابن غير موجود');
    return link;
  }

  private async decorate(platformId: string, links: GuardianLinkDocument[]): Promise<GuardianLinkRow[]> {
    const students = await this.accountModel
      .find({ _id: { $in: links.map((link) => link.student) }, platform: oid(platformId) })
      .select('displayName studentCode guardian account')
      .populate<{ account: { fullname?: string } | null }>({ path: 'account', select: 'fullname' })
      .lean();
    const byId = new Map(students.map((row) => [String(row._id), row]));
    return links
      .filter((link) => byId.has(String(link.student)))
      .map((link) => {
        const student = byId.get(String(link.student))!;
        return {
          link,
          studentName: student.displayName || student.account?.fullname || '—',
          studentCode: student.studentCode ?? null,
          matchesContact: Boolean(student.guardian?.email && normalizeEmail(student.guardian.email) === link.email),
        };
      });
  }

  private async student(platformId: string, studentId: string): Promise<PlatformAccountDocument> {
    const student = Types.ObjectId.isValid(studentId) ? await this.accountModel.findOne({ _id: oid(studentId), platform: oid(platformId), deleted: false }) : null;
    if (!student) throw new NotFoundException('الطالب غير موجود');
    return student;
  }

  private async find(platformId: string, linkId: string): Promise<GuardianLinkDocument> {
    const link = Types.ObjectId.isValid(linkId) ? await this.model.findOne({ _id: oid(linkId), platform: oid(platformId) }) : null;
    if (!link) throw new NotFoundException('الربط غير موجود');
    return link;
  }

  private async assertRoom(platformId: string, studentId: string): Promise<void> {
    const count = await this.model.countDocuments({ platform: oid(platformId), student: oid(studentId), status: { $in: ACTIVE } });
    if (count >= GUARDIAN_LINK_LIMITS.perStudent) throw new BadRequestException(`الحدّ الأقصى ${GUARDIAN_LINK_LIMITS.perStudent} أولياء أمور للطالب الواحد`);
  }
}
