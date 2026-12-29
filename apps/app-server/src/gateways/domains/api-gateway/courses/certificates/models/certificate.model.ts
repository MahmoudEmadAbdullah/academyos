import { Field, ID, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiPaginationInfo } from '../../../shared/models/pagination.model';

@ObjectType('ApiCertificate')
export class ApiCertificate {
  @Field(() => String, { description: 'بشُرَط للعرض — `ABCD-EFGH-JKLM`' }) code: string;
  @Field(() => String, { description: 'بلا شُرَط — للروابط' }) rawCode: string;
  @Field(() => String) studentNameAr: string;
  @Field(() => String) studentNameEn: string;
  @Field(() => String, { description: 'لقطة وقت الإصدار — نفس العنوان في النسختين' })
  courseTitle: string;
  @Field(() => String, { description: 'اسم المنصّة المانحة' }) platformName: string;
  @Field(() => Date) issuedAt: Date;
}

@ObjectType('ApiCertificateResponse')
export class ApiCertificateResponse extends BaseResponse {
  @Field(() => ApiCertificate) certificate: ApiCertificate;
}

@ObjectType('ApiCertificatesResponse')
export class ApiCertificatesResponse extends BaseResponse {
  @Field(() => [ApiCertificate]) certificates: ApiCertificate[];
}

@ObjectType('ApiCertificateStudent')
export class ApiCertificateStudent {
  @Field(() => ID) _id: string;
  @Field(() => String, { nullable: true }) phone: string | null;
  @Field(() => String, { nullable: true }) email: string | null;
}

@ObjectType('ApiPlatformCertificate')
export class ApiPlatformCertificate extends ApiCertificate {
  @Field(() => ApiCertificateStudent) student: ApiCertificateStudent;
}

@ObjectType('ApiPlatformCertificatesResponse')
export class ApiPlatformCertificatesResponse extends BaseResponse {
  @Field(() => [ApiPlatformCertificate]) data: ApiPlatformCertificate[];
  @Field(() => ApiPaginationInfo) pagination: ApiPaginationInfo;
}
