export const HEARD_FROM_OPTIONS = [
  'colleague',
  'student_or_parent',
  'whatsapp_telegram_group',
  'facebook',
  'instagram',
  'tiktok',
  'youtube',
  'google_search',
  'ad',
  'event',
  'affiliate',
  'other',
] as const;

export type HeardFrom = (typeof HEARD_FROM_OPTIONS)[number];

export const CUSTOMER_SEGMENTS = ['independent_teacher', 'center', 'academy', 'school', 'trainer', 'other'] as const;

export type CustomerSegment = (typeof CUSTOMER_SEGMENTS)[number];

export const STUDENT_BANDS = ['lt_50', '50_200', '200_1000', 'gt_1000'] as const;

export type StudentBand = (typeof STUDENT_BANDS)[number];

export const MARKETING_AD_ID_KEYS = ['fbclid', 'gclid', 'gbraid', 'wbraid', 'ttclid', 'msclkid', 'sccid', 'twclid'] as const;

export const MARKETING_ATTRIBUTION_COOKIE = 'academyos_attr';

export const MARKETING_CLICK_COOKIE = 'academyos_click';

export const MARKETING_CODE_PATTERN = /^[a-z0-9]{3,24}$/;

export const MARKETING_SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])?$/;

export const MARKETING_CAMPAIGN_STATUSES = ['active', 'ended', 'archived'] as const;

export type MarketingCampaignStatus = (typeof MARKETING_CAMPAIGN_STATUSES)[number];

export const MARKETING_LINK_STATUSES = ['active', 'paused', 'archived'] as const;

export type MarketingLinkStatus = (typeof MARKETING_LINK_STATUSES)[number];

export const MARKETING_ITEM_STATUSES = ['active', 'archived'] as const;

export type MarketingItemStatus = (typeof MARKETING_ITEM_STATUSES)[number];

export const MARKETING_SHELVES = ['content', 'audience'] as const;

export type MarketingShelf = (typeof MARKETING_SHELVES)[number];

export const ATTRIBUTION_MODELS = ['last', 'first'] as const;

export type AttributionModel = (typeof ATTRIBUTION_MODELS)[number];

export const MARKETING_DIMENSIONS = ['source', 'medium', 'campaign', 'content', 'audience', 'link', 'heard_from', 'segment', 'students', 'page', 'client'] as const;

export type MarketingDimension = (typeof MARKETING_DIMENSIONS)[number];
