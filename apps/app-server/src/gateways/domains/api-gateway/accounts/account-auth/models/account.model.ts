import { Field, ID, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiTokens } from '../../../users/auth/models/tokens.model';
import { ApiSessionSummary } from '../../../users/auth/models/session-summary.model';

@ObjectType('ApiStudent')
export class ApiStudent {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => String, { nullable: true }) email: string | null;
  @Field(() => String, {
    nullable: true,
    description: 'رقم التواصل في المنصّة دي — `null` معناه لازم يكمّله قبل المحتوى',
  })
  phone: string | null;
  @Field(() => String) fullname: string;
  @Field(() => String, { nullable: true }) displayName: string | null;
  @Field(() => String, { nullable: true }) avatarUrl: string | null;
  @Field(() => Date) joinedAt: Date;
  @Field(() => String, { nullable: true, description: 'رقمه في الامتحانات الورقية (الورقة العامّة) — بيتولّد مع أول كشف أرقام' })
  studentCode?: string | null;
}

@ObjectType('ApiStudentAuthResponse')
export class ApiStudentAuthResponse extends BaseResponse {
  @Field(() => ApiStudent) student: ApiStudent;
  @Field(() => ApiTokens) tokens: ApiTokens;
  @Field(() => ApiSessionSummary) session: ApiSessionSummary;
  @Field(() => Boolean, { description: 'أول مرّة يسجّل في المنصّة دي' })
  isNewToPlatform: boolean;
}

@ObjectType('ApiStudentAuthStartResponse')
export class ApiStudentAuthStartResponse extends BaseResponse {
  @Field(() => ID, { description: 'يتبعت مع الرمز في الخطوة اللي بعدها' })
  otpId: string;

  @Field(() => Boolean, { description: 'الرمز اتبعت تاني بدل ما يتعمل جديد' })
  resent: boolean;
}

@ObjectType('ApiStudentResponse')
export class ApiStudentResponse extends BaseResponse {
  @Field(() => ApiStudent) student: ApiStudent;
}

@ObjectType('ApiStudentTokensResponse')
export class ApiStudentTokensResponse extends BaseResponse {
  @Field(() => ApiTokens) tokens: ApiTokens;
}
