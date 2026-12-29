import { Injectable, Logger } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { CRM_SALES_REQUEST_GAP_MS, CRM_SLA_MINUTES, type CrmSalesRequestTopic } from 'src/shared/constants';
import { cairoDay } from 'src/shared/utils/cairo-day.util';
import { CrmContact, CrmContactDocument } from '../schemas/crm-contact.schema';
import { CrmInbound, CrmInboundDocument } from '../schemas/crm-inbound.schema';
import { normalizeCrmEmail, normalizeCrmName, normalizeCrmPhone, slaDueAt } from '../utils/crm.util';
import { AssignContactService } from './assign-contact.service';
import { RouteContactService } from './route-contact.service';
import { CrmContactSource } from '@academyos/constants';

type UserRow = { _id: Types.ObjectId; fullname?: string; phone?: string | null; email?: string | null; internal?: boolean; deleted?: boolean; createdAt?: Date };
type AttributionRow = {
  heardFrom?: string | null;
  segment?: string | null;
  students?: string | null;
  referral?: string | null;
  last?: { campaign?: string | null; medium?: string | null } | null;
};
type ContactMessageRow = { _id: Types.ObjectId; name: string; email: string; phone: string; createdAt?: Date };

@Injectable()
export class CaptureContactService {
  private readonly logger = new Logger(CaptureContactService.name);

  constructor(
    @InjectModel(CrmContact.name) private readonly contactModel: Model<CrmContactDocument>,
    @InjectModel(CrmInbound.name) private readonly inboundModel: Model<CrmInboundDocument>,
    @InjectConnection() private readonly connection: Connection,
    private readonly routeContactService: RouteContactService,
    private readonly assignContactService: AssignContactService,
  ) {}

  async fromSignup(userId: string): Promise<void> {
    try {
      if (!Types.ObjectId.isValid(userId)) return;
      await this.ensureForUser(new Types.ObjectId(userId));
    } catch (error) {
      this.logger.warn(`عميل التسجيل ماتسجّلش (${userId}): ${(error as Error).message}`);
    }
  }

  async ensureForUser(userId: Types.ObjectId, now = new Date(), options: { historical?: boolean } = {}): Promise<CrmContactDocument | null> {
    const existing = await this.contactModel.findOne({ user: userId });
    if (existing) return existing;

    const user = await this.connection
      .collection('users')
      .findOne<UserRow>({ _id: userId }, { projection: { fullname: 1, phone: 1, email: 1, internal: 1, deleted: 1, createdAt: 1 } });
    if (!user || user.deleted) return null;

    const attribution = await this.connection.collection('marketing_signup_attributions').findOne<AttributionRow>({ user: userId });
    const phone = normalizeCrmPhone(user.phone);
    const email = normalizeCrmEmail(user.email);
    const internal = user.internal === true;

    const lead = await this.findLive(phone, email, { user: null });
    if (lead) {
      lead.user = userId;
      if (!lead.name) lead.name = normalizeCrmName(user.fullname);
      if (!lead.phone && phone) lead.phone = phone;
      if (!lead.email && email) lead.email = email;
      lead.internal = internal;
      this.fillAttribution(lead, attribution);
      lead.history.push({ at: now, by: null, field: 'user', from: null, to: String(userId), reason: 'سجّل حسابًا بنفس بيانات التواصل' });
      try {
        await lead.save();
        return lead;
      } catch (error) {
        if ((error as { code?: number }).code !== 11000) throw error;
        return this.contactModel.findOne({ user: userId });
      }
    }

    const createdAt = user.createdAt ?? now;
    const contact = await this.create(
      {
        user: userId,
        name: normalizeCrmName(user.fullname),
        phone: phone && !(await this.findLive(phone, null)) ? phone : null,
        email: email && !(await this.findLive(null, email)) ? email : null,
        source: 'signup',
        internal,
        createdAt,
        historical: options.historical === true,
      },
      attribution,
    );
    return contact ?? this.contactModel.findOne({ user: userId });
  }

  async fromContactMessage(message: ContactMessageRow, now = new Date()): Promise<boolean> {
    const ref = `contact_message:${String(message._id)}`;
    if (await this.inboundModel.exists({ ref })) return false;

    const phone = normalizeCrmPhone(message.phone);
    const email = normalizeCrmEmail(message.email);
    const at = message.createdAt ?? now;
    let contact = await this.findLive(phone, email);
    if (!contact) {
      contact = await this.create(
        { user: null, name: normalizeCrmName(message.name), phone, email, source: 'contact_form', internal: false, createdAt: at, contactMessage: message._id },
        null,
      );
      contact ??= await this.findLive(phone, email);
      if (!contact) return false;
    }
    return this.markWaiting(contact, { kind: 'contact_form', ref, topic: null, contactMessage: message._id, at });
  }

  async fromSalesRequest(userId: Types.ObjectId, topic: CrmSalesRequestTopic, now = new Date()): Promise<void> {
    const contact = await this.ensureForUser(userId, now);
    if (!contact || contact.internal) return;
    const recent = await this.inboundModel.exists({ contact: contact._id, kind: 'sales_request', at: { $gt: new Date(now.getTime() - CRM_SALES_REQUEST_GAP_MS) } });
    if (recent) return;
    await this.markWaiting(contact, { kind: 'sales_request', ref: `sales_request:${String(contact._id)}:${cairoDay(now)}`, topic, contactMessage: null, at: now });
  }

  private async create(
    data: {
      user: Types.ObjectId | null;
      name: string;
      phone: string | null;
      email: string | null;
      source: CrmContactSource;
      internal: boolean;
      createdAt: Date;
      contactMessage?: Types.ObjectId;
      historical?: boolean;
    },
    attribution: AttributionRow | null,
  ): Promise<CrmContactDocument | null> {
    const doc = new this.contactModel({
      user: data.user,
      name: data.name,
      phone: data.phone,
      email: data.email,
      source: data.source,
      internal: data.internal,
      sourceDetail: { contactMessage: data.contactMessage ?? null },
      createdAt: data.createdAt,
      slaDueAt: data.internal || data.historical ? null : slaDueAt(data.createdAt, CRM_SLA_MINUTES[data.source]),
    });
    this.fillAttribution(doc, attribution);
    try {
      await doc.save();
    } catch (error) {
      if ((error as { code?: number }).code === 11000) return null;
      throw error;
    }
    if (!data.internal && !data.historical) await this.route(doc);
    return doc;
  }

  private async route(contact: CrmContactDocument): Promise<void> {
    if (contact.owner) return;
    const owner = await this.routeContactService.execute();
    if (!owner) return;
    try {
      const updated = await this.assignContactService.execute(contact._id, owner, { by: null, reason: 'التوزيع التلقائي', onlyIfUnowned: true });
      contact.owner = updated.owner;
      contact.assignedAt = updated.assignedAt;
    } catch {
    }
  }

  private async markWaiting(
    contact: CrmContactDocument,
    inbound: { kind: 'contact_form' | 'sales_request'; ref: string; topic: CrmSalesRequestTopic | null; contactMessage: Types.ObjectId | null; at: Date },
  ): Promise<boolean> {
    try {
      await this.inboundModel.create({ contact: contact._id, ...inbound });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) return false;
      throw error;
    }
    await this.contactModel.updateOne(
      { _id: contact._id, waitingSince: null },
      { $set: { waitingSince: inbound.at, waitingDueAt: slaDueAt(inbound.at, CRM_SLA_MINUTES[inbound.kind]) } },
    );
    await this.route(contact);
    return true;
  }

  private async findLive(phone: string | null, email: string | null, extra: Record<string, unknown> = {}): Promise<CrmContactDocument | null> {
    const or: Record<string, string>[] = [];
    if (phone) or.push({ phone });
    if (email) or.push({ email });
    if (!or.length) return null;
    return this.contactModel.findOne({ $or: or, mergedInto: null, archived: false, ...extra });
  }

  fillAttribution(contact: CrmContactDocument, attribution: AttributionRow | null): void {
    if (!attribution) return;
    const detail = contact.sourceDetail ?? ({} as CrmContactDocument['sourceDetail']);
    detail.heardFrom ??= attribution.heardFrom ?? null;
    detail.campaign ??= attribution.last?.campaign ?? null;
    detail.medium ??= attribution.last?.medium ?? null;
    detail.referral ??= attribution.referral ?? null;
    contact.sourceDetail = detail;
    const qualification = contact.qualification ?? ({} as CrmContactDocument['qualification']);
    qualification.segment ??= attribution.segment ?? null;
    qualification.students ??= attribution.students ?? null;
    contact.qualification = qualification;
  }
}
