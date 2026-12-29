import { Field, ID, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiLanguage } from '../../../metadata/languages/models/language.model';

@ObjectType('ApiPlatformLanguage')
export class ApiPlatformLanguage {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => ID) platform: string;
  @Field(() => ApiLanguage) language: ApiLanguage;
  @Field(() => String) locale: string;
  @Field(() => Boolean) isDefault: boolean;
  @Field(() => Boolean) published: boolean;
}

@ObjectType('ApiPlatformLanguageResponse')
export class ApiPlatformLanguageResponse extends BaseResponse {
  @Field(() => ApiPlatformLanguage) platformLanguage: ApiPlatformLanguage;
}

@ObjectType('ApiPlatformLanguagesResponse')
export class ApiPlatformLanguagesResponse extends BaseResponse {
  @Field(() => [ApiPlatformLanguage]) data: ApiPlatformLanguage[];
}
