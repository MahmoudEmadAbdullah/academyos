import { ForbiddenException, Injectable } from '@nestjs/common';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import {
  ConsumeVerifiedOtpService,
  VerifyOtpCodeService,
} from 'src/domains/users/verification/services';
import { CreateSessionService } from 'src/domains/users/auth/sessions/services';
import { ClientContextDto } from 'src/domains/users/auth/sessions/dto/client-context.dto';
import { toSessionSummary } from 'src/domains/users/auth/sessions/dto/session.types';
import { AuthContext } from 'src/domains/users/auth/dto/auth-context.dto';
import { FindOrCreateAccountService } from '../../accounts/services';
import { EnrollAccountService } from '../../platform-accounts/services';
import {
  PlatformAccountSource,
  PlatformAccountStatus,
  SessionSubject,
  UserRole,
} from '@academyos/enums';

export interface CompleteAuthResult {
  tokens: Awaited<ReturnType<CreateSessionService['execute']>>['tokens'];
  session: ReturnType<typeof toSessionSummary>;
  account: Record<string, unknown>;
  platformAccount: Record<string, unknown>;
  isNewToPlatform: boolean;
}

@Injectable()
export class CompleteAccountAuthService {
  constructor(
    private readonly verifyOtpCodeService: VerifyOtpCodeService,
    private readonly consumeVerifiedOtpService: ConsumeVerifiedOtpService,
    private readonly findOrCreateAccountService: FindOrCreateAccountService,
    private readonly enrollAccountService: EnrollAccountService,
    private readonly createSessionService: CreateSessionService,
  ) {}

  async execute(input: {
    platform: PlatformDocument;
    otpId: string;
    code: string;
    fullname?: string | null;
    context: ClientContextDto;
    auth: AuthContext;
  }): Promise<CompleteAuthResult> {
    const { platform, otpId, code, fullname, context, auth } = input;

    const otp = await this.verifyOtpCodeService.execute({
      otpId,
      code,
      platform: String(platform._id),
    });

    await this.consumeVerifiedOtpService.execute(otpId);

    const account = await this.findOrCreateAccountService.byEmail(
      otp.identifier,
      fullname ?? undefined,
    );

    if (account.blocked) {
      throw new ForbiddenException('حسابك موقوف — تواصل مع الدعم');
    }

    if (!account.emailVerified) {
      account.emailVerified = true;
      await account.save();
    }

    const { platformAccount, created } = await this.enrollAccountService.execute({
      platform: String(platform._id),
      account: String(account._id),
      displayName: fullname ?? account.fullname,
      source: PlatformAccountSource.SELF,
    });

    if (platformAccount.status === PlatformAccountStatus.SUSPENDED) {
      throw new ForbiddenException('حسابك في هذه المنصّة موقوف');
    }

    const { session, tokens } = await this.createSessionService.execute({
      subjectType: SessionSubject.ACCOUNT,
      subject: String(account._id),
      role: UserRole.USER,
      email: account.email,
      platformAccount: String(platformAccount._id),
      client: auth.client,
      context,
      fingerprint: auth.fingerprint,
    });

    return {
      tokens,
      session: toSessionSummary(session),
      account: account.toObject(),
      platformAccount: platformAccount.toObject(),
      isNewToPlatform: created,
    };
  }
}
