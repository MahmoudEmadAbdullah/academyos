import { authedRequest, graphqlRequest, publicRequest } from "./graphql-client";
import type {
  AuthResult,
  AuthUser,
  IdentifierType,
  LoginInput,
  OtpChallenge,
  RefreshResult,
  ChangePasswordResult,
  RegisterInput,
  ResetPasswordResult,
  UpdateProfileInput,
  VerifiedOtp,
} from "@/lib/types/auth";
import type { EnumKey, Gender } from "@academyos/enums";

const AUTH_RESULT_FIELDS = `
  success
  message
  user { _id fullname email phone avatar avatarUrl role gender language emailVerified phoneVerified activated blocked }
  tokens { accessToken expiresIn refreshToken refreshTransport tokenType }
  session { id client deviceName platform absoluteExpiresAt }
`;

const LOGIN = `
  mutation Login($input: ApiLoginInput!) {
    login(input: $input) { ${AUTH_RESULT_FIELDS} }
  }
`;

const REGISTER = `
  mutation Register($input: ApiRegisterInput!) {
    register(input: $input) { ${AUTH_RESULT_FIELDS} }
  }
`;

const ACTIVATE_STAFF_CODE = `
  mutation ActivateStaffCode($input: ApiActivateStaffCodeInput!) {
    activateStaffCode(input: $input) { ${AUTH_RESULT_FIELDS} }
  }
`;

const REDEEM_IMPERSONATION = `
  mutation RedeemImpersonation($input: ApiRedeemImpersonationInput!) {
    redeemImpersonation(input: $input) { ${AUTH_RESULT_FIELDS} platform }
  }
`;

const REFRESH = `
  mutation Refresh($input: ApiRefreshTokenInput) {
    refresh(input: $input) {
      success
      message
      tokens { accessToken expiresIn refreshToken refreshTransport tokenType }
    }
  }
`;

const LOGOUT = `mutation Logout { logout { success message } }`;

const ME = `
  query CurrentUser {
    me {
      success
      message
      user { _id fullname email phone avatar avatarUrl role gender dateOfBirth language emailVerified phoneVerified activated blocked lastSeen createdAt }
    }
  }
`;

const CHECK_IDENTIFIER = `
  mutation CheckIdentifier($input: ApiCheckIdentifierInput!) {
    checkIdentifier(input: $input) { success message token resent }
  }
`;

const VERIFY_OTP = `
  mutation VerifyOtp($input: ApiVerifyOtpInput!) {
    verifyOtp(input: $input) { success message token }
  }
`;

const ADD_IDENTIFIER = `
  mutation AddIdentifier($input: ApiAddIdentifierInput!) {
    addIdentifier(input: $input) { success message token resent }
  }
`;

const CONFIRM_IDENTIFIER = `
  mutation ConfirmIdentifier($input: ApiConfirmIdentifierInput!) {
    confirmIdentifier(input: $input) {
      success
      message
      user { _id fullname email phone emailVerified phoneVerified }
    }
  }
`;

const LOGOUT_ALL = `mutation LogoutAll { logoutAll { success message count } }`;

const RESEND_OTP = `
  mutation ResendOtp($input: ApiResendOtpInput!) {
    resendOtp(input: $input) { success message token resent }
  }
`;

const FORGOT_PASSWORD = `
  mutation ForgotPassword($input: ApiForgotPasswordInput!) {
    forgotPassword(input: $input) { success message token resent }
  }
`;

const RESET_PASSWORD = `
  mutation ResetPassword($input: ApiResetPasswordInput!) {
    resetPassword(input: $input) { success message revokedSessions }
  }
`;

const CHANGE_PASSWORD = `
  mutation ChangePassword($input: ApiChangePasswordInput!) {
    changePassword(input: $input) { success message revokedSessions }
  }
`;

const UPDATE_PROFILE = `
  mutation UpdateProfile($input: ApiUpdateProfileInput!) {
    updateProfile(input: $input) {
      success
      message
      user { _id fullname email phone avatar avatarUrl role gender dateOfBirth language country emailVerified phoneVerified activated blocked lastSeen createdAt }
    }
  }
`;

export const login = (input: LoginInput) =>
  publicRequest<{ login: AuthResult }>(LOGIN, { input }).then((data) => data.login);

export const register = (input: RegisterInput) =>
  publicRequest<{ register: AuthResult }>(REGISTER, { input }).then(
    (data) => data.register,
  );

export const activateStaffCode = (input: {
  code: string;
  identifier: string;
  fullname: string;
  password: string;
  gender: EnumKey<typeof Gender>;
  dateOfBirth: string;
  context: RegisterInput["context"];
}) =>
  publicRequest<{ activateStaffCode: AuthResult }>(ACTIVATE_STAFF_CODE, { input }).then((data) => data.activateStaffCode);

export const refresh = (refreshToken: string) =>
  publicRequest<{ refresh: RefreshResult }>(REFRESH, {
    input: { refreshToken },
  }).then((data) => data.refresh);

export const redeemImpersonation = (input: {
  code: string;
  context: { deviceId: string; deviceName?: string; platform: "WEB"; useCookies: boolean };
}) =>
  publicRequest<{ redeemImpersonation: AuthResult & { platform: string } }>(REDEEM_IMPERSONATION, { input }).then(
    (data) => data.redeemImpersonation,
  );

export const logout = (accessToken: string) =>
  graphqlRequest<{ logout: { success: boolean; message: string } }>(
    LOGOUT,
    undefined,
    { token: accessToken, platform: null },
  ).then((data) => data.logout);

export const getCurrentUser = () =>
  authedRequest<{ me: { success: boolean; user: AuthUser } }>(ME).then(
    (data) => data.me.user,
  );

export const checkIdentifier = (input: {
  identifier: string;
  type: IdentifierType;
  country?: string;
}) =>
  publicRequest<{ checkIdentifier: OtpChallenge }>(CHECK_IDENTIFIER, {
    input,
  }).then((data) => data.checkIdentifier);

export const verifyOtp = (input: { token: string; otp: string }) =>
  publicRequest<{ verifyOtp: VerifiedOtp }>(VERIFY_OTP, { input }).then(
    (data) => data.verifyOtp,
  );

export const resendOtp = (token: string) =>
  publicRequest<{ resendOtp: OtpChallenge }>(RESEND_OTP, {
    input: { token },
  }).then((data) => data.resendOtp);

export const forgotPassword = (input: {
  identifier: string;
  type: IdentifierType;
  country?: string;
}) =>
  publicRequest<{ forgotPassword: OtpChallenge }>(FORGOT_PASSWORD, {
    input,
  }).then((data) => data.forgotPassword);

export const resetPassword = (input: { token: string; password: string }) =>
  publicRequest<{ resetPassword: ResetPasswordResult }>(RESET_PASSWORD, {
    input,
  }).then((data) => data.resetPassword);

export const changePassword = (input: {
  currentPassword: string;
  newPassword: string;
}) =>
  authedRequest<{ changePassword: ChangePasswordResult }>(CHANGE_PASSWORD, {
    input,
  }).then((data) => data.changePassword);

export const updateProfile = (input: UpdateProfileInput) =>
  authedRequest<{ updateProfile: { success: boolean; message: string; user: AuthUser } }>(
    UPDATE_PROFILE,
    { input },
  ).then((data) => data.updateProfile);

export const addIdentifier = (input: {
  identifier: string;
  type: IdentifierType;
  country?: string;
}) =>
  authedRequest<{ addIdentifier: OtpChallenge }>(ADD_IDENTIFIER, { input }).then(
    (data) => data.addIdentifier,
  );

export const confirmIdentifier = (input: { token: string; otp: string }) =>
  authedRequest<{ confirmIdentifier: { success: boolean; user: AuthUser } }>(
    CONFIRM_IDENTIFIER,
    { input },
  ).then((data) => data.confirmIdentifier);

export const logoutAll = () =>
  authedRequest<{ logoutAll: { success: boolean; message: string; count?: number } }>(
    LOGOUT_ALL,
  ).then((data) => data.logoutAll);
