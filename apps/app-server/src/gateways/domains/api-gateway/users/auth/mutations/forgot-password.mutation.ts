import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { AuthService } from 'src/domains/users/auth/auth.service';
import { ApiForgotPasswordInput } from '../inputs';
import { ApiOtpChallengeResponse } from '../models';

@Resolver()
export class ForgotPasswordMutation {
  constructor(private readonly authService: AuthService) {}

  @Mutation(() => ApiOtpChallengeResponse, {
    name: 'forgotPassword',
    description: 'بيبعت OTP لحساب موجود — بعدها verifyOtp ثم resetPassword',
  })
  async forgotPassword(@Args('input') input: ApiForgotPasswordInput): Promise<ApiOtpChallengeResponse> {
    const result = await this.authService.forgotPassword(input);
    return {
      success: true,
      message: result.resent ? 'تم إعادة إرسال رمز التحقق' : 'تم إرسال رمز التحقق',
      ...result,
    };
  }
}
