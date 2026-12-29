import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { AcceptStudentInvitesService } from 'src/domains/courses/access/services';
import { Response } from 'express';
import { ResolvePlatformByHostService } from 'src/domains/platforms/platform-resolver/services';
import { AuthContext } from 'src/domains/users/auth/dto/auth-context.dto';
import {
  StartAccountAuthService,
  CompleteAccountAuthService,
  RefreshAccountSessionService,
} from 'src/domains/accounts/account-auth/services';
import { AuthCtx, GqlCtx, GqlRes } from 'src/gateways/shared/decorators';
import { GatewayContext } from 'src/gateways/shared/context/gateway-context';
import { RefreshCookieService } from 'src/domains/users/auth/sessions/services';
import { TokenTransportService } from '../../../users/auth/services/token-transport.service';
import {
  ApiStartStudentAuthInput,
  ApiCompleteStudentAuthInput,
} from '../inputs/account-auth.input';
import {
  ApiStudentAuthResponse,
  ApiStudentAuthStartResponse,
  ApiStudentTokensResponse,
} from '../models/account.model';

@Resolver()
export class StudentAuthMutations {
  constructor(
    private readonly resolvePlatformByHostService: ResolvePlatformByHostService,
    private readonly startAccountAuthService: StartAccountAuthService,
    private readonly completeAccountAuthService: CompleteAccountAuthService,
    private readonly refreshAccountSessionService: RefreshAccountSessionService,
    private readonly refreshCookie: RefreshCookieService,
    private readonly tokenTransport: TokenTransportService,
    private readonly acceptStudentInvitesService: AcceptStudentInvitesService,
  ) {}

  @Mutation(() => ApiStudentAuthStartResponse, {
    name: 'startStudentAuth',
    description: 'بيبعت رمزًا للطالب باسم المنصّة — نفس الرد للجديد والقديم',
  })
  async startStudentAuth(
    @Args('input') input: ApiStartStudentAuthInput,
  ): Promise<ApiStudentAuthStartResponse> {
    const platform = await this.resolvePlatformByHostService.execute(input.host);

    const { otpId, resent } = await this.startAccountAuthService.execute(
      platform,
      input.email,
    );

    return {
      success: true,
      message: resent ? 'أعدنا إرسال الرمز' : 'أرسلنا رمزًا إلى بريدك',
      otpId,
      resent,
    };
  }

  @Mutation(() => ApiStudentAuthResponse, {
    name: 'completeStudentAuth',
    description: 'بيتحقق من الرمز وبيسجّل الطالب ويفتح جلسة مربوطة بالمنصّة',
  })
  async completeStudentAuth(
    @Args('input') input: ApiCompleteStudentAuthInput,
    @AuthCtx() auth: AuthContext,
    @GqlRes() res: Response,
  ): Promise<ApiStudentAuthResponse> {
    const platform = await this.resolvePlatformByHostService.execute(input.host);

    const result = await this.completeAccountAuthService.execute({
      platform,
      otpId: input.otpId,
      code: input.code,
      fullname: input.fullname,
      context: input.context ?? { deviceId: 'web' },
      auth,
    });

    const account = result.account as Record<string, never>;
    const platformAccount = result.platformAccount as Record<string, never>;

    await this.acceptStudentInvitesService.execute(String(platform._id), String(platformAccount._id), account.email);

    return {
      success: true,
      message: result.isNewToPlatform ? 'أهلًا بك' : 'أهلًا بعودتك',
      student: {
        _id: String(platformAccount._id),
        scid: platformAccount.scid,
        email: account.email ?? null,
        phone: platformAccount.phone ?? null,
        fullname: account.fullname,
        displayName: platformAccount.displayName ?? null,
        avatarUrl: null,
        joinedAt: platformAccount.joinedAt,
      },
      tokens: this.tokenTransport.deliver(result.tokens, res),
      session: result.session as never,
      isNewToPlatform: result.isNewToPlatform,
    };
  }

  @Mutation(() => ApiStudentTokensResponse, {
    name: 'refreshStudentSession',
    description: 'تجديد توكن الطالب — بيعيد فحص الحظر والإيقاف',
  })
  async refreshStudentSession(
    @Args('refreshToken', { type: () => String, nullable: true })
    refreshToken: string | null,
    @GqlCtx() ctx: GatewayContext,
  ): Promise<ApiStudentTokensResponse> {
    const token = this.refreshCookie.resolve(ctx.req, refreshToken ?? undefined);

    const { tokens } = await this.refreshAccountSessionService.execute(
      token,
      ctx.fingerprint,
    );

    return {
      success: true,
      message: 'تم التجديد',
      tokens: this.tokenTransport.deliver(tokens, ctx.res),
    };
  }
}
