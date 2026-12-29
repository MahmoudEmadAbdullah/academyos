import { Args, Field, InputType, Mutation, ObjectType, Resolver } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength, ValidateNested } from 'class-validator';
import { RedeemImpersonationService } from 'src/domains/users/admin-auth/admin-impersonation/services';
import { AuthContext } from 'src/domains/users/auth/dto/auth-context.dto';
import { AuthCtx } from 'src/gateways/shared/decorators';
import { ApiClientContextInput } from '../inputs/client-context.input';
import { ApiAuthResponse } from '../models';

@InputType('ApiRedeemImpersonationInput')
export class ApiRedeemImpersonationInput {
  @Field(() => String, { description: 'رمز التسليم من رابط جلسة الدعم — مرّة واحدة' })
  @IsString() @IsNotEmpty() @MaxLength(200)
  code: string;

  @Field(() => ApiClientContextInput)
  @ValidateNested() @Type(() => ApiClientContextInput)
  context: ApiClientContextInput;
}

@ObjectType('ApiImpersonationResponse')
export class ApiImpersonationResponse extends ApiAuthResponse {
  @Field(() => String, { description: 'النطاق الفرعي للمنصّة اللي الجلسة مربوطة بيها' }) platform: string;
}

@Resolver()
export class RedeemImpersonationMutation {
  constructor(private readonly redeemImpersonationService: RedeemImpersonationService) {}

  @Mutation(() => ApiImpersonationResponse, {
    name: 'redeemImpersonation',
    description: 'بيبدّل رمز جلسة الدعم بجلسة مؤقّتة بهوية مالك المنصّة',
  })
  async redeemImpersonation(
    @Args('input') input: ApiRedeemImpersonationInput,
    @AuthCtx() auth: AuthContext,
  ): Promise<ApiImpersonationResponse> {
    const { user, tokens, session, subdomain } = await this.redeemImpersonationService.execute({ code: input.code, context: input.context, auth });
    return { success: true, message: 'تم فتح جلسة الدعم', user, tokens, session, platform: subdomain } as unknown as ApiImpersonationResponse;
  }
}
