import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { AuthService } from 'src/domains/users/auth/auth.service';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { CurrentUser } from 'src/gateways/shared/decorators';
import { ApiAddIdentifierInput } from '../inputs';
import { ApiOtpChallengeResponse } from '../models';

@Resolver()
export class AddIdentifierMutation {
  constructor(private readonly authService: AuthService) {}

  @UseGuards(GqlAuthGuard)
  @Mutation(() => ApiOtpChallengeResponse, {
    name: 'addIdentifier',
    description: 'إضافة هاتف/إيميل لحساب موجود — بيبعت OTP، والتثبيت في confirmIdentifier',
  })
  async addIdentifier(
    @CurrentUser('_id') userId: string,
    @Args('input') input: ApiAddIdentifierInput,
  ): Promise<ApiOtpChallengeResponse> {
    const result = await this.authService.addIdentifier(userId, input);
    return {
      success: true,
      message: result.resent ? 'تم إعادة إرسال رمز التحقق' : 'تم إرسال رمز التحقق',
      ...result,
    };
  }
}
