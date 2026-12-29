import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { AuthService } from 'src/domains/users/auth/auth.service';
import { RefreshCookieService } from 'src/domains/users/auth/sessions/services';
import { GqlCtx } from 'src/gateways/shared/decorators';
import { GatewayContext } from 'src/gateways/shared/context/gateway-context';
import { ApiRefreshTokenInput } from '../inputs';
import { ApiRefreshResponse } from '../models';
import { TokenTransportService } from '../services/token-transport.service';

@Resolver()
export class RefreshMutation {
  constructor(
    private readonly authService: AuthService,
    private readonly refreshCookie: RefreshCookieService,
    private readonly tokenTransport: TokenTransportService,
  ) {}

  @Mutation(() => ApiRefreshResponse, {
    name: 'refresh',
    description: 'بيجدّد توكن الوصول ويدوّر توكن التجديد',
  })
  async refresh(
    @Args('input', { type: () => ApiRefreshTokenInput, nullable: true })
    input: ApiRefreshTokenInput | null,
    @GqlCtx() ctx: GatewayContext,
  ): Promise<ApiRefreshResponse> {
    const refreshToken = this.refreshCookie.resolve(ctx.req, input?.refreshToken);
    const { tokens } = await this.authService.refresh(refreshToken, ctx.fingerprint);

    return {
      success: true,
      message: 'تم تجديد الجلسة',
      tokens: this.tokenTransport.deliver(tokens, ctx.res),
    };
  }
}
