"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useFetch } from "@/hooks/core/use-fetch";

import ADD_CRM_REP from "../_graphql/add-crm-rep";
import ASSIGN_CRM_CONTACTS from "../_graphql/assign-crm-contacts";
import CANCEL_CRM_TASK from "../_graphql/cancel-crm-task";
import CLAIM_CRM_CONTACT from "../_graphql/claim-crm-contact";
import COMPLETE_CRM_TASK from "../_graphql/complete-crm-task";
import CREATE_CRM_CONTACT from "../_graphql/create-crm-contact";
import CREATE_CRM_DEAL from "../_graphql/create-crm-deal";
import CREATE_CRM_TASK from "../_graphql/create-crm-task";
import CRM_CONTACT from "../_graphql/crm-contact";
import CRM_CONTACTS from "../_graphql/crm-contacts";
import CRM_MY_DAY from "../_graphql/crm-my-day";
import CRM_PIPELINE from "../_graphql/crm-pipeline";
import CRM_REP_CANDIDATES from "../_graphql/crm-rep-candidates";
import CRM_REPORT from "../_graphql/crm-report";
import CRM_TEAM from "../_graphql/crm-team";
import EDIT_CRM_ACTIVITY from "../_graphql/edit-crm-activity";
import LOG_CRM_ACTIVITY from "../_graphql/log-crm-activity";
import LOSE_CRM_DEAL from "../_graphql/lose-crm-deal";
import MERGE_CRM_CONTACTS from "../_graphql/merge-crm-contacts";
import MOVE_CRM_DEAL from "../_graphql/move-crm-deal";
import RESCHEDULE_CRM_TASK from "../_graphql/reschedule-crm-task";
import SET_CRM_CONTACT_ARCHIVED from "../_graphql/set-crm-contact-archived";
import UPDATE_CRM_CONTACT from "../_graphql/update-crm-contact";
import UPDATE_CRM_DEAL from "../_graphql/update-crm-deal";
import UPDATE_CRM_REP from "../_graphql/update-crm-rep";
import type {
  CrmAttribution,
  CrmDealStatus,
  CrmInboundKind,
  CrmLifecycle,
  CrmTaskStatus,
} from "@academyos/constants";
import {
  CRM_ACTIVITY_KINDS as ACTIVITY_KINDS,
  CRM_ACTIVITY_OUTCOMES as ACTIVITY_OUTCOMES,
  CRM_CONTACT_SOURCES as CONTACT_SOURCES,
  CRM_CONTACT_VIEWS as CONTACT_VIEWS,
  CRM_DEAL_KINDS as DEAL_KINDS,
  CRM_DEAL_STAGES as DEAL_STAGES,
  CRM_LOST_REASONS as LOST_REASONS,
  CRM_TASK_KINDS as TASK_KINDS,
} from "@academyos/constants";

export { CUSTOMER_SEGMENTS as SEGMENTS, STUDENT_BANDS } from "@academyos/constants";

export {
  ACTIVITY_KINDS,
  ACTIVITY_OUTCOMES,
  CONTACT_SOURCES,
  CONTACT_VIEWS,
  DEAL_KINDS,
  DEAL_STAGES,
  LOST_REASONS,
  TASK_KINDS,
};

export type ContactSource = (typeof CONTACT_SOURCES)[number];
export type Lifecycle = CrmLifecycle;
export type ContactView = (typeof CONTACT_VIEWS)[number];
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];
export type ActivityOutcome = (typeof ACTIVITY_OUTCOMES)[number];
export const OUTCOMES_BY_KIND: Record<Exclude<ActivityKind, "note">, ActivityOutcome[]> = {
  call: ["connected", "no_answer", "busy", "voicemail", "wrong_number"],
  whatsapp: ["sent", "replied", "wrong_number"],
  email: ["sent", "replied"],
  sms: ["sent", "replied", "wrong_number"],
  meeting: ["connected", "no_answer"],
};
export type TaskKind = (typeof TASK_KINDS)[number];
export type DealKind = (typeof DEAL_KINDS)[number];
export type DealStage = (typeof DEAL_STAGES)[number];
export type LostReason = (typeof LOST_REASONS)[number];
export const CRM_LIMITS = { body: 2000, problem: 300, lostNote: 500, taskTitle: 160, assignBatch: 100, notes: 2000 } as const;
export const CONTACTS_PAGE_SIZE = 25;

export type Person = { id: string; name: string };

export type Contact = {
  id: string;
  userId: string | null;
  name: string;
  phone: string | null;
  email: string | null;
  source: ContactSource;
  owner: Person | null;
  assignedAt: string | null;
  lifecycle: Lifecycle;
  daysLeft: number | null;
  planName: string | null;
  platformsCount: number;
  firstTouchAt: string | null;
  lastTouchAt: string | null;
  nextTaskAt: string | null;
  slaDueAt: string | null;
  slaOverdue: boolean;
  waitingSince: string | null;
  waitingDueAt: string | null;
  openDeal: { id: string; kind: DealKind; stage: DealStage; amountMinor: number | null } | null;
  archived: boolean;
  createdAt: string | null;
};

export type Task = {
  id: string;
  contactId: string;
  dealId: string | null;
  kind: TaskKind;
  title: string;
  dueAt: string;
  status: CrmTaskStatus;
  overdue: boolean;
  assignee: Person;
};

export type Deal = {
  id: string;
  contactId: string;
  platformId: string | null;
  kind: DealKind;
  stage: DealStage;
  stageEnteredAt: string;
  status: CrmDealStatus;
  probability: number;
  targetPlan: string | null;
  amountMinor: number | null;
  expectedCloseAt: string | null;
  owner: Person | null;
  closedAt: string | null;
  wonAmountMinor: number | null;
  reversed: boolean;
  attribution: CrmAttribution | null;
  lostReason: LostReason | null;
  lostNote: string | null;
  createdAt: string | null;
};

export type Activity = {
  id: string;
  kind: ActivityKind;
  outcome: ActivityOutcome | null;
  body: string;
  at: string;
  actor: Person;
  edited: boolean;
  editable: boolean;
  dealId: string | null;
};

export type ContactDetail = {
  contact: Contact;
  qualification: { segment: string | null; students: string | null; problem: string | null; decisionMaker: boolean | null };
  notes: string;
  sourceDetail: { heardFrom: string | null; campaign: string | null; medium: string | null; referral: string | null };
  history: { at: string; by: Person | null; field: string; from: string | null; to: string | null; reason: string | null }[];
  account: { createdAt: string | null; lastSeen: string | null; phoneVerified: boolean; emailVerified: boolean } | null;
  platforms: {
    id: string;
    name: string;
    subdomain: string;
    status: string;
    createdAt: string | null;
    stage: string | null;
    coursesPublished: number | null;
    studentsTotal: number | null;
    subscription: { planName: string | null; state: "paid" | "trial" | "expired"; daysLeft: number; endsAt: string; autoRenew: boolean } | null;
  }[];
  payments: { at: string; kind: string; cashMinor: number | null; platformId: string | null; reversed: boolean }[];
  inbounds: { kind: CrmInboundKind; topic: string | null; at: string }[];
  activities: Activity[];
  tasks: Task[];
  deals: Deal[];
};

export type ContactCounts = { mine: number; pool: number; waiting: number; overdue: number };
export type MyDay = {
  urgent: Contact[];
  tasks: { task: Task; contact: Contact }[];
  closingTrials: Contact[];
  untouched: Contact[];
  stats: { activitiesToday: number; reachedToday: number; openDeals: number; wonThisMonth: number; wonCashThisMonthMinor: number | null; pool: number };
};
export type PipelineColumn = {
  stage: DealStage;
  probability: number;
  count: number;
  amountMinor: number;
  weightedMinor: number;
  deals: (Deal & { contactName: string; stale: boolean })[];
};
export type Funnel = {
  contacts: number;
  assigned: number;
  touched: number;
  withinSla: number;
  reached: number;
  paid: number;
  firstTouchMedianMinutes: number | null;
  slaRate: number | null;
  reachRate: number | null;
  paidRate: number | null;
};
export type Report = {
  from: string;
  to: string;
  minSample: number;
  funnel: Funnel;
  bySource: { source: ContactSource; funnel: Funnel }[];
  activities: { kind: ActivityKind; count: number; reached: number }[];
  deals: {
    won: number;
    lost: number;
    winRate: number | null;
    wonCashMinor: number | null;
    sourcedCashMinor: number | null;
    influencedCashMinor: number | null;
    lostByReason: { reason: LostReason; count: number }[];
    openCount: number;
    openAmountMinor: number;
    openWeightedMinor: number;
  };
  reps: { userId: string; name: string; funnel: Funnel; activities: number; won: number; lost: number; winRate: number | null; wonCashMinor: number | null }[];
};
export type Rep = {
  id: string;
  userId: string;
  name: string;
  email: string | null;
  active: boolean;
  weight: number;
  dailyCapacity: number | null;
  awayUntil: string | null;
  away: boolean;
  openContacts: number;
  assignedToday: number;
  overdueContacts: number;
  overdueTasks: number;
};
export type Team = {
  settings: {
    autoAssign: boolean;
    activeReps: number;
    businessHours: { days: number[]; startHour: number; endHour: number };
    slaMinutes: Record<ContactSource, number>;
  };
  reps: Rep[];
};

export type NextTaskInput = { kind: TaskKind; dueAt: string; title?: string | null; dealId?: string | null };

const KEY = ["crm"] as const;

export function useCrmMyDay() {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...KEY, "my-day"],
    refetchInterval: 60_000,
    queryFn: () => fetchQuery<{ crmMyDay: { data: MyDay } }>({ query: CRM_MY_DAY }).then((data) => data.crmMyDay.data),
  });
}

export type ContactsFilter = { view: ContactView; search: string; source: ContactSource | null; owner: string | null; sort: "newest" | "next_task" | "sla"; page: number };

export function useCrmContacts(filter: ContactsFilter) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...KEY, "contacts", filter],
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ crmContacts: { data: { rows: Contact[]; total: number; page: number; limit: number; counts: ContactCounts } } }>({
        query: CRM_CONTACTS,
        variables: {
          input: {
            view: filter.view,
            search: filter.search || null,
            source: filter.source,
            owner: filter.owner,
            sort: filter.sort,
            page: filter.page,
            limit: CONTACTS_PAGE_SIZE,
          },
        },
      }).then((data) => data.crmContacts.data),
  });
}

export function useCrmContact(id: string) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...KEY, "contact", id],
    queryFn: () => fetchQuery<{ crmContact: { data: ContactDetail } }>({ query: CRM_CONTACT, variables: { id } }).then((data) => data.crmContact.data),
  });
}

export function useCrmPipeline(input: { owner: string | null; kind: DealKind | null }) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...KEY, "pipeline", input],
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ crmPipeline: { data: PipelineColumn[] } }>({ query: CRM_PIPELINE, variables: { input } }).then((data) => data.crmPipeline.data),
  });
}

export function useCrmReport(range: { from: string | null; to: string | null }) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...KEY, "report", range],
    placeholderData: keepPreviousData,
    queryFn: () => fetchQuery<{ crmReport: { data: Report } }>({ query: CRM_REPORT, variables: { input: range } }).then((data) => data.crmReport.data),
  });
}

export function useCrmTeam(enabled = true) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...KEY, "team"],
    enabled,
    queryFn: () => fetchQuery<{ crmTeam: { data: Team } }>({ query: CRM_TEAM }).then((data) => data.crmTeam.data),
  });
}

export function useCrmRepCandidates(enabled: boolean) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: [...KEY, "candidates"],
    enabled,
    queryFn: () =>
      fetchQuery<{ crmRepCandidates: { data: { userId: string; name: string; email: string | null }[] } }>({ query: CRM_REP_CANDIDATES }).then(
        (data) => data.crmRepCandidates.data,
      ),
  });
}

function useAction<V extends Record<string, unknown>, R = { success: boolean; message: string }>(query: string, name: string) {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: V) => fetchQuery<Record<string, R>>({ query, variables }).then((data) => data[name]),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

export const useCreateCrmContact = () =>
  useAction<{ input: { name: string; phone?: string | null; email?: string | null; notes?: string | null } }, { id: string }>(CREATE_CRM_CONTACT, "createCrmContact");
export const useUpdateCrmContact = () =>
  useAction<{
    id: string;
    input: Partial<{ name: string; phone: string | null; email: string | null; notes: string; segment: string | null; students: string | null; problem: string | null; decisionMaker: boolean | null }>;
  }>(UPDATE_CRM_CONTACT, "updateCrmContact");
export const useSetCrmContactArchived = () => useAction<{ id: string; archived: boolean }>(SET_CRM_CONTACT_ARCHIVED, "setCrmContactArchived");
export const useMergeCrmContacts = () => useAction<{ source: string; target: string }>(MERGE_CRM_CONTACTS, "mergeCrmContacts");
export const useAssignCrmContacts = () =>
  useAction<{ input: { contactIds: string[]; owner: string | null } }, { message: string; data: { assigned: number; conflicted: number } }>(
    ASSIGN_CRM_CONTACTS,
    "assignCrmContacts",
  );
export const useClaimCrmContact = () => useAction<{ id: string }>(CLAIM_CRM_CONTACT, "claimCrmContact");
export const useLogCrmActivity = () =>
  useAction<{
    input: { contactId: string; kind: ActivityKind; outcome?: ActivityOutcome | null; body?: string | null; dealId?: string | null; completeTaskId?: string | null; nextTask?: NextTaskInput | null };
  }>(LOG_CRM_ACTIVITY, "logCrmActivity");
export const useEditCrmActivity = () => useAction<{ id: string; body: string }>(EDIT_CRM_ACTIVITY, "editCrmActivity");
export const useCreateCrmTask = () => useAction<{ input: NextTaskInput & { contactId: string } }>(CREATE_CRM_TASK, "createCrmTask");
export const useCompleteCrmTask = () => useAction<{ id: string }>(COMPLETE_CRM_TASK, "completeCrmTask");
export const useRescheduleCrmTask = () => useAction<{ id: string; dueAt: string }>(RESCHEDULE_CRM_TASK, "rescheduleCrmTask");
export const useCancelCrmTask = () => useAction<{ id: string }>(CANCEL_CRM_TASK, "cancelCrmTask");
export type SaveDealInput = { targetPlan?: string | null; amountMinor?: number | null; expectedCloseAt?: string | null; platformId?: string | null };
export const useCreateCrmDeal = () =>
  useAction<{ input: SaveDealInput & { contactId: string; kind: DealKind; nextTask?: NextTaskInput | null } }>(CREATE_CRM_DEAL, "createCrmDeal");
export const useUpdateCrmDeal = () => useAction<{ id: string; input: SaveDealInput }>(UPDATE_CRM_DEAL, "updateCrmDeal");
export const useMoveCrmDeal = () => useAction<{ id: string; stage: DealStage }>(MOVE_CRM_DEAL, "moveCrmDeal");
export const useLoseCrmDeal = () => useAction<{ id: string; input: { reason: LostReason; note?: string | null } }>(LOSE_CRM_DEAL, "loseCrmDeal");
export type SaveRepInput = { active?: boolean; weight?: number; dailyCapacity?: number | null; awayUntil?: string | null };
export const useAddCrmRep = () => useAction<{ userId: string; input?: SaveRepInput }>(ADD_CRM_REP, "addCrmRep");
export const useUpdateCrmRep = () => useAction<{ id: string; input: SaveRepInput }>(UPDATE_CRM_REP, "updateCrmRep");

export function presetDue(preset: "in4h" | "tomorrow" | "in3days" | "nextWeek", now = new Date()): Date {
  const at = new Date(now);
  if (preset === "in4h") return new Date(now.getTime() + 4 * 60 * 60 * 1000);
  at.setDate(at.getDate() + (preset === "tomorrow" ? 1 : preset === "in3days" ? 3 : 7));
  at.setHours(10, 0, 0, 0);
  return at;
}

export function toLocalInput(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
