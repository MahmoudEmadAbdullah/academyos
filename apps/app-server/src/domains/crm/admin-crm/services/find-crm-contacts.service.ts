import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { cairoRangeFilter } from 'src/shared/utils/cairo-day.util';
import { arabicToEnglishNumbers } from 'src/shared/utils/phone.util';
import { CrmContact, CrmContactDocument } from '../../crm/schemas/crm-contact.schema';
import { contactScope, type CrmActor } from '../utils/crm-actor.util';
import { PresentCrmContactsService, type ContactLean, type CrmContactRow } from './present-crm-contacts.service';
import { CRM_CONTACT_SOURCES, CRM_CONTACT_VIEWS, CrmContactSource } from '@academyos/constants';

export type CrmContactView = (typeof CRM_CONTACT_VIEWS)[number];
export const CRM_CONTACT_SORTS = ['newest', 'next_task', 'sla'] as const;
export type CrmContactSort = (typeof CRM_CONTACT_SORTS)[number];

export interface FindCrmContactsInput {
  view?: string | null;
  owner?: string | null;
  source?: string | null;
  search?: string | null;
  from?: string | null;
  to?: string | null;
  sort?: string | null;
  page?: number | null;
  limit?: number | null;
}

export interface CrmContactsPage {
  rows: CrmContactRow[];
  total: number;
  page: number;
  limit: number;
  counts: Record<'mine' | 'pool' | 'waiting' | 'overdue', number>;
}

const LIVE = { mergedInto: null, internal: false };
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

@Injectable()
export class FindCrmContactsService {
  constructor(
    @InjectModel(CrmContact.name) private readonly contactModel: Model<CrmContactDocument>,
    private readonly presentCrmContactsService: PresentCrmContactsService,
  ) {}

  async execute(actor: CrmActor, input: FindCrmContactsInput, now = new Date()): Promise<CrmContactsPage> {
    const view: CrmContactView = (CRM_CONTACT_VIEWS as readonly string[]).includes(input.view ?? '') ? (input.view as CrmContactView) : actor.all ? 'all' : 'mine';
    const page = Math.max(1, Math.floor(Number(input.page) || 1));
    const limit = Math.min(100, Math.max(1, Math.floor(Number(input.limit) || 25)));

    const and: Record<string, unknown>[] = [contactScope(actor), this.viewFilter(view, actor, now), this.searchFilter(input.search) ?? {}].filter(
      (part) => Object.keys(part).length,
    );
    const filter: Record<string, unknown> = { ...LIVE, archived: view === 'archived' };
    if (and.length) filter.$and = and;
    if (actor.all && input.owner && Types.ObjectId.isValid(input.owner)) filter.owner = new Types.ObjectId(input.owner);
    if (input.source && (CRM_CONTACT_SOURCES as readonly string[]).includes(input.source)) filter.source = input.source as CrmContactSource;
    const created = cairoRangeFilter(input.from, input.to);
    if (created) filter.createdAt = created;

    const sort: Record<string, 1 | -1> =
      input.sort === 'next_task' ? { nextTaskAt: 1, _id: -1 } : input.sort === 'sla' ? { slaDueAt: 1, _id: -1 } : { createdAt: -1, _id: -1 };

    const [rows, total, counts] = await Promise.all([
      this.contactModel.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean<ContactLean[]>(),
      this.contactModel.countDocuments(filter),
      this.counts(actor, now),
    ]);
    return { rows: await this.presentCrmContactsService.execute(rows, now), total, page, limit, counts };
  }

  async counts(actor: CrmActor, now = new Date()): Promise<CrmContactsPage['counts']> {
    const count = (view: CrmContactView) =>
      this.contactModel.countDocuments({ ...LIVE, archived: false, $and: [contactScope(actor), this.viewFilter(view, actor, now)] });
    const [mine, pool, waiting, overdue] = await Promise.all([count('mine'), count('pool'), count('waiting'), count('overdue')]);
    return { mine, pool, waiting, overdue };
  }

  private viewFilter(view: CrmContactView, actor: CrmActor, now: Date): Record<string, unknown> {
    switch (view) {
      case 'mine':
        return { owner: actor.id };
      case 'pool':
        return { owner: null };
      case 'waiting':
        return { waitingSince: { $ne: null } };
      case 'overdue':
        return { $or: [{ firstTouchAt: null, slaDueAt: { $lte: now } }, { waitingSince: { $ne: null }, waitingDueAt: { $lte: now } }] };
      default:
        return {};
    }
  }

  private searchFilter(raw: string | null | undefined): Record<string, unknown> | null {
    const text = String(raw ?? '').trim().slice(0, 80);
    if (!text) return null;
    const pattern = new RegExp(escape(text), 'i');
    const digits = arabicToEnglishNumbers(text).replace(/\D/g, '').replace(/^0+/, '');
    const or: Record<string, unknown>[] = [{ name: pattern }, { email: pattern }];
    if (digits.length >= 4) or.push({ phone: new RegExp(escape(digits)) });
    return { $or: or };
  }
}
