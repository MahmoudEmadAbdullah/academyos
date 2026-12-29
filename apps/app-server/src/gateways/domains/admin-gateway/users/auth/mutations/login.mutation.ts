import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { AdminLoginService } from 'src/domains/users/admin-auth/admin-login/services';
import { GqlCtx } from 'src/gateways/shared/decorators';
import { GatewayContext } from 'src/gateways/shared/context/gateway-context';
import { AdminLoginInput } from '../inputs';
import { AdminAuthResponse } from '../models';
import { AdminTokenTransportService } from '../services/token-transport.service';

@Resolver()
export class LoginMutation {
  constructor(
    private readonly adminLoginService: AdminLoginService,
    private readonly tokenTransport: AdminTokenTransportService,
  ) {}

  @Mutation(() => AdminAuthResponse, { name: 'login', description: 'دخول الداشبورد — لازم الحساب يكون عليه دور إداري' })
  async login(@Args('input') input: AdminLoginInput, @GqlCtx() ctx: GatewayContext): Promise<AdminAuthResponse> {
    const { user, admin, tokens, session } = await this.adminLoginService.execute(input, ctx.fingerprint);

    return {
      success: true,
      message: 'تم تسجيل الدخول بنجاح',
      user,
      admin,
      tokens: this.tokenTransport.deliver(tokens, ctx.res),
      session,
    };
  }
}
