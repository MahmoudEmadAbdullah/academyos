import {
  ASSISTANT_ROUTE,
  ASSISTANT_RUNS_PATH,
  ASSISTANT_STREAM_PATH,
  NOTIFICATIONS_ROUTE,
  NOTIFICATIONS_STREAM_PATH,
  REST_API_PREFIX,
} from "@academyos/constants";

const publicEndpoint = process.env.NEXT_PUBLIC_GRAPHQL_ENDPOINT;

if (!publicEndpoint) {
  throw new Error(
    "NEXT_PUBLIC_GRAPHQL_ENDPOINT غير معرّف — ضيفه في .env.local قبل تشغيل المشروع.",
  );
}

export const GRAPHQL_ENDPOINT = publicEndpoint;

export const GRAPHQL_SERVER_ENDPOINT =
  process.env.GRAPHQL_ENDPOINT ?? publicEndpoint;

export const REST_ENDPOINT = `${new URL(publicEndpoint).origin}/${REST_API_PREFIX}`;

export const ASSISTANT_STREAM_URL_PATH = `/${ASSISTANT_ROUTE}/${ASSISTANT_STREAM_PATH}`;

export const ASSISTANT_RUNS_URL_PATH = `/${ASSISTANT_ROUTE}/${ASSISTANT_RUNS_PATH}`;

export const NOTIFICATIONS_STREAM_URL_PATH = `/${NOTIFICATIONS_ROUTE}/${NOTIFICATIONS_STREAM_PATH}`;

export const CLIENT_HEADER = "x-client";
export const CLIENT_TYPE = "platform-web";

export const PLATFORM_HEADER = "x-platform";

export const PLATFORM_THEME_HEADER = "x-platform-theme";

export const APP_NAME = "AcademyOS";
