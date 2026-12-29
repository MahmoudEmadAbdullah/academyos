import { Field, ID, ObjectType } from '@nestjs/graphql';
import { ClientType, DevicePlatform } from '@academyos/enums';

@ObjectType('ApiSessionSummary')
export class ApiSessionSummary {
  @Field(() => ID) id: string;
  @Field(() => ClientType) client: ClientType;
  @Field(() => String, { nullable: true }) deviceName?: string | null;
  @Field(() => DevicePlatform, { nullable: true }) platform?: DevicePlatform | null;
  @Field(() => Date) absoluteExpiresAt: Date;
  @Field(() => Boolean, { description: 'جلسة دعم: مشرف داخل بهوية المالك' }) impersonated: boolean;
}
