export interface OtpBrand {
  platform: string;

  displayName: string;

  senderId?: string | null;

  fromDomain?: string | null;

  replyTo?: string | null;

  logoUrl?: string | null;

  locale?: string;
}
