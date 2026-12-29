import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { AuthService } from 'src/domains/users/auth/auth.service';
import { ApiResetPasswordInput } from '../inputs';
import { ApiResetPasswordResponse } from '../models';

@Resolver()
export class ResetPasswordMutation {
  constructor(private readonly authService: AuthService) {}

  @Mutation(() => ApiResetPasswordResponse, {
    name: 'resetPassword',
    description: 'بيغيّر الباسورد وبيقفل كل الجلسات — المستخدم يسجّل دخول من جديد',
  })
  async resetPassword(@Args('input') input: ApiResetPasswordInput): Promise<ApiResetPasswordResponse> {
    const result = await this.authService.resetPassword(input);
    return { success: true, ...result };
  }
}
