import { paperScanDirectory, questionImportDirectory, themeCoverDirectory, SITE_BLOG_IMAGE_DIRECTORY, topUpProofDirectory, userAvatarDirectory } from 'src/shared/constants';
import {
  PAPER_SCAN_IMAGE_MAX_BYTES,
  PAPER_SCAN_MIMES,
  PAPER_SCAN_PDF_MAX_BYTES,
  PAYMENT_PROOF_MAX_BYTES,
  QUESTION_IMPORT_MAX_BYTES,
  QUESTION_IMPORT_MIME,
  THEME_COVER_MAX_BYTES,
  THEME_COVER_MIMES,
  USER_AVATAR_MAX_BYTES,
  USER_AVATAR_MIMES,
} from '@academyos/constants';
import { CdnVisibility, MediaKind, UploadPurpose } from '@academyos/enums';

export interface UploadScope {
  platform?: string;
  owner?: string;
}

export interface UploadPolicy {
  visibility: (kind: MediaKind) => CdnVisibility;
  kinds: readonly MediaKind[];
  maxBytes?: Partial<Record<MediaKind, number>>;
  mimes?: readonly string[];
  directory: (scope: UploadScope) => string;
  processImages: boolean;
}

const PRIVATE_KINDS: readonly MediaKind[] = [MediaKind.VIDEO, MediaKind.DOCUMENT];

export const UPLOAD_POLICIES: Record<UploadPurpose, UploadPolicy> = {
  [UploadPurpose.PLATFORM_MEDIA]: {
    visibility: (kind) => (PRIVATE_KINDS.includes(kind) ? CdnVisibility.PRIVATE : CdnVisibility.PUBLIC),
    kinds: [
      MediaKind.IMAGE,
      MediaKind.VIDEO,
      MediaKind.AUDIO,
      MediaKind.DOCUMENT,
    ],
    directory: ({ platform }) => `platforms/${need(platform, 'platform')}/media`,
    processImages: true,
  },

  [UploadPurpose.PAYMENT_PROOF]: {
    visibility: () => CdnVisibility.PRIVATE,
    kinds: [MediaKind.IMAGE],
    mimes: ['image/jpeg', 'image/png', 'image/webp'],
    maxBytes: { [MediaKind.IMAGE]: PAYMENT_PROOF_MAX_BYTES },
    directory: ({ platform, owner }) =>
      `platforms/${need(platform, 'platform')}/payment-proofs/${need(owner, 'owner')}`,
    processImages: false,
  },

  [UploadPurpose.USER_AVATAR]: {
    visibility: () => CdnVisibility.PUBLIC,
    kinds: [MediaKind.IMAGE],
    mimes: USER_AVATAR_MIMES,
    maxBytes: { [MediaKind.IMAGE]: USER_AVATAR_MAX_BYTES },
    directory: ({ owner }) => userAvatarDirectory(need(owner, 'owner')),
    processImages: false,
  },

  [UploadPurpose.QUESTION_IMPORT]: {
    visibility: () => CdnVisibility.PRIVATE,
    kinds: [MediaKind.DOCUMENT],
    mimes: [QUESTION_IMPORT_MIME],
    maxBytes: { [MediaKind.DOCUMENT]: QUESTION_IMPORT_MAX_BYTES },
    directory: ({ platform, owner }) => questionImportDirectory(need(platform, 'platform'), need(owner, 'owner')),
    processImages: false,
  },

  [UploadPurpose.PAPER_SCAN]: {
    visibility: () => CdnVisibility.PRIVATE,
    kinds: [MediaKind.IMAGE, MediaKind.DOCUMENT],
    mimes: PAPER_SCAN_MIMES,
    maxBytes: { [MediaKind.IMAGE]: PAPER_SCAN_IMAGE_MAX_BYTES, [MediaKind.DOCUMENT]: PAPER_SCAN_PDF_MAX_BYTES },
    directory: ({ platform, owner }) => paperScanDirectory(need(platform, 'platform'), need(owner, 'owner')),
    processImages: false,
  },

  [UploadPurpose.TOPUP_PROOF]: {
    visibility: () => CdnVisibility.PRIVATE,
    kinds: [MediaKind.IMAGE],
    mimes: ['image/jpeg', 'image/png', 'image/webp'],
    maxBytes: { [MediaKind.IMAGE]: PAYMENT_PROOF_MAX_BYTES },
    directory: ({ owner }) => topUpProofDirectory(need(owner, 'owner')),
    processImages: false,
  },

  [UploadPurpose.THEME_COVER]: {
    visibility: () => CdnVisibility.PUBLIC,
    kinds: [MediaKind.IMAGE],
    mimes: THEME_COVER_MIMES,
    maxBytes: { [MediaKind.IMAGE]: THEME_COVER_MAX_BYTES },
    directory: ({ owner }) => themeCoverDirectory(need(owner, 'owner')),
    processImages: false,
  },

  [UploadPurpose.SITE_BLOG_IMAGE]: {
    visibility: () => CdnVisibility.PUBLIC,
    kinds: [MediaKind.IMAGE],
    mimes: THEME_COVER_MIMES,
    maxBytes: { [MediaKind.IMAGE]: THEME_COVER_MAX_BYTES },
    directory: () => SITE_BLOG_IMAGE_DIRECTORY,
    processImages: false,
  },
};

function need(value: string | undefined, name: string): string {
  if (!value) throw new Error(`UploadScope.${name} مطلوب للغرض ده`);
  return value;
}
