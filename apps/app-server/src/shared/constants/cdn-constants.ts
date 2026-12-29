export const SITE_BLOG_IMAGE_DIRECTORY = 'site/blog';

export const themeCoverDirectory = (themeId: string): string => `themes/${themeId}/cover`;

export const topUpProofDirectory = (userId: string): string => `users/${userId}/topup-proofs`;

export const paperScanDirectory = (platformId: string, examId: string): string => `platforms/${platformId}/paper-scans/${examId}`;
export const paperCropDirectory = (platformId: string, examId: string): string => `platforms/${platformId}/paper-crops/${examId}`;

export const questionImportDirectory = (platformId: string, bankId: string): string =>
  `platforms/${platformId}/question-imports/${bankId}`;

export const PAYMENT_PROOF_URL_TTL_SEC = 10 * 60;

export const DEFAULT_USER_AVATAR = '1727086271520-274630372.webp';

export const userAvatarDirectory = (userId: string): string => `users/${userId}/avatar`;

export const IMAGE_VARIANT_WIDTHS = [320, 768, 1600] as const;
export const IMAGE_VARIANT_QUALITY = 82;

export const PROCESSABLE_IMAGE_MIMES = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

export const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
  'audio/mpeg': '.mp3',
  'audio/mp4': '.m4a',
  'audio/wav': '.wav',
  'audio/webm': '.weba',
  'audio/ogg': '.ogg',
  'application/pdf': '.pdf',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
    '.docx',
  'application/vnd.ms-excel': '.xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
  'application/vnd.ms-powerpoint': '.ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation':
    '.pptx',
  'text/plain': '.txt',
};

export const CDN_IMMUTABLE_CACHE = 'public, max-age=31536000, immutable';

export const HLS_RENDITIONS = [
  { height: 720, videoKbps: 2500, audioKbps: 128 },
  { height: 360, videoKbps: 700, audioKbps: 96 },
] as const;

export const HLS_SEGMENT_SEC = 6;

export const STREAM_TOKEN_TTL_SEC = 3 * 60 * 60;

export const STREAM_ROUTE = 'stream';

export const FILE_ROUTE = 'files';

export const FILE_TOKEN_TTL_SEC = 30 * 60;

export const FILE_URL_TTL_SEC = 60;
