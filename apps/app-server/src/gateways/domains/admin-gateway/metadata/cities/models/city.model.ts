import { Field, Float, ID, ObjectType } from '@nestjs/graphql';
import { AdminCountry } from '../../countries/models/country.model';

@ObjectType('AdminCity')
export class AdminCity {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) description?: string;
  @Field(() => [Float], { nullable: true, description: '[longitude, latitude]' })
  coordinates: number[] | null;
  @Field(() => AdminCountry, { nullable: true, description: 'populated في cities / city — null في citiesByCountry' })
  country?: AdminCountry | null;
  @Field(() => Boolean) active: boolean;
  @Field(() => Date, { nullable: true }) createdAt?: Date;
  @Field(() => Date, { nullable: true }) updatedAt?: Date;
}
