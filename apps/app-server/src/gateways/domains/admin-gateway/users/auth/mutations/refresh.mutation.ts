import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { AuthService } from 'src/domains/users/auth/auth.service';
import { RefreshCookieService } from 'src/domains/users/auth/sessions/services';
import { GqlCtx } from 'src/gateways/shared/decorators';
import { GatewayContext } from 'src/gateways/shared/context/gateway-context';
import { AdminRefreshTokenInput } from '../inputs';
import { AdminRefreshResponse } from '../models';
import { AdminTokenTransportService } from '../services/token-transport.service';

@Resolver()
export class RefreshMutation {
  constructor(
    private readonly authService: AuthService,
    private readonly refreshCookie: RefreshCookieService,
    private readonly tokenTransport: AdminTokenTransportService,
  ) {}

  @Mutation(() => AdminRefreshResponse, { name: 'refresh' })
  async refresh(
    @Args('input', { type: () => AdminRefreshTokenInput, nullable: true })
    input: AdminRefreshTokenInput | null,
    @GqlCtx() ctx: GatewayContext,
  ): Promise<AdminRefreshResponse> {
    const refreshToken = this.refreshCookie.resolve(ctx.req, input?.refreshToken);
    const { tokens } = await this.authService.refresh(refreshToken, ctx.fingerprint);

    return { success: true, message: 'تم تجديد الجلسة', tokens: this.tokenTransport.deliver(tokens, ctx.res) };
  }
}
