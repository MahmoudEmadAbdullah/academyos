const publicEndpoint = process.env.NEXT_PUBLIC_GRAPHQL_ENDPOINT;

if (!publicEndpoint) {
  throw new Error("NEXT_PUBLIC_GRAPHQL_ENDPOINT غير معرّف — ضيفه في .env.local قبل تشغيل المشروع.");
}

export const GRAPHQL_ENDPOINT = publicEndpoint;

export const GRAPHQL_SERVER_ENDPOINT = process.env.GRAPHQL_ENDPOINT ?? publicEndpoint;

export const PUBLIC_API_ENDPOINT = publicEndpoint.replace(/\/admin\/graphql\/?$/, "/graphql");

export const CLIENT_HEADER = "x-client";
export const CLIENT_TYPE = "admin-web";

export const APP_NAME = "AcademyOS Admin";
