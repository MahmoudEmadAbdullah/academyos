import { Field, Int, ObjectType } from '@nestjs/graphql';
import { RefreshTransport } from '@academyos/enums';

@ObjectType('ApiTokens')
export class ApiTokens {
  @Field(() => String, { description: 'Authorization: Bearer <accessToken>' })
  accessToken: string;

  @Field(() => String) tokenType: string;

  @Field(() => Int, { description: 'عمر توكن الوصول بالثواني' })
  expiresIn: number;

  @Field(() => String, {
    nullable: true,
    description: 'null لو راح لكوكي httpOnly (الويب) أو في نافذة السماح — كمّل بالتوكن اللي عندك',
  })
  refreshToken: string | null;

  @Field(() => Date, { nullable: true }) refreshExpiresAt: Date | null;

  @Field(() => RefreshTransport) refreshTransport: RefreshTransport;

  @Field(() => String, {
    nullable: true,
    description: 'الويب بس — يتبعت في هيدر x-csrf-token مع refresh',
  })
  csrfToken?: string | null;
}
