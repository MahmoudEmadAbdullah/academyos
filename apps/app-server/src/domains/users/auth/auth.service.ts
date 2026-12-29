import { Injectable } from '@nestjs/common';
import { RequestFingerprint } from 'src/shared/types/request-fingerprint.type';
import { CheckIdentifierDto } from './dto/check-identifier.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { ResendOtpDto } from './dto/resend-otp.dto';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { AddIdentifierDto } from './dto/add-identifier.dto';
import { ConfirmIdentifierDto } from './dto/confirm-identifier.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { AuthContext } from './dto/auth-context.dto';
import {
  CheckIdentifierService,
  VerifyOtpService,
  ResendOtpService,
  RegisterService,
  LoginService,
  RefreshSessionService,
  LogoutService,
  AddIdentifierService,
  ConfirmIdentifierService,
  ForgotPasswordService,
  ResetPasswordService,
  ChangePasswordService,
} from './services';

@Injectable()
export class AuthService {
  constructor(
    private readonly checkIdentifierService: CheckIdentifierService,
    private readonly verifyOtpService: VerifyOtpService,
    private readonly resendOtpService: ResendOtpService,
    private readonly registerService: RegisterService,
    private readonly loginService: LoginService,
    private readonly refreshSessionService: RefreshSessionService,
    private readonly logoutService: LogoutService,
    private readonly addIdentifierService: AddIdentifierService,
    private readonly confirmIdentifierService: ConfirmIdentifierService,
    private readonly forgotPasswordService: ForgotPasswordService,
    private readonly resetPasswordService: ResetPasswordService,
    private readonly changePasswordService: ChangePasswordService,
  ) {}

  checkIdentifier(data: CheckIdentifierDto) {
    return this.checkIdentifierService.execute(data);
  }

  verifyOtp(data: VerifyOtpDto) {
    return this.verifyOtpService.execute(data);
  }

  resendOtp(data: ResendOtpDto) {
    return this.resendOtpService.execute(data);
  }

  register(data: RegisterDto, auth: AuthContext) {
    return this.registerService.execute(data, auth);
  }

  login(data: LoginDto, auth: AuthContext) {
    return this.loginService.execute(data, auth);
  }

  refresh(refreshToken: string, fingerprint?: RequestFingerprint) {
    return this.refreshSessionService.execute(refreshToken, fingerprint);
  }

  logout(userId: string, sessionId?: string) {
    return this.logoutService.execute(userId, sessionId);
  }

  logoutAll(userId: string) {
    return this.logoutService.executeAll(userId);
  }

  addIdentifier(userId: string, data: AddIdentifierDto) {
    return this.addIdentifierService.execute(userId, data);
  }

  confirmIdentifier(userId: string, data: ConfirmIdentifierDto) {
    return this.confirmIdentifierService.execute(userId, data);
  }

  forgotPassword(data: ForgotPasswordDto) {
    return this.forgotPasswordService.execute(data);
  }

  resetPassword(data: ResetPasswordDto) {
    return this.resetPasswordService.execute(data);
  }

  changePassword(userId: string, sessionId: string, data: ChangePasswordDto) {
    return this.changePasswordService.execute(userId, sessionId, data);
  }
}
