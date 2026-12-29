export const LANDING_URL = (process.env.NEXT_PUBLIC_LANDING_URL || (process.env.NODE_ENV === "development" ? "http://localhost:3200" : "")).replace(/\/$/, "");
