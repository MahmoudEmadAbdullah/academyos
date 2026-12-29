import { Field, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { MeetingConnectionStatus, MeetingProvider } from '@academyos/enums';

registerEnumType(MeetingConnectionStatus, { name: 'ApiMeetingConnectionStatus' });

@ObjectType('ApiMeetingConnection')
export class ApiMeetingConnection {
  @Field(() => String, { nullable: true }) email: string | null;
  @Field(() => String, { nullable: true }) displayName: string | null;
  @Field(() => Boolean, { nullable: true, description: 'حساب مجاني (Zoom Basic · Gmail شخصي) — `null` مش معروف' }) freeTier: boolean | null;
  @Field(() => MeetingConnectionStatus) status: MeetingConnectionStatus;
  @Field(() => Date, { nullable: true }) connectedAt: Date | null;
}

@ObjectType('ApiMeetingApp')
export class ApiMeetingApp {
  @Field(() => MeetingProvider) provider: MeetingProvider;
  @Field(() => Boolean, { description: 'مفاتيح التطبيق مضبوطة على الخادم — من غيرها «غير متاح»' }) available: boolean;
  @Field(() => Int, { description: 'حدّ الحساب المجاني بالدقائق — للتنبيه بس' }) freeLimitMin: number;
  @Field(() => ApiMeetingConnection, { nullable: true }) connection: ApiMeetingConnection | null;
}

@ObjectType('ApiMeetingAppsResponse')
export class ApiMeetingAppsResponse extends BaseResponse {
  @Field(() => [ApiMeetingApp]) apps: ApiMeetingApp[];
}

@ObjectType('ApiMeetingConnectResponse')
export class ApiMeetingConnectResponse extends BaseResponse {
  @Field(() => String, { description: 'نافذة الإذن عند المزوّد — المتصفّح بيروح لها' }) url: string;
}
