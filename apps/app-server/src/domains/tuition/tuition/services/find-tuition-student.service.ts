import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformAccount, PlatformAccountDocument } from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import { ListPlatformStudentsService } from 'src/domains/accounts/platform-accounts/services/list-platform-students.service';
import { arabicToEnglishNumbers } from 'src/shared/utils/phone.util';
import { TuitionCharge, TuitionChargeDocument } from '../schemas/tuition-charge.schema';
import { TuitionPayment, TuitionPaymentDocument } from '../schemas/tuition-payment.schema';
import { cairoMonth, chargeRemaining, chargeState } from '../utils/tuition.util';
import { EnsureTuitionChargesService } from './ensure-tuition-charges.service';

export interface TuitionStudentView {
  account: PlatformAccountDocument;
  charges: TuitionChargeDocument[];
  payments: TuitionPaymentDocument[];
  month: string;
}

@Injectable()
export class FindTuitionStudentService {
  constructor(
    @InjectModel(TuitionCharge.name) private readonly charges: Model<TuitionChargeDocument>,
    @InjectModel(TuitionPayment.name) private readonly payments: Model<TuitionPaymentDocument>,
    @InjectModel(PlatformAccount.name) private readonly accounts: Model<PlatformAccountDocument>,
    private readonly ensureTuitionChargesService: EnsureTuitionChargesService,
    private readonly listPlatformStudentsService: ListPlatformStudentsService,
  ) {}

  async search(platformId: string, text: string): Promise<{ _id: string; name: string; code: string | null; phone: string | null }[]> {
    const term = arabicToEnglishNumbers(String(text ?? '')).trim().slice(0, 80);
    if (term.length < 2) return [];
    const platform = new Types.ObjectId(platformId);
    const exact = /^\d{4,8}$/.test(term)
      ? await this.accounts.find({ platform, deleted: false, studentCode: term }).select('displayName studentCode phone account').populate('account', 'fullname').limit(1).lean()
      : [];
    const listed = await this.listPlatformStudentsService.execute({ platform: platformId, search: term, page: 1, limit: 10 });
    const rows = new Map<string, { _id: string; name: string; code: string | null; phone: string | null }>();
    for (const row of exact as unknown as { _id: unknown; displayName?: string; studentCode?: string; phone?: string; account?: { fullname?: string } }[]) {
      rows.set(String(row._id), { _id: String(row._id), name: row.displayName || row.account?.fullname || '—', code: row.studentCode ?? null, phone: row.phone ?? null });
    }
    for (const row of listed.data as { _id: unknown; displayName?: string; studentCode?: string; phone?: string; accountDoc?: { fullname?: string } }[]) {
      if (!rows.has(String(row._id))) {
        rows.set(String(row._id), { _id: String(row._id), name: row.displayName || row.accountDoc?.fullname || '—', code: row.studentCode ?? null, phone: row.phone ?? null });
      }
    }
    return [...rows.values()].slice(0, 10);
  }

  async execute(platformId: string, studentId: string, currency: string | null, now = new Date()): Promise<TuitionStudentView> {
    const platform = new Types.ObjectId(platformId);
    const account = Types.ObjectId.isValid(studentId)
      ? await this.accounts
          .findOne({ _id: new Types.ObjectId(studentId), platform, deleted: false })
          .select('displayName studentCode phone groups guardian account')
          .populate('account', 'fullname email')
          .populate('groups', 'name')
          .exec()
      : null;
    if (!account) throw new NotFoundException('الطالب غير موجود');
    if (currency) await this.ensureTuitionChargesService.forStudent(platformId, studentId, currency, now);

    const month = cairoMonth(now);
    const [all, payments] = await Promise.all([
      this.charges
        .find({ platform, student: account._id })
        .sort({ createdAt: -1 })
        .limit(200)
        .populate('course', 'title')
        .populate('group', 'name')
        .populate('session', 'startsAt title')
        .exec(),
      this.payments.find({ platform, student: account._id }).sort({ createdAt: -1 }).limit(15).populate('collectedBy', 'fullname').exec(),
    ]);
    const charges = all
      .filter((row) => row.month === month || chargeRemaining(row) > 0 || chargeState(row) === 'decision')
      .sort((a, b) => String(a.month ?? '').localeCompare(String(b.month ?? '')) || (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0));
    return { account, charges, payments, month };
  }
}
