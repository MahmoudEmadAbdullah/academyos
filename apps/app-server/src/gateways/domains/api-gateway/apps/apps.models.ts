import { Field, ID, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import {
  AppCategory,
  AppState,
  MeetingProvider,
  PaymentProviderKey,
  PaymentProviderKind,
} from '@academyos/enums';

registerEnumType(AppCategory, { name: 'ApiAppCategory' });
registerEnumType(AppState, { name: 'ApiAppState' });

@ObjectType('ApiAppPayment')
export class ApiAppPayment {
  @Field(() => PaymentProviderKey) key: PaymentProviderKey;
  @Field(() => PaymentProviderKind) kind: PaymentProviderKind;
  @Field(() => String) name: string;
  @Field(() => String) tagline: string;
  @Field(() => String) description: string;
  @Field(() => [String]) markets: string[];
  @Field(() => [String], { nullable: true }) currencies: string[] | null;
  @Field(() => String) brandColor: string;
  @Field(() => String) brandMark: string;
  @Field(() => String) logo: string;
  @Field(() => Boolean) singleton: boolean;
}

@ObjectType('ApiAppMeeting')
export class ApiAppMeeting {
  @Field(() => MeetingProvider) provider: MeetingProvider;
  @Field(() => Int) freeLimitMin: number;
  @Field(() => String, { nullable: true }) email: string | null;
  @Field(() => String, { nullable: true }) displayName: string | null;
  @Field(() => Boolean, { nullable: true }) freeTier: boolean | null;
}

@ObjectType('ApiAppWhatsapp')
export class ApiAppWhatsapp {
  @Field(() => String, { nullable: true }) phone: string | null;
  @Field(() => String, { nullable: true }) verifiedName: string | null;
}

@ObjectType('ApiPlatformApp')
export class ApiPlatformApp {
  @Field(() => ID, { description: '`payment:<مزوّد>` · `whatsapp` · `meeting:<مزوّد>`' }) id: string;
  @Field(() => AppCategory) category: AppCategory;
  @Field(() => AppState) state: AppState;
  @Field(() => Boolean, { description: 'العضو يقدر يثبّت أو يربط في القسم ده' }) editable: boolean;
  @Field(() => Boolean) isNew: boolean;
  @Field(() => [ID], { description: 'تثبيتات طريقة الدفع بالترتيب — الأول صفحة إدارتها' }) installationIds: string[];
  @Field(() => ApiAppPayment, { nullable: true }) payment: ApiAppPayment | null;
  @Field(() => ApiAppMeeting, { nullable: true }) meeting: ApiAppMeeting | null;
  @Field(() => ApiAppWhatsapp, { nullable: true }) whatsapp: ApiAppWhatsapp | null;
}

@ObjectType('ApiPlatformAppsResponse')
export class ApiPlatformAppsResponse extends BaseResponse {
  @Field(() => [ApiPlatformApp]) apps: ApiPlatformApp[];
}
