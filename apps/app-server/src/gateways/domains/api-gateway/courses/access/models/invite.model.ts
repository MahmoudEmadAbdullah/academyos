import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';

@ObjectType('ApiInviteStudentsResponse')
export class ApiInviteStudentsResponse extends BaseResponse {
  @Field(() => Int, { description: 'دعوات جديدة اتبعتلها بريد' }) invited: number;
  @Field(() => Int, { description: 'طلاب في المنصّة بالفعل — اتحطّوا في المجموعة' }) added: number;
  @Field(() => Int, { description: 'مدعوّين قبل كده ولسه مادخلوش' }) pending: number;
  @Field(() => [String], { description: 'نصوص مش بريد صالح' }) invalid: string[];
}

@ObjectType('ApiInviteGroup')
export class ApiInviteGroup {
  @Field(() => ID) _id: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) color: string | null;
}

@ObjectType('ApiStudentInvite')
export class ApiStudentInvite {
  @Field(() => ID) _id: string;
  @Field(() => String) email: string;
  @Field(() => ApiInviteGroup, { nullable: true }) group: ApiInviteGroup | null;
  @Field(() => Date) createdAt: Date;
}

@ObjectType('ApiStudentInvitesResponse')
export class ApiStudentInvitesResponse extends BaseResponse {
  @Field(() => [ApiStudentInvite]) invites: ApiStudentInvite[];
}
