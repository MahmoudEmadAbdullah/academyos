import { UseGuards } from '@nestjs/common';
import { Mutation, Resolver } from '@nestjs/graphql';
import { Response } from 'express';
import { AuthService } from 'src/domains/users/auth/auth.service';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { CurrentUser, GqlRes } from 'src/gateways/shared/decorators';
import { AuthUser } from 'src/gateways/shared/context/gateway-context';
import { ApiLogoutResponse } from '../models';
import { TokenTransportService } from '../services/token-transport.service';

@Resolver()
export class LogoutMutation {
  constructor(
    private readonly authService: AuthService,
    private readonly tokenTransport: TokenTransportService,
  ) {}

  @UseGuards(GqlAuthGuard)
  @Mutation(() => ApiLogoutResponse, { name: 'logout', description: 'بيقفل الجلسة الحالية' })
  async logout(@CurrentUser() user: AuthUser, @GqlRes() res: Response): Promise<ApiLogoutResponse> {
    const result = await this.authService.logout(user._id, user.sessionId);
    this.tokenTransport.clear(res);
    return { success: true, ...result };
  }
}
