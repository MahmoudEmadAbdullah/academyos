import { Field, Float, ID, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiPaginationInfo } from '../../../shared/models/pagination.model';
import { ApiActivityChange } from './overview-activity.model';
import { EventActorType, EventRecordType } from '@academyos/enums';

@ObjectType()
export class ApiEventActor {
  @Field(() => EventActorType) kind: EventActorType;
  @Field(() => ID, { nullable: true }) id: string | null;
  @Field(() => String, { nullable: true }) name: string | null;
}

@ObjectType()
export class ApiEventEntity {
  @Field(() => String) kind: string;
  @Field(() => String) id: string;
}

@ObjectType()
export class ApiPlatformOperation {
  @Field(() => String, {
    description:
      'القسم: students · attendance · money · content · schedule · team · settings',
  })
  area: string;
  @Field(() => String, { nullable: true, description: 'اسم الطالب المقصود' })
  account: string | null;
  @Field(() => String, { nullable: true }) subject: string | null;
  @Field(() => String, { nullable: true }) context: string | null;
  @Field(() => [ApiActivityChange]) changes: ApiActivityChange[];
  @Field(() => String, { nullable: true }) reason: string | null;
  @Field(() => Boolean, { description: 'المنفّذ مالك المنصّة' }) owner: boolean;
  @Field(() => Boolean, { description: 'اتعملت في جلسة دعم من فريق أكاديمي أو إس' })
  support: boolean;
}

@ObjectType()
export class ApiPlatformEvent {
  @Field(() => ID) _id: string;
  @Field(() => EventRecordType) recordType: EventRecordType;
  @Field(() => String) type: string;
  @Field(() => ApiEventActor, { nullable: true }) actor: ApiEventActor | null;
  @Field(() => ApiEventEntity, { nullable: true })
  entity: ApiEventEntity | null;
  @Field(() => Date) occurredAt: Date;

  @Field(() => String, {
    nullable: true,
    description: 'مسار الصفحة في الستورفرونت',
  })
  path: string | null;
  @Field(() => String, { nullable: true, description: 'مصدر الزيارة' }) source:
    string | null;
  @Field(() => String, { nullable: true }) device: string | null;
  @Field(() => Float, {
    nullable: true,
    description: 'محطّة الفيديو أو قيمة الحدث',
  })
  value: number | null;
  @Field(() => String, { nullable: true, description: 'كلمة البحث' }) term:
    string | null;
  @Field(() => Float, { nullable: true }) amountMinor: number | null;
  @Field(() => String, { nullable: true }) currency: string | null;
  @Field(() => String, { nullable: true, description: 'كود الطلب' }) code:
    string | null;
  @Field(() => Boolean, {
    nullable: true,
    description: 'نتيجة العملية — لسجل العمليات',
  })
  ok: boolean | null;
  @Field(() => ApiPlatformOperation, {
    nullable: true,
    description: 'لسجلّ العمليات بس',
  })
  operation: ApiPlatformOperation | null;
  @Field(() => Boolean, {
    description: 'تكرار لخطوة اتعدّت قبل كده في نفس الجلسة',
  })
  repeat: boolean;
}

@ObjectType()
export class ApiPlatformEventsResponse extends BaseResponse {
  @Field(() => [ApiPlatformEvent]) data: ApiPlatformEvent[];
  @Field(() => ApiPaginationInfo) pagination: ApiPaginationInfo;
}
