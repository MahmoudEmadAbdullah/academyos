import type {
  ClientType,
  DevicePlatform as DevicePlatformEnum,
  EnumKey,
  EnumValue,
  Gender as GenderEnum,
  IdentifierType as IdentifierTypeEnum,
  InvitationKind,
  RefreshTransport,
  UserRole as UserRoleEnum,
} from "@academyos/enums";

export type IdentifierType = EnumKey<typeof IdentifierTypeEnum>;
export type Gender = EnumKey<typeof GenderEnum>;
export type UserRole = EnumKey<typeof UserRoleEnum>;
export type DevicePlatform = EnumKey<typeof DevicePlatformEnum>;

export type AuthErrorCode =
  | "TOKEN_MISSING"
  | "TOKEN_EXPIRED"
  | "TOKEN_INVALID"
  | "SESSION_REVOKED"
  | "SESSION_EXPIRED"
  | "REFRESH_INVALID"
  | "REFRESH_REUSE_DETECTED"
  | "ACCOUNT_BLOCKED"
  | "INVALID_CREDENTIALS"
  | "OTP_INVALID"
  | "OTP_EXPIRED"
  | "OTP_TOO_MANY_ATTEMPTS"
  | "OTP_NOT_VERIFIED"
  | "IDENTIFIER_ALREADY_USED"
  | "IDENTIFIER_INVALID"
  | "STAFF_ACCOUNT_EXISTS"
  | "INVITATION_NOT_FOUND"
  | "TEAM_CODE_LOCKED"
  | "NETWORK_ERROR"
  | "UNKNOWN";

export type AuthUser = {
  _id: string;
  fullname: string;
  role: UserRole;
  email?: string | null;
  phone?: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  avatar: string;
  avatarUrl?: string | null;
  gender: Gender;
  dateOfBirth: string;
  language: "AR" | "EN";
  country?: string | null;
  activated: boolean;
  blocked: boolean;
  lastSeen?: string | null;
  createdAt?: string | null;
};

export type AuthTokens = {
  accessToken: string;
  expiresIn: number;
  refreshToken?: string | null;
  refreshTransport: EnumKey<typeof RefreshTransport>;
  csrfToken?: string | null;
  refreshExpiresAt?: string | null;
  tokenType: string;
};

export type SessionSummary = {
  id: string;
  client: EnumKey<typeof ClientType>;
  deviceName?: string | null;
  platform?: DevicePlatform | null;
  absoluteExpiresAt: string;
};

export type AuthResult = {
  success: boolean;
  message: string;
  user: AuthUser;
  tokens: AuthTokens;
  session: SessionSummary;
};

export type RefreshResult = {
  success: boolean;
  message: string;
  tokens: AuthTokens;
};

export type OtpChallenge = {
  success: boolean;
  message: string;
  token: string;
  resent: boolean;
};

export type ResetPasswordResult = {
  success: boolean;
  message: string;
  revokedSessions: number;
};

export type ChangePasswordResult = {
  success: boolean;
  message: string;
  revokedSessions: number;
};

export type UpdateProfileInput = {
  fullname?: string;
  gender?: Gender;
  dateOfBirth?: string;
  language?: "AR" | "EN";
  country?: string;
};

export type VerifiedOtp = {
  success: boolean;
  message: string;
  token: string;
};

export type ClientContext = {
  deviceId: string;
  deviceName?: string;
  platform?: DevicePlatform;
  appVersion?: string;
  useCookies?: boolean;
};

export type LoginInput = {
  identifier: string;
  password: string;
  type: IdentifierType;
  country?: string;
  context: ClientContext;
};

export type RegisterInput = {
  token: string;
  fullname: string;
  password: string;
  gender: Gender;
  dateOfBirth: string;
  context: ClientContext;
  referral?: { code: string; via: EnumValue<typeof InvitationKind> };
  attribution?: import("@/lib/utils/attribution").SignupAttributionInput;
};
