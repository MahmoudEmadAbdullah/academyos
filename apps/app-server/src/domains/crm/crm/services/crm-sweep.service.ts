import { Injectable, Logger } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { CRM_SWEEP_LOOKBACK_MS } from 'src/shared/constants';
import { CrmContact, CrmContactDocument } from '../schemas/crm-contact.schema';
import { CrmDeal, CrmDealDocument } from '../schemas/crm-deal.schema';
import { dealAttribution } from '../utils/crm.util';
import { CaptureContactService } from './capture-contact.service';
import { CrmDealKind } from '@academyos/constants';

type ConversionRow = {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  platform: Types.ObjectId | null;
  kind: 'first' | 'later';
  cashMinor: number;
  at: Date;
  reversedAt: Date | null;
};

export interface CrmSweepResult {
  contacts: number;
  enriched: number;
  inbound: number;
  won: number;
  reversed: number;
  breached: number;
}

const BATCH = 500;

@Injectable()
export class CrmSweepService {
  private readonly logger = new Logger(CrmSweepService.name);

  constructor(
    @InjectModel(CrmContact.name) private readonly contactModel: Model<CrmContactDocument>,
    @InjectModel(CrmDeal.name) private readonly dealModel: Model<CrmDealDocument>,
    @InjectConnection() private readonly connection: Connection,
    private readonly captureContactService: CaptureContactService,
  ) {}

  async execute(now = new Date()): Promise<CrmSweepResult> {
    const since = new Date(now.getTime() - CRM_SWEEP_LOOKBACK_MS);
    const step = async (name: string, run: () => Promise<number>): Promise<number> => {
      try {
        return await run();
      } catch (error) {
        this.logger.error(`crm-sweep · ${name}: ${(error as Error).message}`);
        return 0;
      }
    };
    return {
      contacts: await step('contacts', () => this.ensureContacts(since)),
      enriched: await step('attribution', () => this.enrich(since)),
      inbound: await step('contact messages', () => this.contactMessages(since, now)),
      won: await step('conversions', () => this.conversions(since)),
      reversed: await step('reversals', () => this.reversals(since)),
      breached: await step('sla', () => this.breaches(now)),
    };
  }

  async ensureContacts(since: Date | null): Promise<number> {
    const users = this.connection.collection('users');
    const filter: Record<string, unknown> = { deleted: { $ne: true } };
    if (since) filter.createdAt = { $gte: since };
    let created = 0;
    let after: Types.ObjectId | null = null;
    for (;;) {
      const page = await users
        .find(after ? { ...filter, _id: { $gt: after } } : filter, { projection: { _id: 1 } })
        .sort({ _id: 1 })
        .limit(BATCH)
        .toArray();
      if (!page.length) return created;
      after = page[page.length - 1]._id as Types.ObjectId;
      const ids = page.map((row) => row._id as Types.ObjectId);
      const known = new Set((await this.contactModel.find({ user: { $in: ids } }).select('user').lean()).map((row) => String(row.user)));
      for (const id of ids) {
        if (known.has(String(id))) continue;
        if (await this.captureContactService.ensureForUser(id, new Date(), { historical: !since })) created++;
      }
    }
  }

  private async enrich(since: Date): Promise<number> {
    const contacts = await this.contactModel
      .find({ createdAt: { $gte: since }, user: { $ne: null }, 'sourceDetail.heardFrom': null, 'sourceDetail.campaign': null })
      .limit(BATCH);
    if (!contacts.length) return 0;
    const rows = await this.connection
      .collection('marketing_signup_attributions')
      .find({ user: { $in: contacts.map((contact) => contact.user) } })
      .toArray();
    const byUser = new Map(rows.map((row) => [String(row.user), row]));
    let count = 0;
    for (const contact of contacts) {
      const row = byUser.get(String(contact.user));
      if (!row || (!row.heardFrom && !row.last?.campaign && !row.segment && !row.students)) continue;
      this.captureContactService.fillAttribution(contact, row as never);
      await contact.save();
      count++;
    }
    return count;
  }

  private async contactMessages(since: Date, now: Date): Promise<number> {
    const messages = await this.connection
      .collection('contact_messages')
      .find({ createdAt: { $gte: since } }, { projection: { name: 1, email: 1, phone: 1, createdAt: 1 } })
      .sort({ createdAt: 1 })
      .limit(BATCH)
      .toArray();
    let count = 0;
    for (const message of messages) {
      if (await this.captureContactService.fromContactMessage(message as never, now)) count++;
    }
    return count;
  }

  private async conversions(since: Date): Promise<number> {
    const rows = await this.connection
      .collection('marketing_conversions')
      .find<ConversionRow>({ at: { $gte: since }, reversedAt: null })
      .sort({ at: 1 })
      .toArray();
    if (!rows.length) return 0;
    const done = new Set((await this.dealModel.find({ wonConversion: { $in: rows.map((row) => row._id) } }).select('wonConversion').lean()).map((row) => String(row.wonConversion)));

    let won = 0;
    for (const conversion of rows) {
      if (done.has(String(conversion._id))) continue;
      try {
        if (await this.closeWon(conversion)) won++;
      } catch (error) {
        if ((error as { code?: number }).code !== 11000) this.logger.error(`دفعة ${String(conversion._id)} ماتقفلتش صفقة: ${(error as Error).message}`);
      }
    }
    return won;
  }

  private async closeWon(conversion: ConversionRow): Promise<boolean> {
    const contact = await this.captureContactService.ensureForUser(conversion.user);
    if (!contact || contact.internal) return false;

    const kinds: CrmDealKind[] = conversion.kind === 'first' ? ['new', 'winback'] : ['renewal', 'upgrade', 'winback', 'new'];
    const open = await this.dealModel.find({ contact: contact._id, status: 'open', kind: { $in: kinds } }).lean();
    const deal =
      open.find((row) => conversion.platform && String(row.platform) === String(conversion.platform)) ??
      [...open].filter((row) => !row.platform).sort((a, b) => kinds.indexOf(a.kind) - kinds.indexOf(b.kind))[0] ??
      null;
    const attribution = dealAttribution(contact.source, contact.lastReachedAt ?? null, conversion.at);
    const won = {
      status: 'won' as const,
      closedAt: conversion.at,
      wonConversion: conversion._id,
      wonAmountMinor: conversion.cashMinor,
      attribution,
    };

    if (deal) {
      const result = await this.dealModel.updateOne(
        { _id: deal._id, status: 'open' },
        { $set: { ...won, platform: deal.platform ?? conversion.platform } },
      );
      return result.modifiedCount === 1;
    }
    if (attribution === 'none') return false;
    await this.dealModel.create({
      ...won,
      contact: contact._id,
      platform: conversion.platform,
      kind: conversion.kind === 'first' ? 'new' : 'renewal',
      stage: 'commit',
      stageEnteredAt: conversion.at,
      owner: contact.owner,
      createdBy: null,
      amountMinor: conversion.cashMinor,
    });
    return true;
  }

  private async reversals(since: Date): Promise<number> {
    const rows = await this.connection
      .collection('marketing_conversions')
      .find({ reversedAt: { $gte: since } }, { projection: { _id: 1, reversedAt: 1 } })
      .toArray();
    let count = 0;
    for (const row of rows) {
      const result = await this.dealModel.updateOne({ wonConversion: row._id, reversedAt: null }, { $set: { reversedAt: row.reversedAt } });
      count += result.modifiedCount;
    }
    return count;
  }

  private async breaches(now: Date): Promise<number> {
    const result = await this.contactModel.updateMany(
      { slaDueAt: { $lte: now }, firstTouchAt: null, slaBreachedAt: null, archived: false, mergedInto: null, internal: false },
      { $set: { slaBreachedAt: now } },
    );
    return result.modifiedCount;
  }
}
