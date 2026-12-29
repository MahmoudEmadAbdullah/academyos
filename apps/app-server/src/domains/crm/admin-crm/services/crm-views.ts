import { Types } from 'mongoose';
import { CRM_STAGE_PROBABILITY } from 'src/shared/constants';
import type { CrmDeal } from '../../crm/schemas/crm-deal.schema';
import type { CrmTask } from '../../crm/schemas/crm-task.schema';
import type { CrmActor } from '../utils/crm-actor.util';
import type { CrmPersonRef } from './present-crm-contacts.service';
import {
  CrmAttribution,
  CrmDealKind,
  CrmDealStage,
  CrmDealStatus,
  CrmLostReason,
  CrmTaskKind,
  CrmTaskStatus,
} from '@academyos/constants';

export interface CrmTaskView {
  id: string;
  contactId: string;
  dealId: string | null;
  kind: CrmTaskKind;
  title: string;
  dueAt: Date;
  status: CrmTaskStatus;
  overdue: boolean;
  assignee: CrmPersonRef;
}

export interface CrmDealView {
  id: string;
  contactId: string;
  platformId: string | null;
  kind: CrmDealKind;
  stage: CrmDealStage;
  stageEnteredAt: Date;
  status: CrmDealStatus;
  probability: number;
  targetPlan: string | null;
  amountMinor: number | null;
  expectedCloseAt: Date | null;
  owner: CrmPersonRef | null;
  closedAt: Date | null;
  wonAmountMinor: number | null;
  reversed: boolean;
  attribution: CrmAttribution | null;
  lostReason: CrmLostReason | null;
  lostNote: string | null;
  createdAt: Date | null;
}

type Row<T> = T & { _id: Types.ObjectId; createdAt?: Date };

const person = (id: Types.ObjectId | null | undefined, names: ReadonlyMap<string, string>): CrmPersonRef | null =>
  id ? { id: String(id), name: names.get(String(id)) ?? '' } : null;

export function presentTask(task: Row<CrmTask>, names: ReadonlyMap<string, string>, now: Date): CrmTaskView {
  return {
    id: String(task._id),
    contactId: String(task.contact),
    dealId: task.deal ? String(task.deal) : null,
    kind: task.kind,
    title: task.title,
    dueAt: task.dueAt,
    status: task.status,
    overdue: task.status === 'open' && task.dueAt <= now,
    assignee: person(task.assignee, names)!,
  };
}

export function presentDeal(deal: Row<CrmDeal>, names: ReadonlyMap<string, string>, actor: CrmActor): CrmDealView {
  return {
    id: String(deal._id),
    contactId: String(deal.contact),
    platformId: deal.platform ? String(deal.platform) : null,
    kind: deal.kind,
    stage: deal.stage,
    stageEnteredAt: deal.stageEnteredAt,
    status: deal.status,
    probability: deal.status === 'won' ? 1 : deal.status === 'lost' ? 0 : CRM_STAGE_PROBABILITY[deal.stage],
    targetPlan: deal.targetPlan ?? null,
    amountMinor: deal.amountMinor ?? null,
    expectedCloseAt: deal.expectedCloseAt ?? null,
    owner: person(deal.owner, names),
    closedAt: deal.closedAt ?? null,
    wonAmountMinor: actor.billing ? (deal.wonAmountMinor ?? null) : null,
    reversed: !!deal.reversedAt,
    attribution: deal.attribution ?? null,
    lostReason: deal.lostReason ?? null,
    lostNote: deal.lostNote ?? null,
    createdAt: deal.createdAt ?? null,
  };
}
