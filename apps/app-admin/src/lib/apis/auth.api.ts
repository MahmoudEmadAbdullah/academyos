import { authedRequest, graphqlRequest, publicRequest } from "./graphql-client";
import type { AdminSession, AuthResult, LoginInput, RefreshResult } from "@/lib/types/auth";

const ADMIN_FIELDS = `
  user { _id fullname email phone avatar avatarUrl language }
  admin { roleId roleName isSuperAdmin scopes }
`;

const LOGIN = `
  mutation Login($input: AdminLoginInput!) {
    login(input: $input) {
      success
      message
      ${ADMIN_FIELDS}
      tokens { accessToken expiresIn refreshToken refreshTransport tokenType }
      session { id client deviceName platform absoluteExpiresAt }
    }
  }
`;

const REFRESH = `
  mutation Refresh($input: AdminRefreshTokenInput) {
    refresh(input: $input) {
      success
      message
      tokens { accessToken expiresIn refreshToken refreshTransport tokenType }
    }
  }
`;

const LOGOUT = `mutation Logout { logout { success message } }`;
const LOGOUT_ALL = `mutation LogoutAll { logoutAll { success message count } }`;

const ME = `
  query CurrentAdmin {
    me { success message ${ADMIN_FIELDS} }
  }
`;

export const login = (input: LoginInput) =>
  publicRequest<{ login: AuthResult }>(LOGIN, { input }).then((data) => data.login);

export const refresh = (refreshToken: string) =>
  publicRequest<{ refresh: RefreshResult }>(REFRESH, { input: { refreshToken } }).then((data) => data.refresh);

export const logout = (accessToken: string) =>
  graphqlRequest<{ logout: { success: boolean; message: string } }>(LOGOUT, undefined, { token: accessToken }).then(
    (data) => data.logout,
  );

export const logoutAll = () =>
  authedRequest<{ logoutAll: { success: boolean; message: string; count: number } }>(LOGOUT_ALL).then(
    (data) => data.logoutAll,
  );

export const getCurrentAdmin = () => authedRequest<{ me: AdminSession }>(ME).then((data) => data.me);
