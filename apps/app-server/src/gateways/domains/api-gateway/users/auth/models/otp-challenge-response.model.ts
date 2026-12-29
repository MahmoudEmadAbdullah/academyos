import { Field, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';

@ObjectType('ApiOtpChallengeResponse')
export class ApiOtpChallengeResponse extends BaseResponse {
  @Field(() => String, { description: 'challenge token — بيتبعت مع الـ OTP في الخطوة الجاية' })
  token: string;

  @Field(() => Boolean, { description: 'الكود اتبعت تاني بدل ما يتعمل جديد' })
  resent: boolean;
}
