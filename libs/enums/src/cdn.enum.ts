export enum CdnVisibility {
  PUBLIC = 'public',
  PRIVATE = 'private',
}

export enum UploadPurpose {
  PLATFORM_MEDIA = 'platform-media',
  PAYMENT_PROOF = 'payment-proof',
  USER_AVATAR = 'user-avatar',
  QUESTION_IMPORT = 'question-import',
  PAPER_SCAN = 'paper-scan',
  TOPUP_PROOF = 'topup-proof',
  THEME_COVER = 'theme-cover',
  SITE_BLOG_IMAGE = 'site-blog-image',
}

export enum StreamStatus {
  PROCESSING = 'processing',
  READY = 'ready',
  FAILED = 'failed',
}
