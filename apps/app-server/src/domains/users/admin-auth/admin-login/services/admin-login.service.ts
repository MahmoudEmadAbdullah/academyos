import { ForbiddenException, Injectable } from '@nestjs/common';
import { RequestFingerprint } from 'src/shared/types/request-fingerprint.type';
import { LoginWithPhoneService } from '../../../auth/services/phone/login-with-phone.service';
import { LoginWithEmailService } from '../../../auth/services/email/login-with-email.service';
import { IssueUserSessionService } from '../../../auth/services/issue-user-session.service';
import { TouchUserLastSeenService } from '../../../users/services';
import { ResolveAdminScopesService } from '../../admin-scopes/services';
import { AdminLoginDto } from '../dto/admin-login.dto';
import { ClientType, IdentifierType } from '@academyos/enums';

@Injectable()
export class AdminLoginService {
  constructor(
    private readonly loginWithPhoneService: LoginWithPhoneService,
    private readonly loginWithEmailService: LoginWithEmailService,
    private readonly resolveAdminScopesService: ResolveAdminScopesService,
    private readonly touchUserLastSeenService: TouchUserLastSeenService,
    private readonly issueUserSessionService: IssueUserSessionService,
  ) {}

  async execute(data: AdminLoginDto, fingerprint?: RequestFingerprint) {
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

    if (!user.adminRole) {
      throw new ForbiddenException({ code: 'NOT_ADMIN', message: 'هذا الحساب ليس لديه صلاحيات إدارية.' });
    }

    const admin = await this.resolveAdminScopesService.execute(String(user._id));
    await this.touchUserLastSeenService.execute(String(user._id));
    await user.populate('adminRole');

    const session = await this.issueUserSessionService.execute(user, data.context, {
      client: ClientType.ADMIN_WEB,
      fingerprint,
    });

    return { ...session, admin };
  }
}
