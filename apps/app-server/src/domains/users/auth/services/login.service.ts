import { Injectable } from '@nestjs/common';
import { LoginDto } from '../dto/login.dto';
import { AuthContext } from '../dto/auth-context.dto';
import { TouchUserLastSeenService, UpdateUserFcmTokenService } from '../../users/services';
import { LoginWithPhoneService } from './phone/login-with-phone.service';
import { LoginWithEmailService } from './email/login-with-email.service';
import { IssueUserSessionService } from './issue-user-session.service';
import { IdentifierType } from '@academyos/enums';

@Injectable()
export class LoginService {
  constructor(
    private readonly loginWithPhoneService: LoginWithPhoneService,
    private readonly loginWithEmailService: LoginWithEmailService,
    private readonly updateUserFcmTokenService: UpdateUserFcmTokenService,
    private readonly touchUserLastSeenService: TouchUserLastSeenService,
    private readonly issueUserSessionService: IssueUserSessionService,
  ) {}

  async execute(data: LoginDto, auth: AuthContext) {
    const user =
      data.type === IdentifierType.PHONE
        ? await this.loginWithPhoneService.execute({
            phone: data.identifier,
            country: data.country,
            password: data.password,
          })
        : await this.loginWithEmailService.execute({
            email: data.identifier,
            password: data.password,
          });

    if (data.fcmToken) {
      await this.updateUserFcmTokenService.execute(String(user._id), data.fcmToken);
      user.fcmToken = data.fcmToken;
    }

    await this.touchUserLastSeenService.execute(String(user._id));

    return this.issueUserSessionService.execute(user, data.context, auth);
  }
}
