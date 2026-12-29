import {
  CrmActivityKind,
  CrmActivityOutcome,
  CrmContactSource,
  CrmDealStage,
} from '@academyos/constants';

export const CRM_OUTREACH_KINDS: readonly CrmActivityKind[] = ['call', 'whatsapp', 'email', 'sms', 'meeting'];

export const CRM_REACHED_OUTCOMES: readonly CrmActivityOutcome[] = ['connected', 'replied'];

export const CRM_ACTIVITY_BODY_MAX = 2000;
export const CRM_ACTIVITY_EDIT_WINDOW_MS = 24 * 60 * 60 * 1000;

export const CRM_TASK_TITLE_MAX = 160;
export const CRM_SALES_REQUEST_GAP_MS = 24 * 60 * 60 * 1000;
export const CRM_SALES_REQUEST_TOPICS = ['pricing', 'custom_plan', 'setup_help', 'other'] as const;
export type CrmSalesRequestTopic = (typeof CRM_SALES_REQUEST_TOPICS)[number];

export const CRM_STAGE_PROBABILITY: Readonly<Record<CrmDealStage, number>> = {
  new: 0.05,
  qualified: 0.15,
  trial_active: 0.35,
  proposal: 0.6,
  commit: 0.8,
};
export const CRM_COMMIT_HORIZON_DAYS = 14;

export const CRM_LOST_NOTE_MAX = 500;

export const CRM_INFLUENCE_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;

export const CRM_SLA_MINUTES: Readonly<Record<CrmContactSource, number>> = {
  sales_request: 15,
  contact_form: 30,
  signup: 4 * 60,
  manual: 24 * 60,
};

export const CRM_BUSINESS_HOURS = { days: [6, 0, 1, 2, 3, 4], startHour: 10, endHour: 18 } as const;

export const CRM_STALE_DAYS = 7;

export const CRM_SWEEP_LOOKBACK_MS = 3 * 24 * 60 * 60 * 1000;

export const CRM_TRIAL_URGENT_DAYS = 2;

export const CRM_PROBLEM_MAX = 300;
export const CRM_NAME_MAX = 120;

