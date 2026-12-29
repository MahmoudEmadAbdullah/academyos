import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { Response } from 'express';
import { AuthService } from 'src/domains/users/auth/auth.service';
import { AuthContext } from 'src/domains/users/auth/dto/auth-context.dto';
import { AuthCtx, GqlRes } from 'src/gateways/shared/decorators';
import { ApiLoginInput } from '../inputs';
import { ApiAuthResponse } from '../models';
import { TokenTransportService } from '../services/token-transport.service';

@Resolver()
export class LoginMutation {
  constructor(
    private readonly authService: AuthService,
    private readonly tokenTransport: TokenTransportService,
  ) {}

  @Mutation(() => ApiAuthResponse, { name: 'login' })
  async login(
    @Args('input') input: ApiLoginInput,
    @AuthCtx() auth: AuthContext,
    @GqlRes() res: Response,
  ): Promise<ApiAuthResponse> {
    const { user, tokens, session } = await this.authService.login(input, auth);
    return {
      success: true,
      message: 'تم تسجيل الدخول بنجاح',
      user,
      tokens: this.tokenTransport.deliver(tokens, res),
      session,
    };
  }
}
