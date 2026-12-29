import { Injectable } from '@nestjs/common';
import { normalizeUtm } from 'src/shared/utils/utm.util';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import { RegisterDto } from '../dto/register.dto';
import { AuthContext } from '../dto/auth-context.dto';
import { ConsumeVerifiedOtpService, OtpTokenService } from '../../verification/services';
import { RegisterWithPhoneService } from './phone/register-with-phone.service';
import { RegisterWithEmailService } from './email/register-with-email.service';
import { IssueUserSessionService } from './issue-user-session.service';
import { AuthErrorCode, DevicePlatform, IdentifierType, OtpPurpose } from '@academyos/enums';

@Injectable()
export class RegisterService {
  constructor(
    private readonly otpTokenService: OtpTokenService,
    private readonly consumeVerifiedOtpService: ConsumeVerifiedOtpService,
    private readonly registerWithPhoneService: RegisterWithPhoneService,
    private readonly registerWithEmailService: RegisterWithEmailService,
    private readonly issueUserSessionService: IssueUserSessionService,
  ) {}

  async execute(data: RegisterDto, auth: AuthContext) {
    const payload = this.otpTokenService.decode(data.token, { requireVerified: true });

    if (payload.purpose !== OtpPurpose.REGISTER) {
      throw new AuthException(AuthErrorCode.TOKEN_INVALID);
    }

    await this.consumeVerifiedOtpService.execute(payload.otpId);

    const base = {
      fullname: data.fullname,
      password: data.password,
      gender: data.gender,
      dateOfBirth: data.dateOfBirth,
      fcmToken: data.fcmToken,
      utm: normalizeUtm(data.utm),
      register_source: data.context?.platform ? (data.context.platform === DevicePlatform.WEB ? 'web' : 'mobile') : null,
    };

    const user =
      payload.type === IdentifierType.PHONE
        ? await this.registerWithPhoneService.execute({
            ...base,
            phone: payload.identifier,
            country: payload.country ?? '',
          })
        : await this.registerWithEmailService.execute({ ...base, email: payload.identifier });

    return this.issueUserSessionService.execute(user, data.context, auth);
  }
}
