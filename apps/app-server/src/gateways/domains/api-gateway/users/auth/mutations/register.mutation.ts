import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { AuthService } from 'src/domains/users/auth/auth.service';
import { AuthCtx, GqlRes } from 'src/gateways/shared/decorators';
import { AuthContext } from 'src/domains/users/auth/dto/auth-context.dto';
import { Response } from 'express';
import { ApiRegisterInput } from '../inputs';
import { ApiAuthResponse } from '../models';
import { TokenTransportService } from '../services/token-transport.service';
import { RecordAffiliateReferralService } from 'src/domains/affiliates/affiliates/services';
import { RecordSignupAttributionService } from 'src/domains/marketing/marketing/services';
import { CaptureContactService } from 'src/domains/crm/crm/services';
import { DevicePlatform } from '@academyos/enums';

@Resolver()
export class RegisterMutation {
  constructor(
    private readonly authService: AuthService,
    private readonly tokenTransport: TokenTransportService,
    private readonly recordAffiliateReferralService: RecordAffiliateReferralService,
    private readonly recordSignupAttributionService: RecordSignupAttributionService,
    private readonly captureContactService: CaptureContactService,
  ) {}

  @Mutation(() => ApiAuthResponse, {
    name: 'register',
    description: 'بيكمّل التسجيل بعد verifyOtp وبيفتح جلسة',
  })
  async register(
    @Args('input') input: ApiRegisterInput,
    @AuthCtx() auth: AuthContext,
    @GqlRes() res: Response,
  ): Promise<ApiAuthResponse> {
    const { user, tokens, session } = await this.authService.register(input, auth);
    if (input.referral) {
      void this.recordAffiliateReferralService.execute({
        userId: String((user as { _id: unknown })._id),
        code: input.referral.code,
        via: input.referral.via,
        deviceId: input.context?.deviceId ?? null,
        ip: auth.fingerprint?.ip ?? null,
      });
    }
    const created = user as { _id: unknown; phone?: string | null; email?: string | null };
    void this.recordSignupAttributionService.execute({
      userId: String(created._id),
      method: created.phone && !created.email ? 'phone' : 'email',
      client: input.context?.platform ? (input.context.platform === DevicePlatform.WEB ? 'web' : 'mobile') : null,
      attribution: input.attribution,
      legacyUtm: input.utm as Record<string, unknown> | undefined,
      referral: input.referral?.code ?? null,
    });
    void this.captureContactService.fromSignup(String(created._id));
    return {
      success: true,
      message: 'تم إنشاء الحساب بنجاح',
      user,
      tokens: this.tokenTransport.deliver(tokens, res),
      session,
    };
  }
}
