import { MediaKind } from '@academyos/enums';

export const ALLOWED_MIME_TYPES: Record<MediaKind, string[]> = {
  [MediaKind.IMAGE]: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'],
  [MediaKind.VIDEO]: ['video/mp4', 'video/webm', 'video/quicktime'],
  [MediaKind.AUDIO]: ['audio/mpeg', 'audio/mp4', 'audio/wav', 'audio/webm', 'audio/ogg'],
  [MediaKind.DOCUMENT]: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/plain',
  ],
};

const MB = 1024 * 1024;

export const MAX_FILE_SIZE_BYTES: Record<MediaKind, number> = {
  [MediaKind.IMAGE]: 10 * MB,
  [MediaKind.VIDEO]: 500 * MB,
  [MediaKind.AUDIO]: 50 * MB,
  [MediaKind.DOCUMENT]: 25 * MB,
};

export const MEDIA_UPLOAD_URL_TTL_SEC = 10 * 60;
export const MEDIA_PENDING_TTL_SEC = 60 * 60;

export const mediaKindFromMime = (mimetype: string): MediaKind | null => {
  for (const [kind, mimes] of Object.entries(ALLOWED_MIME_TYPES)) {
    if (mimes.includes(mimetype)) return kind as MediaKind;
  }
  return null;
};
