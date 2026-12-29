import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';

@ObjectType()
export class ApiAssistantConversation {
  @Field(() => ID) _id: string;
  @Field(() => String) title: string;
  @Field(() => Date) lastMessageAt: Date;
  @Field(() => Int) messageCount: number;
}

@ObjectType()
export class ApiAssistantMessage {
  @Field(() => ID) _id: string;
  @Field(() => String, { description: 'user | assistant' }) role: string;
  @Field(() => String, {
    description: 'النص كما اتبثّ — ردود أطلس فيها بلوكات بسياج',
  })
  content: string;
  @Field(() => String, { description: 'complete | stopped | failed — الردّ اللي ماكملش اتحفظ باللي اتكتب منه' })
  status: string;
  @Field(() => Date) createdAt: Date;
}

@ObjectType()
export class ApiAssistantActiveRun {
  @Field(() => String) runId: string;
  @Field(() => Int, { description: 'آخر سطر اتكتب — للعرض بس، المتابعة من آخر سطر الواجهة شافته' })
  lastSeq: number;
}

@ObjectType()
export class ApiAssistantConversationsResponse extends BaseResponse {
  @Field(() => [ApiAssistantConversation])
  conversations: ApiAssistantConversation[];
  @Field(() => Int) total: number;
  @Field(() => Int) page: number;
  @Field(() => Int) limit: number;
}

@ObjectType()
export class ApiAssistantMessagesResponse extends BaseResponse {
  @Field(() => ApiAssistantConversation) conversation: ApiAssistantConversation;
  @Field(() => [ApiAssistantMessage]) messages: ApiAssistantMessage[];
  @Field(() => ApiAssistantActiveRun, { nullable: true }) activeRun: ApiAssistantActiveRun | null;
  @Field(() => Int) total: number;
  @Field(() => Int) page: number;
  @Field(() => Int) limit: number;
}

@ObjectType()
export class ApiAssistantActionResponse extends BaseResponse {}

@ObjectType()
export class ApiStopAssistantRunResponse extends BaseResponse {
  @Field(() => Boolean, { description: '`false` = الدور كان خلص قبل الطلب' })
  stopped: boolean;
}
