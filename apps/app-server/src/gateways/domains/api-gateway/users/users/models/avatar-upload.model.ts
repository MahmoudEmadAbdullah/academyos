import { Field, Int, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';

@ObjectType('ApiAvatarUploadResponse')
export class ApiAvatarUploadResponse extends BaseResponse {
  @Field(() => String, {
    description: 'PUT الصورة هنا بنفس `Content-Type` وحجمها بالظبط',
  })
  uploadUrl: string;

  @Field(() => String, { description: 'بيتبعت في `confirmAvatarUpload`' })
  key: string;

  @Field(() => Int)
  expiresInSec: number;
}
