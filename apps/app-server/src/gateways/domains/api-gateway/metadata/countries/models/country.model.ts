import { Field, ID, ObjectType } from '@nestjs/graphql';
import { ApiCurrency } from '../../currencies/models/currency.model';

@ObjectType('ApiCountryImage')
export class ApiCountryImage {
  @Field(() => String) image: string;
  @Field(() => String, { nullable: true }) imageUrl?: string;
}

@ObjectType('ApiCountry')
export class ApiCountry {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => String) name: string;
  @Field(() => String) code: string;
  @Field(() => ApiCountryImage) image: ApiCountryImage;
  @Field(() => String, { nullable: true }) continent?: string;
  @Field(() => String, { nullable: true }) capital?: string;
  @Field(() => String, { nullable: true }) phonekey?: string;
  @Field(() => ApiCurrency, { nullable: true }) currency?: ApiCurrency | null;
  @Field(() => Boolean) active: boolean;
}
