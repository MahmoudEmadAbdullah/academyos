export { AFFILIATE_PATH as AFFILIATE_ROUTE } from "@academyos/constants";
export const LOGIN_ROUTE = "/login";
export const REGISTER_ROUTE = "/register";
export const FORGOT_PASSWORD_ROUTE = "/forgot-password";
export const INVITE_ROUTE = "/invite";

export const IMPERSONATE_ROUTE = "/impersonate";

export const ACTIVATE_ROUTE = "/activate";

export const SCAN_ROUTE = "/scan";
export const PENDING_INVITE_COOKIE = "pending_invite";
export const HOME_ROUTE = "/platform";
export const PROFILE_ROUTE = "/profile";
export const WALLET_ROUTE = "/wallet";
export const AFFILIATE_ANALYTICS_ROUTE = "/affiliate/analytics";

export const NEW_PLATFORM_ROUTE = "/platform/new";

export const CLEAR_SESSION_ROUTE = "/api/auth/clear-session";

export const ACCOUNT_VAULT_COOKIE_PREFIX =
  process.env.NODE_ENV === "production" ? "__Secure-academyos-acct." : "academyos-acct.";
export const ACCOUNT_VAULT_MAX = 5;
export const PARK_ACCOUNT_ROUTE = "/api/accounts/park";
export const REMOVE_ACCOUNT_ROUTE = "/api/accounts/remove";

export const REFRESH_MARGIN_MS = 60_000;

export const SESSION_MAX_AGE_SEC = 30 * 24 * 60 * 60;

export const SESSION_COOKIE_NAME =
  process.env.NODE_ENV === "production"
    ? "__Secure-academyos-session"
    : "academyos-session";

export const AUTH_BROADCAST_CHANNEL = "academyos-auth";

export const DEVICE_ID_STORAGE_KEY = "academyos_device_id";

export const REGISTER_STEPS = ["identifier", "otp", "profile"] as const;
export type RegisterStep = (typeof REGISTER_STEPS)[number];

export const RESET_STEPS = ["identifier", "otp", "password"] as const;
export type ResetStep = (typeof RESET_STEPS)[number];
