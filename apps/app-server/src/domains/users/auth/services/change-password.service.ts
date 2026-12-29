import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import { comparePassword, hashPassword } from 'src/shared/utils/password.util';
import { ChangePasswordDto } from '../dto/change-password.dto';
import { FindUserByIdService, UpdateUserPasswordService } from '../../users/services';
import { RevokeAllSessionsService } from '../sessions/services';
import { AuthErrorCode, SessionRevokeReason, SessionSubject } from '@academyos/enums';

@Injectable()
export class ChangePasswordService {
  constructor(
    private readonly findUserByIdService: FindUserByIdService,
    private readonly updateUserPasswordService: UpdateUserPasswordService,
    private readonly revokeAllSessionsService: RevokeAllSessionsService,
  ) {}

  async execute(userId: string, currentSessionId: string, data: ChangePasswordDto) {
    const user = await this.findUserByIdService.execute(userId, { withPassword: true });
    if (!user) throw new NotFoundException('المستخدم غير موجود');

    if (!(await comparePassword(data.currentPassword, user.password))) {
      throw new AuthException(AuthErrorCode.INVALID_CREDENTIALS, 'كلمة المرور الحالية غير صحيحة');
    }

    if (data.currentPassword === data.newPassword) {
      throw new BadRequestException('كلمة المرور الجديدة مطابقة للحالية');
    }

    await this.updateUserPasswordService.execute(userId, await hashPassword(data.newPassword));

    const revoked = await this.revokeAllSessionsService.execute({
      subject: userId,
      subjectType: SessionSubject.USER,
      reason: SessionRevokeReason.PASSWORD_CHANGED,
      exceptSessionId: currentSessionId,
    });

    return { message: 'تم تغيير كلمة المرور', revokedSessions: revoked };
  }
}
