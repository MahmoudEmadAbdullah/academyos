import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AdminPaginationInfo } from '../../../shared/models/pagination.model';

@ObjectType('AdminLanguage')
export class AdminLanguage {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => String) code: string;
  @Field(() => String) title: string;
  @Field(() => String) nativeName: string;
  @Field(() => Boolean) rtl: boolean;
  @Field(() => Boolean) active: boolean;
  @Field(() => Int) displayOrder: number;
  @Field(() => Date, { nullable: true }) createdAt?: Date;
}

@ObjectType('AdminLanguageResponse')
export class AdminLanguageResponse extends BaseResponse {
  @Field(() => AdminLanguage) language: AdminLanguage;
}

@ObjectType('AdminLanguagesResponse')
export class AdminLanguagesResponse extends BaseResponse {
  @Field(() => [AdminLanguage]) data: AdminLanguage[];
  @Field(() => AdminPaginationInfo) pagination: AdminPaginationInfo;
}
