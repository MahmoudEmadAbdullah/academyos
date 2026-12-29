import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';

@ObjectType('ApiLanguage')
export class ApiLanguage {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => String) code: string;
  @Field(() => String) title: string;
  @Field(() => String) nativeName: string;
  @Field(() => Boolean) rtl: boolean;
  @Field(() => Boolean) active: boolean;
  @Field(() => Int) displayOrder: number;
}

@ObjectType('ApiLanguagesResponse')
export class ApiLanguagesResponse extends BaseResponse {
  @Field(() => [ApiLanguage]) data: ApiLanguage[];
}
