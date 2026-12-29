import { Field, Float, ID, ObjectType } from '@nestjs/graphql';
import { ApiCountry } from '../../countries/models/country.model';

@ObjectType('ApiCity')
export class ApiCity {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) description?: string;
  @Field(() => [Float], { nullable: true, description: '[longitude, latitude]' })
  coordinates: number[] | null;
  @Field(() => ApiCountry, { nullable: true, description: 'populated في cities / city — id بس في citiesByCountry' })
  country?: ApiCountry | null;
  @Field(() => Boolean) active: boolean;
}
