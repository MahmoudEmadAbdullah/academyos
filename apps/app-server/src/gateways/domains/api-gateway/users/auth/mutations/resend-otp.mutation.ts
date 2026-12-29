import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { AuthService } from 'src/domains/users/auth/auth.service';
import { ApiResendOtpInput } from '../inputs';
import { ApiOtpChallengeResponse } from '../models';

@Resolver()
export class ResendOtpMutation {
  constructor(private readonly authService: AuthService) {}

  @Mutation(() => ApiOtpChallengeResponse, { name: 'resendOtp' })
  async resendOtp(@Args('input') input: ApiResendOtpInput): Promise<ApiOtpChallengeResponse> {
    const result = await this.authService.resendOtp(input);
    return { success: true, message: 'تم إعادة إرسال رمز التحقق', ...result };
  }
}
