import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { AuthService } from 'src/domains/users/auth/auth.service';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { CurrentUser } from 'src/gateways/shared/decorators';
import { ApiConfirmIdentifierInput } from '../inputs';
import { ApiUserResponse } from '../../users/models/user-response.model';

@Resolver()
export class ConfirmIdentifierMutation {
  constructor(private readonly authService: AuthService) {}

  @UseGuards(GqlAuthGuard)
  @Mutation(() => ApiUserResponse, {
    name: 'confirmIdentifier',
    description: 'بيتحقق من الـ OTP وبيثبّت المعرّف على الحساب',
  })
  async confirmIdentifier(
    @CurrentUser('_id') userId: string,
    @Args('input') input: ApiConfirmIdentifierInput,
  ): Promise<ApiUserResponse> {
    const result = await this.authService.confirmIdentifier(userId, input);
    return { success: true, message: 'تم التحقق وإضافة المعرّف بنجاح', ...result };
  }
}
