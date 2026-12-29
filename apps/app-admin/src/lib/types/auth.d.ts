import type {
  DevicePlatform as DevicePlatformEnum,
  EnumKey,
  IdentifierType as IdentifierTypeEnum,
  RefreshTransport,
} from "@academyos/enums";

export type IdentifierType = EnumKey<typeof IdentifierTypeEnum>;
export type DevicePlatform = EnumKey<typeof DevicePlatformEnum>;

export type AuthErrorCode =
  | "INVALID_CREDENTIALS"
  | "NOT_ADMIN"
  | "ACCOUNT_BLOCKED"
  | "TOKEN_MISSING"
  | "TOKEN_INVALID"
  | "TOKEN_EXPIRED"
  | "SESSION_EXPIRED"
  | "SESSION_REVOKED"
  | "REFRESH_INVALID"
  | "REFRESH_REUSE_DETECTED"
  | "ADMIN_SESSION_REQUIRED"
  | "NETWORK_ERROR"
  | "UNKNOWN";

export type AuthUser = {
  _id: string;
  fullname: string;
  email?: string | null;
  phone?: string | null;
  avatar: string;
  avatarUrl?: string | null;
  language: "AR" | "EN";
};

export type AdminAccess = {
  roleId: string;
  roleName: string;
  isSuperAdmin: boolean;
  scopes: string[];
};

export type AdminSession = { user: AuthUser; admin: AdminAccess };

export type AuthTokens = {
  accessToken: string;
  expiresIn: number;
  refreshToken: string | null;
  refreshTransport: EnumKey<typeof RefreshTransport>;
  tokenType: string;
};

export type SessionSummary = {
  id: string;
  client: string;
  deviceName?: string | null;
  platform?: DevicePlatform | null;
  absoluteExpiresAt: string;
};

export type AuthResult = AdminSession & {
  success: boolean;
  message: string;
  tokens: AuthTokens;
  session: SessionSummary;
};

export type RefreshResult = { success: boolean; message: string; tokens: AuthTokens };

export type ClientContext = {
  deviceId: string;
  deviceName?: string;
  platform?: DevicePlatform;
  useCookies?: boolean;
};

export type LoginInput = {
  type: IdentifierType;
  identifier: string;
  password: string;
  country?: string;
  context: ClientContext;
};
