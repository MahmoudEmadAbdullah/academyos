export const LOGIN_ROUTE = "/login";
export const HOME_ROUTE = "/overview";

export const CLEAR_SESSION_ROUTE = "/api/auth/clear-session";

export const REFRESH_MARGIN_MS = 60_000;

export const SESSION_MAX_AGE_SEC = 24 * 60 * 60;

export const SESSION_COOKIE_NAME =
  process.env.NODE_ENV === "production" ? "__Secure-academyos-admin-session" : "academyos-admin-session";

export const AUTH_BROADCAST_CHANNEL = "academyos-admin-auth";

export const DEVICE_ID_STORAGE_KEY = "academyos_admin_device_id";
