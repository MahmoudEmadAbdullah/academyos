import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { AuthService } from 'src/domains/users/auth/auth.service';
import { ApiCheckIdentifierInput } from '../inputs';
import { ApiOtpChallengeResponse } from '../models';

@Resolver()
export class CheckIdentifierMutation {
  constructor(private readonly authService: AuthService) {}

  @Mutation(() => ApiOtpChallengeResponse, {
    name: 'checkIdentifier',
    description: 'أول خطوة في التسجيل — بيتأكد إن المعرّف متاح وبيبعت OTP',
  })
  async checkIdentifier(@Args('input') input: ApiCheckIdentifierInput): Promise<ApiOtpChallengeResponse> {
    const result = await this.authService.checkIdentifier(input);
    return {
      success: true,
      message: result.resent ? 'تم إعادة إرسال رمز التحقق' : 'تم إرسال رمز التحقق',
      ...result,
    };
  }
}
