export const CRM_CONTACT_SOURCES = ['signup', 'contact_form', 'sales_request', 'manual'] as const;

export type CrmContactSource = (typeof CRM_CONTACT_SOURCES)[number];

export const CRM_LIFECYCLES = ['lead', 'signed_up', 'trial', 'customer', 'expired'] as const;

export type CrmLifecycle = (typeof CRM_LIFECYCLES)[number];

export const CRM_ACTIVITY_KINDS = ['call', 'whatsapp', 'email', 'sms', 'meeting', 'note'] as const;

export type CrmActivityKind = (typeof CRM_ACTIVITY_KINDS)[number];

export const CRM_ACTIVITY_OUTCOMES = ['connected', 'no_answer', 'busy', 'wrong_number', 'voicemail', 'replied', 'sent'] as const;

export type CrmActivityOutcome = (typeof CRM_ACTIVITY_OUTCOMES)[number];

export const CRM_TASK_KINDS = ['call', 'whatsapp', 'email', 'meeting', 'follow_up', 'demo'] as const;

export type CrmTaskKind = (typeof CRM_TASK_KINDS)[number];

export const CRM_TASK_STATUSES = ['open', 'done', 'cancelled'] as const;

export type CrmTaskStatus = (typeof CRM_TASK_STATUSES)[number];

export const CRM_INBOUND_KINDS = ['contact_form', 'sales_request'] as const;

export type CrmInboundKind = (typeof CRM_INBOUND_KINDS)[number];

export const CRM_DEAL_KINDS = ['new', 'upgrade', 'renewal', 'winback'] as const;

export type CrmDealKind = (typeof CRM_DEAL_KINDS)[number];

export const CRM_DEAL_STAGES = ['new', 'qualified', 'trial_active', 'proposal', 'commit'] as const;

export type CrmDealStage = (typeof CRM_DEAL_STAGES)[number];

export const CRM_DEAL_STATUSES = ['open', 'won', 'lost'] as const;

export type CrmDealStatus = (typeof CRM_DEAL_STATUSES)[number];

export const CRM_LOST_REASONS = ['price', 'competitor', 'missing_feature', 'not_now', 'indecision', 'not_fit', 'no_response', 'bad_data'] as const;

export type CrmLostReason = (typeof CRM_LOST_REASONS)[number];

export const CRM_ATTRIBUTIONS = ['sourced', 'influenced', 'none'] as const;

export type CrmAttribution = (typeof CRM_ATTRIBUTIONS)[number];

export const CRM_CONTACT_VIEWS = ['mine', 'pool', 'waiting', 'overdue', 'all', 'archived'] as const;
