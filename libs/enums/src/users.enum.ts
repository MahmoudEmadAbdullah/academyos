export enum UserRole {
  USER = 'USER',
  ADMIN = 'ADMIN',
  DEV = 'DEV',
}

export enum AuthProvider {
  GOOGLE = 'google',
  FACEBOOK = 'facebook',
  GITHUB = 'github',
}

export enum Gender {
  MALE = 'male',
  FEMALE = 'female',
}

export enum Language {
  AR = 'ar',
  EN = 'en',
}

export enum IdentifierType {
  PHONE = 'phone',
  EMAIL = 'email',
}

export enum OtpPurpose {
  REGISTER = 'register',
  ADD_IDENTIFIER = 'add_identifier',
  RESET_PASSWORD = 'reset_password',
}

export enum ClientType {
  USER_APP = 'user-app',
  PLATFORM_WEB = 'platform-web',
  ADMIN_WEB = 'admin-web',
}

export enum SessionSubject {
  USER = 'user',
  ACCOUNT = 'account',
}

export enum TokenPurpose {
  ACCESS = 'access',
  OTP = 'otp',
  PREVIEW = 'preview',
}

export enum DevicePlatform {
  IOS = 'ios',
  ANDROID = 'android',
  WEB = 'web',
}

export enum RefreshTransport {
  BODY = 'body',
  COOKIE = 'cookie',
}

export enum SessionRevokeReason {
  LOGOUT = 'logout',
  LOGOUT_ALL = 'logout_all',
  PASSWORD_CHANGED = 'password_changed',
  PASSWORD_RESET = 'password_reset',
  ACCOUNT_BLOCKED = 'account_blocked',
  ACCOUNT_DELETED = 'account_deleted',
  DEVICE_REPLACED = 'device_replaced',
  DEVICE_LIMIT = 'device_limit',
  REUSE_DETECTED = 'reuse_detected',
  EXPIRED = 'expired',
}

export enum AuthErrorCode {
  TOKEN_MISSING = 'TOKEN_MISSING',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  TOKEN_INVALID = 'TOKEN_INVALID',
  SESSION_REVOKED = 'SESSION_REVOKED',
  SESSION_EXPIRED = 'SESSION_EXPIRED',
  REFRESH_INVALID = 'REFRESH_INVALID',
  REFRESH_REUSE_DETECTED = 'REFRESH_REUSE_DETECTED',
  ACCOUNT_BLOCKED = 'ACCOUNT_BLOCKED',
  INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
  OTP_INVALID = 'OTP_INVALID',
  OTP_EXPIRED = 'OTP_EXPIRED',
  OTP_TOO_MANY_ATTEMPTS = 'OTP_TOO_MANY_ATTEMPTS',
  OTP_NOT_VERIFIED = 'OTP_NOT_VERIFIED',
  IDENTIFIER_ALREADY_USED = 'IDENTIFIER_ALREADY_USED',
  IDENTIFIER_INVALID = 'IDENTIFIER_INVALID',
}

export enum AdminScope {
  USERS_READ = 'users.read',
  USERS_WRITE = 'users.write',
  ADMIN_MANAGEMENT_READ = 'admin_management.read',
  ADMIN_MANAGEMENT_WRITE = 'admin_management.write',
  METADATA_READ = 'metadata.read',
  METADATA_WRITE = 'metadata.write',
  PLATFORMS_READ = 'platforms.read',
  PLATFORMS_WRITE = 'platforms.write',
  PLATFORMS_IMPERSONATE = 'platforms.impersonate',
  THEMES_READ = 'themes.read',
  THEMES_WRITE = 'themes.write',
  BILLING_READ = 'billing.read',
  BILLING_WRITE = 'billing.write',
  ATLAS_READ = 'atlas.read',
  ATLAS_WRITE = 'atlas.write',
  SUPPORT_READ = 'support.read',
  SUPPORT_WRITE = 'support.write',
  SITE_READ = 'site.read',
  SITE_WRITE = 'site.write',
  BLOG_READ = 'blog.read',
  BLOG_WRITE = 'blog.write',
  COMMUNITY_READ = 'community.read',
  COMMUNITY_WRITE = 'community.write',
  AFFILIATES_READ = 'affiliates.read',
  AFFILIATES_WRITE = 'affiliates.write',
  AFFILIATES_PAYOUTS = 'affiliates.payouts',
  MARKETING_READ = 'marketing.read',
  MARKETING_WRITE = 'marketing.write',
  CRM_READ = 'crm.read',
  CRM_WRITE = 'crm.write',
  CRM_ASSIGN = 'crm.assign',
  CRM_TEAM = 'crm.team',
  CRM_SETTINGS = 'crm.settings',
}

export enum ImpersonationErrorCode {
  BLOCKED = 'IMPERSONATION_BLOCKED',
  SCOPE = 'IMPERSONATION_SCOPE',
  CODE_INVALID = 'IMPERSONATION_CODE_INVALID',
  NOT_ALLOWED = 'IMPERSONATION_NOT_ALLOWED',
}
