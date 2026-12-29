import { Injectable, Logger } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { NotifyService } from 'src/domains/notifications/notify/notify.service';
import { AFFILIATE_SIGNAL_WINDOW_MS, type AffiliateReferralVia } from 'src/shared/constants';
import { AffiliateCode, AffiliateCodeDocument } from '../schemas/affiliate-code.schema';
import { AffiliateReferral, AffiliateReferralDocument } from '../schemas/affiliate-referral.schema';
import { Affiliate, AffiliateDocument } from '../schemas/affiliate.schema';
import { normalizeAffiliateCode } from '../utils/affiliate-code.util';
import { assessReferral, type ReferralParty } from '../utils/assess-referral.util';
import { FindAffiliateProgramService } from './find-affiliate-program.service';
import { SessionSubject } from '@academyos/enums';

export interface RecordAffiliateReferralInput {
  userId: string;
  code: string;
  via: AffiliateReferralVia;
  deviceId: string | null;
  ip: string | null;
}

interface PartyRow {
  _id: Types.ObjectId;
  email?: string | null;
  emailVerified?: boolean;
  phone?: string | null;
  phoneVerified?: boolean;
  internal?: boolean;
}

@Injectable()
export class RecordAffiliateReferralService {
  private readonly logger = new Logger(RecordAffiliateReferralService.name);

  constructor(
    @InjectModel(AffiliateReferral.name) private readonly model: Model<AffiliateReferralDocument>,
    @InjectModel(AffiliateCode.name) private readonly codeModel: Model<AffiliateCodeDocument>,
    @InjectModel(Affiliate.name) private readonly affiliateModel: Model<AffiliateDocument>,
    @InjectConnection() private readonly connection: Connection,
    private readonly findAffiliateProgramService: FindAffiliateProgramService,
    private readonly notifyService: NotifyService,
  ) {}

  async execute(input: RecordAffiliateReferralInput): Promise<void> {
    try {
      await this.record(input);
    } catch (error) {
      this.logger.warn(`إسناد التسجيل ${input.userId} ماتسجّلش: ${(error as Error).message}`);
    }
  }

  private async record(input: RecordAffiliateReferralInput): Promise<void> {
    const code = normalizeAffiliateCode(input.code);
    if (!code || !Types.ObjectId.isValid(input.userId)) return;

    const program = await this.findAffiliateProgramService.execute();
    if (!program.enabled) return;

    const codeRow = await this.codeModel.findOne({ code, active: true }).lean();
    if (!codeRow) return;
    const affiliate = await this.affiliateModel.findOne({ _id: codeRow.affiliate, status: 'active' }).lean();
    if (!affiliate) return;

    const referredId = new Types.ObjectId(input.userId);
    const users = this.connection.model<PartyRow>('User');
    const fields = 'email emailVerified phone phoneVerified internal';
    const [affiliateUser, referredUser] = await Promise.all([
      users.findById(affiliate.user).select(fields).lean<PartyRow>(),
      users.findById(referredId).select(fields).lean<PartyRow>(),
    ]);
    if (!affiliateUser || !referredUser) return;

    const sessions = await this.connection
      .model<{ deviceId?: string | null; ip?: string | null }>('AuthSession')
      .find({ subjectType: SessionSubject.USER, subject: affiliate.user, lastUsedAt: { $gte: new Date(Date.now() - AFFILIATE_SIGNAL_WINDOW_MS) } })
      .select('deviceId ip')
      .lean();

    const party = (row: PartyRow): ReferralParty => ({ ...row, id: String(row._id) });
    const assessment = assessReferral(party(affiliateUser), party(referredUser), {
      sameDevice: Boolean(input.deviceId && sessions.some((session) => session.deviceId === input.deviceId)),
      sameIp: Boolean(input.ip && sessions.some((session) => session.ip === input.ip)),
    });
    if (assessment.review === 'rejected') return;

    let referral: AffiliateReferralDocument;
    try {
      referral = await this.model.create({
        referred: referredId,
        affiliate: affiliate._id,
        code: codeRow._id,
        via: input.via,
        terms: { rateBps: affiliate.rateBps, holdDays: affiliate.holdDays ?? program.holdDays },
        review: assessment.review,
        flags: assessment.flags,
      });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) return;
      throw error;
    }

    this.notifyService.affiliateReferral(referral._id, affiliate.user);
  }
}
