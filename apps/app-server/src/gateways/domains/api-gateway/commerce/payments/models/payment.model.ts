import { Field, ID, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { PaymentProviderKey, PaymentProviderKind } from '@academyos/enums';

registerEnumType(PaymentProviderKey, { name: 'ApiPaymentProviderKey' });
registerEnumType(PaymentProviderKind, { name: 'ApiPaymentProviderKind' });

@ObjectType('ApiProviderFieldOption')
export class ApiProviderFieldOption {
  @Field(() => String) value: string;
  @Field(() => String) label: string;
}

@ObjectType('ApiProviderField')
export class ApiProviderField {
  @Field(() => String) key: string;
  @Field(() => String) label: string;
  @Field(() => String, { description: 'text · secret · textarea · select' }) type: string;
  @Field(() => Boolean) required: boolean;
  @Field(() => String, { nullable: true }) placeholder: string | null;
  @Field(() => String, { nullable: true }) help: string | null;
  @Field(() => [ApiProviderFieldOption], { nullable: true }) options: ApiProviderFieldOption[] | null;
  @Field(() => Boolean) ltr: boolean;
  @Field(() => Boolean, { description: 'بيظهر للطالب في تعليمات الدفع' }) public: boolean;
}

@ObjectType('ApiSettingValue')
export class ApiSettingValue {
  @Field(() => String) key: string;
  @Field(() => String) value: string;
}

@ObjectType('ApiSecretHint')
export class ApiSecretHint {
  @Field(() => String) key: string;
  @Field(() => String) hint: string;
}

@ObjectType('ApiPaymentInstallation')
export class ApiPaymentInstallation {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => PaymentProviderKey) provider: PaymentProviderKey;
  @Field(() => String, { nullable: true }) label: string | null;
  @Field(() => [ApiSettingValue]) values: ApiSettingValue[];
  @Field(() => [ApiSecretHint]) secrets: ApiSecretHint[];
  @Field(() => Boolean) configured: boolean;
  @Field(() => Boolean) enabled: boolean;
  @Field(() => Int) position: number;
  @Field(() => Date, { nullable: true }) lastTestedAt: Date | null;
  @Field(() => Boolean, { nullable: true, description: '`null` = مااتختبرش من آخر تعديل' }) lastTestOk: boolean | null;
  @Field(() => String, { nullable: true }) lastTestError: string | null;
  @Field(() => Date, { nullable: true }) lastWebhookAt: Date | null;
  @Field(() => String, { nullable: true, description: 'للبوابات — يتحط في لوحة المزوّد' }) webhookUrl: string | null;
  @Field(() => String, { nullable: true, description: 'للبوابات — رجوع الطالب بعد الدفع' }) returnUrl: string | null;
}

@ObjectType('ApiPaymentProvider')
export class ApiPaymentProvider {
  @Field(() => PaymentProviderKey) key: PaymentProviderKey;
  @Field(() => PaymentProviderKind) kind: PaymentProviderKind;
  @Field(() => String) name: string;
  @Field(() => String) tagline: string;
  @Field(() => String) description: string;
  @Field(() => [String]) markets: string[];
  @Field(() => [String], { nullable: true, description: 'العملات المقبولة — `null` = أي عملة' })
  currencies: string[] | null;
  @Field(() => String) brandColor: string;
  @Field(() => String) brandMark: string;
  @Field(() => String, { description: 'مسار الشعار في `public/` عند الواجهتين' }) logo: string;
  @Field(() => [ApiProviderField]) fields: ApiProviderField[];
  @Field(() => [String]) setupSteps: string[];
  @Field(() => Boolean) singleton: boolean;
  @Field(() => [ApiPaymentInstallation]) installations: ApiPaymentInstallation[];
}

@ObjectType('ApiPaymentCatalogResponse')
export class ApiPaymentCatalogResponse extends BaseResponse {
  @Field(() => [ApiPaymentProvider]) providers: ApiPaymentProvider[];
  @Field(() => Boolean, { description: 'مفتاح تشفير المفاتيح متظبّط على السيرفر' }) secretsReady: boolean;
}

@ObjectType('ApiPaymentInstallationResponse')
export class ApiPaymentInstallationResponse extends BaseResponse {
  @Field(() => ApiPaymentInstallation) installation: ApiPaymentInstallation;
}

@ObjectType('ApiPaymentActionResponse')
export class ApiPaymentActionResponse extends BaseResponse {}
