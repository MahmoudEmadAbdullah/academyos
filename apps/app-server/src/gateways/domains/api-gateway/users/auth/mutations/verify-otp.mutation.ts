import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { AuthService } from 'src/domains/users/auth/auth.service';
import { ApiVerifyOtpInput } from '../inputs';
import { ApiVerifyOtpResponse } from '../models';

@Resolver()
export class VerifyOtpMutation {
  constructor(private readonly authService: AuthService) {}

  @Mutation(() => ApiVerifyOtpResponse, {
    name: 'verifyOtp',
    description: 'بيتحقق من الـ OTP وبيرجّع verified token لخطوة register',
  })
  async verifyOtp(@Args('input') input: ApiVerifyOtpInput): Promise<ApiVerifyOtpResponse> {
    const result = await this.authService.verifyOtp(input);
    return { success: true, message: 'تم التحقق بنجاح', ...result };
  }
}
