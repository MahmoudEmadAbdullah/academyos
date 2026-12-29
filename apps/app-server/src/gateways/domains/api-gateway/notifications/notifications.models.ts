import { Field, ID, InputType, Int, ObjectType } from '@nestjs/graphql';
import { ArrayMaxSize, IsArray, IsBoolean, IsOptional, IsString } from 'class-validator';
import { NOTIFICATIONS_MARK_MAX } from 'src/shared/constants';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';

@ObjectType('ApiNotification')
export class ApiNotification {
  @Field(() => ID) _id: string;
  @Field(() => String, { description: 'نوع ثابت من الكتالوج (order.needs_review …)' }) type: string;
  @Field(() => String) title: string;
  @Field(() => String) body: string;
  @Field(() => String, { nullable: true, description: 'مسار نسبي داخل لوحة المنصّة' }) link: string | null;
  @Field(() => String, { description: 'normal · high' }) urgency: string;
  @Field(() => Date, { nullable: true }) readAt: Date | null;
  @Field(() => Date) createdAt: Date;
}

@ObjectType('ApiNotificationsResponse')
export class ApiNotificationsResponse extends BaseResponse {
  @Field(() => [ApiNotification]) items: ApiNotification[];
  @Field(() => Boolean) hasMore: boolean;
  @Field(() => Int, { description: 'غير المقروء في المنصّة — بنفس قيد القايمة' }) unread: number;
}

@ObjectType('ApiUnreadNotificationsResponse')
export class ApiUnreadNotificationsResponse extends BaseResponse {
  @Field(() => Int) unread: number;
}

@InputType('ApiMarkNotificationsReadInput')
export class ApiMarkNotificationsReadInput {
  @Field(() => [ID], { nullable: true, description: 'فاضي مع all = كل إشعارات المنصّة' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(NOTIFICATIONS_MARK_MAX)
  @IsString({ each: true })
  ids?: string[] | null;

  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() all?: boolean | null;
}

@InputType('ApiMarkStudentNotificationsReadInput')
export class ApiMarkStudentNotificationsReadInput {
  @Field(() => String) @IsString() host: string;

  @Field(() => [ID], { nullable: true, description: 'فاضي مع all = كل إشعارات الطالب في المنصّة' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(NOTIFICATIONS_MARK_MAX)
  @IsString({ each: true })
  ids?: string[] | null;

  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() all?: boolean | null;
}

@ObjectType('ApiNotificationPreference')
export class ApiNotificationPreference {
  @Field(() => String) type: string;
  @Field(() => String, { description: 'sales · learning · students · billing' }) group: string;
  @Field(() => String) name: string;
  @Field(() => String, { description: 'امتى بيوصل' }) hint: string;
  @Field(() => Boolean) enabled: boolean;
  @Field(() => Boolean, { description: 'عاجل — مايتقفلش' }) locked: boolean;
}

@ObjectType('ApiNotificationPreferencesResponse')
export class ApiNotificationPreferencesResponse extends BaseResponse {
  @Field(() => [ApiNotificationPreference]) preferences: ApiNotificationPreference[];
}
