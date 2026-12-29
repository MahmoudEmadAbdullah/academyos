import { UseGuards } from '@nestjs/common';
import { Args, Field, ID, InputType, Int, Mutation, ObjectType, Query, Resolver } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsMongoId, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import {
  DeleteContactMessageService,
  DeleteSupportChannelService,
  FindContactMessagesPageService,
  FindSupportChannelsService,
  SaveSupportChannelService,
  UpdateContactMessageService,
} from 'src/domains/support/admin-support/services';
import { CurrentUser, RequireScope } from 'src/gateways/shared/decorators';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { SUPPORT_CHANNEL_LABEL_MAX, SUPPORT_CHANNEL_VALUE_MAX } from 'src/shared/constants';
import { AdminPaginationInput } from '../shared/inputs/pagination.input';
import { AdminPaginationInfo } from '../shared/models/pagination.model';
import {
  CONTACT_MESSAGE_STATUSES,
  CONTACT_NOTE_MAX,
  ContactMessageStatus,
  SUPPORT_CHANNEL_KINDS,
  SupportChannelKind,
} from '@academyos/constants';
import { AdminScope } from '@academyos/enums';

@ObjectType('AdminSupportText')
export class AdminSupportText {
  @Field(() => String) ar: string;
  @Field(() => String) en: string;
}

@ObjectType('AdminSupportChannel')
export class AdminSupportChannel {
  @Field(() => ID) _id: string;
  @Field(() => String) kind: string;
  @Field(() => AdminSupportText, { nullable: true }) label: AdminSupportText | null;
  @Field(() => String) value: string;
  @Field(() => String, { nullable: true }) valueEn: string | null;
  @Field(() => Int) order: number;
  @Field(() => Boolean) active: boolean;
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
}

@ObjectType('AdminSupportChannelsResponse')
export class AdminSupportChannelsResponse extends BaseResponse {
  @Field(() => [AdminSupportChannel]) channels: AdminSupportChannel[];
}

@ObjectType('AdminSupportChannelResponse')
export class AdminSupportChannelResponse extends BaseResponse {
  @Field(() => AdminSupportChannel) channel: AdminSupportChannel;
}

@InputType('AdminSupportTextInput')
export class AdminSupportTextInput {
  @Field(() => String) @IsString() @MaxLength(SUPPORT_CHANNEL_LABEL_MAX) ar: string;
  @Field(() => String) @IsString() @MaxLength(SUPPORT_CHANNEL_LABEL_MAX) en: string;
}

@InputType('AdminSaveSupportChannelInput')
export class AdminSaveSupportChannelInput {
  @Field(() => ID, { nullable: true, description: 'موجود = تعديل، غايب = إنشاء' }) @IsOptional() @IsMongoId() id?: string | null;

  @Field(() => String, { description: SUPPORT_CHANNEL_KINDS.join(' · ') }) @IsIn([...SUPPORT_CHANNEL_KINDS]) kind: SupportChannelKind;

  @Field(() => AdminSupportTextInput, { nullable: true, description: 'عنوان مخصّص باللغتين — فاضي = اسم النوع' })
  @IsOptional() @ValidateNested() @Type(() => AdminSupportTextInput)
  label?: AdminSupportTextInput | null;

  @Field(() => String, { description: 'رقم · بريد · عنوان · رابط — بيتطبّع في الخدمة' }) @IsString() @MaxLength(SUPPORT_CHANNEL_VALUE_MAX) value: string;
  @Field(() => String, { nullable: true, description: 'العنوان بالإنجليزي — للعنوان بس' }) @IsOptional() @IsString() @MaxLength(SUPPORT_CHANNEL_VALUE_MAX) valueEn?: string | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() order?: number | null;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() active?: boolean | null;
}

type ChannelDoc = { _id: unknown; kind: string; label?: { ar: string; en: string } | null; value: string; valueEn?: string | null; order?: number; active?: boolean; createdAt?: Date };

const toChannel = (row: ChannelDoc): AdminSupportChannel => ({
  _id: String(row._id),
  kind: row.kind,
  label: row.label?.ar ? { ar: row.label.ar, en: row.label.en } : null,
  value: row.value,
  valueEn: row.valueEn ?? null,
  order: row.order ?? 0,
  active: Boolean(row.active),
  createdAt: row.createdAt ?? null,
});

@ObjectType('AdminContactHandler')
export class AdminContactHandler {
  @Field(() => ID) _id: string;
  @Field(() => String) name: string;
}

@ObjectType('AdminContactMessage')
export class AdminContactMessage {
  @Field(() => ID) _id: string;
  @Field(() => String) name: string;
  @Field(() => String) email: string;
  @Field(() => String, { description: 'E.164' }) phone: string;
  @Field(() => String) message: string;
  @Field(() => String, { description: CONTACT_MESSAGE_STATUSES.join(' · ') }) status: string;
  @Field(() => String) locale: string;
  @Field(() => String, { nullable: true, description: 'ملاحظة داخلية للفريق' }) note: string | null;
  @Field(() => AdminContactHandler, { nullable: true }) handledBy: AdminContactHandler | null;
  @Field(() => Date, { nullable: true }) handledAt: Date | null;
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
}

@ObjectType('AdminContactMessageCounts')
export class AdminContactMessageCounts {
  @Field(() => Int) all: number;
  @Field(() => Int) new: number;
  @Field(() => Int) read: number;
  @Field(() => Int) replied: number;
  @Field(() => Int) archived: number;
}

@ObjectType('AdminContactMessagesResponse')
export class AdminContactMessagesResponse extends BaseResponse {
  @Field(() => [AdminContactMessage]) data: AdminContactMessage[];
  @Field(() => AdminContactMessageCounts) counts: AdminContactMessageCounts;
  @Field(() => AdminPaginationInfo) pagination: AdminPaginationInfo;
}

@ObjectType('AdminContactMessageResponse')
export class AdminContactMessageResponse extends BaseResponse {
  @Field(() => AdminContactMessage) contactMessage: AdminContactMessage;
}

@InputType('AdminFindContactMessagesInput')
export class AdminFindContactMessagesInput extends AdminPaginationInput {
  @Field(() => String, { nullable: true, description: CONTACT_MESSAGE_STATUSES.join(' · ') })
  @IsOptional() @IsIn([...CONTACT_MESSAGE_STATUSES])
  status?: ContactMessageStatus | null;

  @Field(() => String, { nullable: true, description: 'جزء من الاسم أو البريد أو الهاتف' })
  @IsOptional() @IsString() @MaxLength(120)
  search?: string | null;
}

@InputType('AdminUpdateContactMessageInput')
export class AdminUpdateContactMessageInput {
  @Field(() => ID) @IsMongoId() id: string;

  @Field(() => String, { nullable: true }) @IsOptional() @IsIn([...CONTACT_MESSAGE_STATUSES]) status?: ContactMessageStatus | null;

  @Field(() => String, { nullable: true, description: "'' بيمسح الملاحظة" }) @IsOptional() @IsString() @MaxLength(CONTACT_NOTE_MAX) note?: string | null;
}

type MessageDoc = {
  _id: unknown;
  name: string;
  email: string;
  phone: string;
  message: string;
  status: string;
  locale?: string;
  note?: string | null;
  handledBy?: unknown;
  handledAt?: Date | null;
  createdAt?: Date;
};

const toMessage = (row: MessageDoc): AdminContactMessage => {
  const handler = row.handledBy as { _id?: unknown; fullname?: string } | null;
  return {
    _id: String(row._id),
    name: row.name,
    email: row.email,
    phone: row.phone,
    message: row.message,
    status: row.status,
    locale: row.locale ?? 'ar',
    note: row.note ?? null,
    handledBy: handler && typeof handler === 'object' && handler._id ? { _id: String(handler._id), name: handler.fullname ?? '' } : null,
    handledAt: row.handledAt ?? null,
    createdAt: row.createdAt ?? null,
  };
};

@Resolver()
export class AdminSupportResolver {
  constructor(
    private readonly findSupportChannelsService: FindSupportChannelsService,
    private readonly saveSupportChannelService: SaveSupportChannelService,
    private readonly deleteSupportChannelService: DeleteSupportChannelService,
    private readonly findContactMessagesPageService: FindContactMessagesPageService,
    private readonly updateContactMessageService: UpdateContactMessageService,
    private readonly deleteContactMessageService: DeleteContactMessageService,
  ) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.SUPPORT_READ)
  @Query(() => AdminSupportChannelsResponse, { name: 'supportChannels', description: 'كل وسائل التواصل (الموقوفة كمان) بترتيبها' })
  async supportChannels(): Promise<AdminSupportChannelsResponse> {
    const rows = await this.findSupportChannelsService.execute();
    return { success: true, message: 'تم جلب وسائل التواصل', channels: rows.map((row) => toChannel(row as never)) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.SUPPORT_WRITE)
  @Mutation(() => AdminSupportChannelResponse, { name: 'saveSupportChannel', description: 'إنشاء وسيلة تواصل أو تعديلها — القيمة بتتطبّع' })
  async saveSupportChannel(@Args('input') input: AdminSaveSupportChannelInput): Promise<AdminSupportChannelResponse> {
    const row = await this.saveSupportChannelService.execute(input);
    return { success: true, message: input.id ? 'تم تحديث وسيلة التواصل' : 'تمت إضافة وسيلة التواصل', channel: toChannel(row as never) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.SUPPORT_WRITE)
  @Mutation(() => BaseResponse, { name: 'deleteSupportChannel' })
  async deleteSupportChannel(@Args('id', { type: () => ID }) id: string): Promise<BaseResponse> {
    await this.deleteSupportChannelService.execute(id);
    return { success: true, message: 'تم حذف وسيلة التواصل' };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.SUPPORT_READ)
  @Query(() => AdminContactMessagesResponse, { name: 'contactMessages', description: 'رسائل «تواصل معنا» — الأحدث أولًا، بعدّاد لكل حالة' })
  async contactMessages(
    @Args('input', { type: () => AdminFindContactMessagesInput, nullable: true }) input: AdminFindContactMessagesInput | null,
  ): Promise<AdminContactMessagesResponse> {
    const result = await this.findContactMessagesPageService.execute(input ?? {});
    return { success: true, message: 'تم جلب الرسائل', counts: result.counts, pagination: result.pagination, data: result.data.map((row) => toMessage(row as never)) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.SUPPORT_WRITE)
  @Mutation(() => AdminContactMessageResponse, { name: 'updateContactMessage', description: 'حالة الرسالة أو ملاحظة الفريق — باسم المشرف' })
  async updateContactMessage(@Args('input') input: AdminUpdateContactMessageInput, @CurrentUser('_id') adminId: string): Promise<AdminContactMessageResponse> {
    const row = await this.updateContactMessageService.execute(input, String(adminId));
    return { success: true, message: 'تم تحديث الرسالة', contactMessage: toMessage(row as never) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.SUPPORT_WRITE)
  @Mutation(() => BaseResponse, { name: 'deleteContactMessage' })
  async deleteContactMessage(@Args('id', { type: () => ID }) id: string): Promise<BaseResponse> {
    await this.deleteContactMessageService.execute(id);
    return { success: true, message: 'تم حذف الرسالة' };
  }
}
