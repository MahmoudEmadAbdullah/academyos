export const SUPPORT_CHANNEL_KINDS = [
  'phone',
  'whatsapp',
  'email',
  'address',
  'facebook',
  'instagram',
  'tiktok',
  'youtube',
  'linkedin',
  'x',
  'telegram',
  'website',
] as const;

export type SupportChannelKind = (typeof SUPPORT_CHANNEL_KINDS)[number];

export const SUPPORT_CARD_KINDS: readonly SupportChannelKind[] = ['phone', 'whatsapp', 'email', 'address'];

export const CONTACT_MESSAGE_STATUSES = ['new', 'read', 'replied', 'archived'] as const;

export type ContactMessageStatus = (typeof CONTACT_MESSAGE_STATUSES)[number];

export const CONTACT_NOTE_MAX = 1000;
