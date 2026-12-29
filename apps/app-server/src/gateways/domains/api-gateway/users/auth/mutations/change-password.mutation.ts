import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { AuthService } from 'src/domains/users/auth/auth.service';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { CurrentUser } from 'src/gateways/shared/decorators';
import { AuthUser } from 'src/gateways/shared/context/gateway-context';
import { ApiChangePasswordInput } from '../inputs';
import { ApiChangePasswordResponse } from '../models';

@Resolver()
export class ChangePasswordMutation {
  constructor(private readonly authService: AuthService) {}

  @UseGuards(GqlAuthGuard)
  @Mutation(() => ApiChangePasswordResponse, {
    name: 'changePassword',
    description: 'بالباسورد الحالي — بيقفل الجلسات التانية ويسيب الحالية',
  })
  async changePassword(@Args('input') input: ApiChangePasswordInput, @CurrentUser() user: AuthUser): Promise<ApiChangePasswordResponse> {
    const result = await this.authService.changePassword(user._id, user.sessionId, input);
    return { success: true, ...result };
  }
}
