import { Field, ID, ObjectType } from '@nestjs/graphql';

@ObjectType('AdminCurrency')
export class AdminCurrency {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => String) title: string;
  @Field(() => String) currencyCode: string;
  @Field(() => String) currencySymbol: string;
  @Field(() => Boolean) active: boolean;
}
