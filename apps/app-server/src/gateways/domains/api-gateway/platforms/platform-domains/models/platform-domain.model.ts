import { Field, ID, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';

@ObjectType('ApiPlatformDomain')
export class ApiPlatformDomain {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => ID) platform: string;
  @Field(() => String) domain: string;
  @Field(() => String, { description: 'قيمة الـ TXT record' }) verificationCode: string;
  @Field(() => String, { description: 'اسم الـ TXT record' }) verificationRecordName: string;
  @Field(() => Boolean) verified: boolean;
  @Field(() => Date, { nullable: true }) verifiedAt: Date | null;
  @Field(() => Boolean) enabled: boolean;
  @Field(() => Boolean) primary: boolean;
  @Field(() => Boolean) www: boolean;
  @Field(() => Boolean) ssl: boolean;
  @Field(() => Date, { nullable: true }) createdAt?: Date;
}

@ObjectType('ApiPlatformDomainResponse')
export class ApiPlatformDomainResponse extends BaseResponse {
  @Field(() => ApiPlatformDomain) domain: ApiPlatformDomain;
}

@ObjectType('ApiPlatformDomainsResponse')
export class ApiPlatformDomainsResponse extends BaseResponse {
  @Field(() => [ApiPlatformDomain]) data: ApiPlatformDomain[];
}
