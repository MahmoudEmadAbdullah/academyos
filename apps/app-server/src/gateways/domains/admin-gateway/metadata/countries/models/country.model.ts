import { Field, ID, ObjectType } from '@nestjs/graphql';
import { AdminCurrency } from '../../currencies/models/currency.model';

@ObjectType('AdminCountryImage')
export class AdminCountryImage {
  @Field(() => String) image: string;
  @Field(() => String, { nullable: true }) imageUrl?: string;
}

@ObjectType('AdminCountry')
export class AdminCountry {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => String) name: string;
  @Field(() => String) code: string;
  @Field(() => AdminCountryImage) image: AdminCountryImage;
  @Field(() => String, { nullable: true }) continent?: string;
  @Field(() => String, { nullable: true }) capital?: string;
  @Field(() => String, { nullable: true }) phonekey?: string;
  @Field(() => AdminCurrency, { nullable: true }) currency?: AdminCurrency | null;
  @Field(() => Boolean) active: boolean;
  @Field(() => Date, { nullable: true }) createdAt?: Date;
  @Field(() => Date, { nullable: true }) updatedAt?: Date;
}
