import { Injectable } from '@nestjs/common';
import { UpdateUserFcmTokenService } from '../../users/services';
import { RevokeSessionService, RevokeAllSessionsService } from '../sessions/services';
import { SessionRevokeReason, SessionSubject } from '@academyos/enums';

@Injectable()
export class LogoutService {
  constructor(
    private readonly revokeSessionService: RevokeSessionService,
    private readonly revokeAllSessionsService: RevokeAllSessionsService,
    private readonly updateUserFcmTokenService: UpdateUserFcmTokenService,
  ) {}

  async execute(userId: string, sessionId?: string) {
    if (sessionId) {
      await this.revokeSessionService.execute(sessionId, SessionRevokeReason.LOGOUT, {
        _id: userId,
        type: SessionSubject.USER,
      });
    }

    await this.updateUserFcmTokenService.execute(userId, null);

    return { message: 'تم تسجيل الخروج بنجاح' };
  }

  async executeAll(userId: string) {
    const count = await this.revokeAllSessionsService.execute({
      subject: userId,
      subjectType: SessionSubject.USER,
      reason: SessionRevokeReason.LOGOUT_ALL,
    });

    await this.updateUserFcmTokenService.execute(userId, null);

    return { message: `تم تسجيل الخروج من ${count} جهاز`, count };
  }
}
