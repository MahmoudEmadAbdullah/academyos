import { UseGuards } from '@nestjs/common';
import { Mutation, Resolver } from '@nestjs/graphql';
import { Response } from 'express';
import { AuthService } from 'src/domains/users/auth/auth.service';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { CurrentUser, GqlRes } from 'src/gateways/shared/decorators';
import { AdminLogoutResponse } from '../models';
import { AdminTokenTransportService } from '../services/token-transport.service';

@Resolver()
export class LogoutAllMutation {
  constructor(
    private readonly authService: AuthService,
    private readonly tokenTransport: AdminTokenTransportService,
  ) {}

  @UseGuards(GqlAuthGuard)
  @Mutation(() => AdminLogoutResponse, { name: 'logoutAll' })
  async logoutAll(@CurrentUser('_id') userId: string, @GqlRes() res: Response): Promise<AdminLogoutResponse> {
    const result = await this.authService.logoutAll(userId);
    this.tokenTransport.clear(res);
    return { success: true, ...result };
  }
}
