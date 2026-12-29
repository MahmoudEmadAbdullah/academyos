import { Field, Int, ObjectType } from '@nestjs/graphql';
import { RefreshTransport } from '@academyos/enums';

@ObjectType('AdminTokens')
export class AdminTokens {
  @Field(() => String) accessToken: string;
  @Field(() => String) tokenType: string;
  @Field(() => Int) expiresIn: number;
  @Field(() => String, { nullable: true }) refreshToken: string | null;
  @Field(() => Date, { nullable: true }) refreshExpiresAt: Date | null;
  @Field(() => RefreshTransport) refreshTransport: RefreshTransport;
  @Field(() => String, { nullable: true, description: 'يتبعت في هيدر x-csrf-token مع refresh' })
  csrfToken?: string | null;
}
