import { Args, Field, ID, InputType, Mutation, ObjectType, Query, Resolver } from '@nestjs/graphql';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { FindActiveSupportChannelsService, SubmitContactMessageService } from 'src/domains/support/support/services';
import { GatewayContext } from 'src/gateways/shared/context/gateway-context';
import { GqlCtx } from 'src/gateways/shared/decorators';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { CONTACT_MESSAGE_MAX, CONTACT_MESSAGE_MIN, CONTACT_NAME_MAX } from 'src/shared/constants';
import { requestLocale } from 'src/shared/i18n/request-locale';

@ObjectType('ApiSupportText')
export class ApiSupportText {
  @Field(() => String) ar: string;
  @Field(() => String) en: string;
}

@ObjectType('ApiSupportChannel')
export class ApiSupportChannel {
  @Field(() => ID) _id: string;
  @Field(() => String, { description: 'phone · whatsapp · email · address · facebook · instagram · tiktok · youtube · linkedin · x · telegram · website' })
  kind: string;
  @Field(() => ApiSupportText, { nullable: true, description: 'عنوان مخصّص — فاضي = اسم النوع' }) label: ApiSupportText | null;
  @Field(() => String, { description: 'متطبّعة: الهاتف E.164، والرابط بـhttps' }) value: string;
  @Field(() => String, { nullable: true, description: 'العنوان بالإنجليزي — فاضي = value' }) valueEn: string | null;
}

@ObjectType('ApiSupportChannelsResponse')
export class ApiSupportChannelsResponse extends BaseResponse {
  @Field(() => [ApiSupportChannel]) channels: ApiSupportChannel[];
}

@InputType('ApiSendContactMessageInput')
export class ApiSendContactMessageInput {
  @Field(() => String) @IsString() @MinLength(1) @MaxLength(CONTACT_NAME_MAX) name: string;
  @Field(() => String) @IsEmail({}, { message: 'البريد الإلكتروني غير صالح' }) @MaxLength(200) email: string;
  @Field(() => String, { description: 'رقم مصري — بمفتاح +20 أو من غيره' }) @IsString() @MinLength(6) @MaxLength(20) phone: string;
  @Field(() => String) @IsString() @MinLength(CONTACT_MESSAGE_MIN) @MaxLength(CONTACT_MESSAGE_MAX) message: string;
}

@Resolver()
export class SupportResolver {
  constructor(
    private readonly findActiveSupportChannelsService: FindActiveSupportChannelsService,
    private readonly submitContactMessageService: SubmitContactMessageService,
  ) {}

  @Query(() => ApiSupportChannelsResponse, { name: 'supportChannels', description: 'وسائل التواصل الفعّالة بترتيبها' })
  async supportChannels(): Promise<ApiSupportChannelsResponse> {
    const rows = await this.findActiveSupportChannelsService.execute();
    return {
      success: true,
      message: 'تم جلب وسائل التواصل',
      channels: rows.map((row) => ({ _id: String(row._id), kind: row.kind, label: row.label ?? null, value: row.value, valueEn: row.valueEn ?? null })),
    };
  }

  @Mutation(() => BaseResponse, { name: 'sendContactMessage', description: 'رسالة من نموذج «تواصل معنا» — البريد والهاتف المصري إجباريان' })
  async sendContactMessage(@Args('input') input: ApiSendContactMessageInput, @GqlCtx() ctx: GatewayContext): Promise<BaseResponse> {
    await this.submitContactMessageService.execute({ ...input, locale: requestLocale() ?? 'ar', ip: ctx.fingerprint.ip ?? null });
    return { success: true, message: 'تم إرسال رسالتك' };
  }
}
