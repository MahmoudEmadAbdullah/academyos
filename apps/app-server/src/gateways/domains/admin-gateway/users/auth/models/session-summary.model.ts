import { Field, ID, ObjectType } from '@nestjs/graphql';
import { ClientType, DevicePlatform } from '@academyos/enums';

@ObjectType('AdminSessionSummary')
export class AdminSessionSummary {
  @Field(() => ID) id: string;
  @Field(() => ClientType) client: ClientType;
  @Field(() => String, { nullable: true }) deviceName?: string | null;
  @Field(() => DevicePlatform, { nullable: true }) platform?: DevicePlatform | null;
  @Field(() => Date) absoluteExpiresAt: Date;
}
