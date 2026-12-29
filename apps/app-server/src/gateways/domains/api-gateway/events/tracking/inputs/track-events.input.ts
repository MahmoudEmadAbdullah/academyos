import { Field, Float, InputType } from '@nestjs/graphql';
import { Allow } from 'class-validator';

@InputType()
export class ApiTrackedEntityInput {
  @Allow()
  @Field(() => String)
  kind: string;

  @Allow()
  @Field(() => String)
  id: string;
}

@InputType()
export class ApiTrackedEventInput {
  @Allow()
  @Field(() => String, { description: 'معرّف عشوائي من المتصفّح — بيمنع عدّ الدفعة المكرّرة' })
  id: string;

  @Allow()
  @Field(() => String)
  type: string;

  @Allow()
  @Field(() => String, { nullable: true })
  path?: string | null;

  @Allow()
  @Field(() => ApiTrackedEntityInput, { nullable: true })
  entity?: ApiTrackedEntityInput | null;

  @Allow()
  @Field(() => Float, { nullable: true })
  value?: number | null;

  @Allow()
  @Field(() => String, { nullable: true })
  term?: string | null;
}

@InputType()
export class ApiTrackUtmInput {
  @Allow()
  @Field(() => String, { nullable: true })
  source?: string | null;

  @Allow()
  @Field(() => String, { nullable: true })
  medium?: string | null;

  @Allow()
  @Field(() => String, { nullable: true })
  campaign?: string | null;
}

@InputType()
export class ApiTrackEventsInput {
  @Allow()
  @Field(() => String)
  host: string;

  @Allow()
  @Field(() => String)
  visitor: string;

  @Allow()
  @Field(() => String)
  session: string;

  @Allow()
  @Field(() => [ApiTrackedEventInput])
  events: ApiTrackedEventInput[];

  @Allow()
  @Field(() => String, { nullable: true })
  referrer?: string | null;

  @Allow()
  @Field(() => ApiTrackUtmInput, { nullable: true })
  utm?: ApiTrackUtmInput | null;
}
