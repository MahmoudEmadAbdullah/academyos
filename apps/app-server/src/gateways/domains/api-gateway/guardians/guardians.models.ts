import { Field, ID, InputType, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { IsBoolean, IsEnum, IsInt, IsMongoId, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { GUARDIAN_NAME_MAX } from 'src/shared/constants';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiPaginationInfo } from '../shared/models/pagination.model';
import {
  GuardianChannel,
  GuardianConsentBy,
  GuardianMessageKind,
  GuardianMessageStatus,
  GuardianRelation,
  WhatsappConnectionStatus,
  WhatsappTemplateStatus,
} from '@academyos/enums';

registerEnumType(GuardianMessageKind, { name: 'ApiGuardianMessageKind' });
registerEnumType(GuardianChannel, { name: 'ApiGuardianChannel' });
registerEnumType(GuardianMessageStatus, { name: 'ApiGuardianMessageStatus' });
registerEnumType(GuardianConsentBy, { name: 'ApiGuardianConsentBy' });
registerEnumType(GuardianRelation, { name: 'ApiGuardianRelation' });
registerEnumType(WhatsappConnectionStatus, { name: 'ApiWhatsappConnectionStatus' });
registerEnumType(WhatsappTemplateStatus, { name: 'ApiWhatsappTemplateStatus' });

@ObjectType()
export class ApiWhatsappSignup {
  @Field(() => String) appId: string;
  @Field(() => String) configId: string;
  @Field(() => String) graphVersion: string;
}

@ObjectType()
export class ApiWhatsappTemplate {
  @Field(() => GuardianMessageKind) kind: GuardianMessageKind;
  @Field(() => String) language: string;
  @Field(() => WhatsappTemplateStatus) status: WhatsappTemplateStatus;
  @Field(() => String, { nullable: true }) rejectedReason: string | null;
}

@ObjectType({ description: 'من غير توكن ولا رمز تحقّق' })
export class ApiWhatsappConnection {
  @Field(() => String, { nullable: true }) phone: string | null;
  @Field(() => String, { nullable: true }) verifiedName: string | null;
  @Field(() => Boolean) coexistence: boolean;
  @Field(() => WhatsappConnectionStatus) status: WhatsappConnectionStatus;
  @Field(() => [ApiWhatsappTemplate]) templates: ApiWhatsappTemplate[];
  @Field(() => Date, { nullable: true }) lastCheckedAt: Date | null;
}

@ObjectType()
export class ApiWhatsappState {
  @Field(() => ApiWhatsappSignup, { nullable: true, description: 'فاضي = زرار الربط مش متاح على السيرفر ده' }) signup: ApiWhatsappSignup | null;
  @Field(() => ApiWhatsappConnection, { nullable: true }) connection: ApiWhatsappConnection | null;
}

@ObjectType()
export class ApiWhatsappStateResponse extends BaseResponse {
  @Field(() => ApiWhatsappState, { nullable: true }) data?: ApiWhatsappState;
}

@InputType()
export class ApiConnectWhatsappInput {
  @Field(() => String) @IsString() @MaxLength(2048) code: string;
  @Field(() => String) @Matches(/^\d{1,32}$/) wabaId: string;
  @Field(() => String, { nullable: true }) @IsOptional() @Matches(/^\d{1,32}$/) phoneNumberId?: string | null;
  @Field(() => Boolean) @IsBoolean() coexistence: boolean;
}

@ObjectType()
export class ApiGuardianSettings {
  @Field(() => Boolean) examResults: boolean;
  @Field(() => Boolean) monthly: boolean;
  @Field(() => String, { nullable: true, description: 'رقم المنصّة للاستفسار في آخر كل رسالة — فاضي = رابط الموقع' }) contactPhone: string | null;
  @Field(() => Boolean, { description: 'فيه رقم واتساب يبعت — رقم المنصّة أو أكاديمي أو إس، ومن غيرهم البريد بس' }) whatsapp: boolean;
  @Field(() => Boolean, { description: 'التقرير اليومي لأولياء الأمور المرتبطين بحساباتهم' }) dailyReport: boolean;
  @Field(() => String, { description: '«HH:MM» بتوقيت القاهرة' }) dailyReportTime: string;
}

@ObjectType()
export class ApiGuardianSettingsResponse extends BaseResponse {
  @Field(() => ApiGuardianSettings, { nullable: true }) data?: ApiGuardianSettings;
}

@InputType()
export class ApiSaveGuardianSettingsInput {
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() examResults?: boolean;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() monthly?: boolean;
  @Field(() => String, { nullable: true, description: 'فاضي = بيتشال' }) @IsOptional() @IsString() @MaxLength(32) contactPhone?: string | null;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() dailyReport?: boolean;
  @Field(() => String, { nullable: true, description: '«HH:MM» بتوقيت القاهرة بين ١٨:٠٠ و٢١:٠٠' }) @IsOptional() @IsString() @MaxLength(5) dailyReportTime?: string | null;
}

@ObjectType()
export class ApiGuardian {
  @Field(() => String, { nullable: true }) name: string | null;
  @Field(() => GuardianRelation, { nullable: true }) relation: GuardianRelation | null;
  @Field(() => String, { nullable: true }) phone: string | null;
  @Field(() => String, { nullable: true }) email: string | null;
  @Field(() => Date, { nullable: true }) consentAt: Date | null;
  @Field(() => GuardianConsentBy, { nullable: true }) consentBy: GuardianConsentBy | null;
  @Field(() => Date, { nullable: true, description: 'ولي الأمر أوقف الرسائل — بترجع بموافقة جديدة' }) optOutAt: Date | null;
}

@ObjectType()
export class ApiGuardianResponse extends BaseResponse {
  @Field(() => ApiGuardian, { nullable: true }) data?: ApiGuardian | null;
}

@InputType()
export class ApiGuardianContactInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(GUARDIAN_NAME_MAX) name?: string | null;
  @Field(() => GuardianRelation, { nullable: true }) @IsOptional() @IsEnum(GuardianRelation) relation?: GuardianRelation | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(32) phone?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(160) email?: string | null;
  @Field(() => Boolean, { nullable: true, description: 'ولي الأمر وافق على استلام الرسائل' }) @IsOptional() @IsBoolean() consent?: boolean;
}

@InputType()
export class ApiSaveStudentGuardianInput extends ApiGuardianContactInput {
  @Field(() => ID) @IsMongoId() platformAccount: string;
}

@ObjectType()
export class ApiGuardianMessage {
  @Field(() => ID) _id: string;
  @Field(() => ID) platformAccount: string;
  @Field(() => String, { nullable: true }) name: string | null;
  @Field(() => GuardianMessageKind) kind: GuardianMessageKind;
  @Field(() => GuardianChannel, { nullable: true }) channel: GuardianChannel | null;
  @Field(() => GuardianMessageStatus) status: GuardianMessageStatus;
  @Field(() => String, { nullable: true }) error: string | null;
  @Field(() => Date, { nullable: true }) createdAt?: Date;
}

@ObjectType()
export class ApiGuardianMessagesResponse extends BaseResponse {
  @Field(() => [ApiGuardianMessage]) data: ApiGuardianMessage[];
  @Field(() => ApiPaginationInfo) pagination: ApiPaginationInfo;
}

@InputType()
export class ApiGuardianMessagesInput {
  @Field(() => Int, { nullable: true, defaultValue: 1 }) @IsOptional() @IsInt() @Min(1) page?: number;
  @Field(() => Int, { nullable: true, defaultValue: 30 }) @IsOptional() @IsInt() @Min(1) @Max(100) limit?: number;
}
