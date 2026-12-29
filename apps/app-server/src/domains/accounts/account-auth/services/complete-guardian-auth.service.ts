import { ForbiddenException, Injectable } from '@nestjs/common';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { ConsumeVerifiedOtpService, VerifyOtpCodeService } from 'src/domains/users/verification/services';
import { CreateSessionService } from 'src/domains/users/auth/sessions/services';
import { ClientContextDto } from 'src/domains/users/auth/sessions/dto/client-context.dto';
import { AuthContext } from 'src/domains/users/auth/dto/auth-context.dto';
import { FindOrCreateAccountService } from '../../accounts/services';
import { AccountDocument } from '../../accounts/schemas/account.schema';
import { SessionSubject, UserRole } from '@academyos/enums';

@Injectable()
export class CompleteGuardianAuthService {
  constructor(
    private readonly verifyOtpCodeService: VerifyOtpCodeService,
    private readonly consumeVerifiedOtpService: ConsumeVerifiedOtpService,
    private readonly findOrCreateAccountService: FindOrCreateAccountService,
    private readonly createSessionService: CreateSessionService,
  ) {}

  async execute(input: {
    platform: PlatformDocument;
    otpId: string;
    code: string;
    context: ClientContextDto;
    auth: AuthContext;
  }): Promise<{ tokens: Awaited<ReturnType<CreateSessionService['execute']>>['tokens']; account: AccountDocument }> {
    const otp = await this.verifyOtpCodeService.execute({ otpId: input.otpId, code: input.code, platform: String(input.platform._id) });
    await this.consumeVerifiedOtpService.execute(input.otpId);

    const account = await this.findOrCreateAccountService.byEmail(otp.identifier);
    if (account.blocked) throw new ForbiddenException('حسابك موقوف — تواصل مع الدعم');
    if (!account.emailVerified) {
      account.emailVerified = true;
      await account.save();
    }

    const { tokens } = await this.createSessionService.execute({
      subjectType: SessionSubject.ACCOUNT,
      subject: String(account._id),
      role: UserRole.USER,
      email: account.email,
      platformAccount: null,
      client: input.auth.client,
      context: { ...input.context, deviceId: `guardian:${String(input.platform._id)}:${input.context.deviceId}`.slice(0, 120) },
      fingerprint: input.auth.fingerprint,
    });
    return { tokens, account };
  }
}
