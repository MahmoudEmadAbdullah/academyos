export const COMMUNITY_POST_KINDS = ['question', 'discussion', 'announcement', 'feature'] as const;

export type CommunityPostKind = (typeof COMMUNITY_POST_KINDS)[number];

export const COMMUNITY_STATUSES = ['pending', 'published', 'review', 'rejected', 'hidden', 'removed'] as const;

export type CommunityStatus = (typeof COMMUNITY_STATUSES)[number];

export const COMMUNITY_TARGET_TYPES = ['post', 'answer', 'comment'] as const;

export type CommunityTargetType = (typeof COMMUNITY_TARGET_TYPES)[number];

export const COMMUNITY_REASON_CODES = ['abuse', 'spam', 'sensitive', 'off_topic', 'duplicate', 'unclear'] as const;

export type CommunityReasonCode = (typeof COMMUNITY_REASON_CODES)[number];

export const COMMUNITY_REPORT_REASONS = ['abuse', 'spam', 'sensitive', 'off_topic', 'other'] as const;

export type CommunityReportReason = (typeof COMMUNITY_REPORT_REASONS)[number];

export const COMMUNITY_FEATURE_STATUSES = ['open', 'planned', 'in_progress', 'shipped', 'declined'] as const;

export type CommunityFeatureStatus = (typeof COMMUNITY_FEATURE_STATUSES)[number];

export const COMMUNITY_SORTS = ['active', 'newest', 'top', 'unanswered'] as const;

export type CommunitySort = (typeof COMMUNITY_SORTS)[number];

export const COMMUNITY_LIMITS = {
  title: { min: 8, max: 150 },
  body: { min: 20, max: 10000 },
  answer: { min: 2, max: 5000 },
  comment: { min: 2, max: 600 },
  tags: 3,
  displayName: { min: 2, max: 40 },
  reportNote: 500,
  adminNote: 500,
  search: 100,
  pageSize: 20,
  pageMax: 30,
  commentsPerAnswer: 30,
  edits: 10,
  categoryName: 60,
  categoryDescription: 200,
  tagName: 40,
} as const;

export const COMMUNITY_BAN_DURATIONS = ['day', 'week', 'month', 'permanent'] as const;

export type CommunityBanDuration = (typeof COMMUNITY_BAN_DURATIONS)[number];

export const COMMUNITY_PROFILE_LIMITS = { headline: 90, bio: 700, links: 4, editsPerDay: 10 } as const;

export const COMMUNITY_LINK_KINDS = ['website', 'linkedin', 'facebook', 'instagram', 'youtube', 'x', 'tiktok'] as const;

export type CommunityLinkKind = (typeof COMMUNITY_LINK_KINDS)[number];

export const COMMUNITY_PATH = '/community';

export const COMMUNITY_QUEUE_BUCKETS = ['all', 'reported', 'review', 'stuck'] as const;
