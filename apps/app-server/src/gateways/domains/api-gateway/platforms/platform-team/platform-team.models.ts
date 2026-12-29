import { Field, ID, InputType, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDate,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { DateOnlyScalar } from 'src/gateways/shared/scalars/date-only.scalar';
import { ApiClientContextInput } from '../../users/auth/inputs/client-context.input';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import {
  Gender,
  InvitationChannel,
  InvitationKind,
  PlatformAction,
  PlatformInvitationStatus,
} from '@academyos/enums';

registerEnumType(PlatformInvitationStatus, { name: 'ApiInvitationStatus' });
registerEnumType(InvitationChannel, { name: 'ApiInvitationChannel' });
registerEnumType(InvitationKind, { name: 'ApiInvitationKind' });

@ObjectType('ApiTeamRole')
export class ApiTeamRole {
  @Field(() => ID) _id: string;
  @Field(() => String) title: string;
  @Field(() => String) description: string;
  @Field(() => [PlatformAction]) actions: PlatformAction[];
  @Field(() => Boolean, { description: 'دور المالك — مابيتعدّلش ومابيتسندش' }) system: boolean;
  @Field(() => Int, { description: 'أعضاء المنصّة دي على الدور' }) members: number;
  @Field(() => Boolean, { description: 'المنادي يقدر يعدّله ويحذفه — مش نظامي، مش دوره، وكل أفعاله عنده' })
  editable: boolean;
  @Field(() => Boolean, { description: 'المنادي يقدر يسنده أو يدعو بيه' }) assignable: boolean;
}

@ObjectType('ApiTeamRolesResponse')
export class ApiTeamRolesResponse extends BaseResponse {
  @Field(() => [ApiTeamRole]) roles: ApiTeamRole[];
  @Field(() => Int) maxRoles: number;
}

@ObjectType('ApiTeamRoleResponse')
export class ApiTeamRoleResponse extends BaseResponse {
  @Field(() => ApiTeamRole) role: ApiTeamRole;
}

@ObjectType('ApiTeamMember')
export class ApiTeamMember {
  @Field(() => ID, { description: 'id العضوية — بيتبعت في تغيير الدور والإزالة' }) _id: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) email: string | null;
  @Field(() => String, { nullable: true }) phone: string | null;
  @Field(() => ID) roleId: string;
  @Field(() => String) roleTitle: string;
  @Field(() => Boolean) owner: boolean;
  @Field(() => Boolean, { description: 'المنادي نفسه' }) self: boolean;
  @Field(() => Boolean, { description: 'المنادي يقدر يغيّر دوره أو يزيله' }) manageable: boolean;
  @Field(() => Date, { nullable: true }) joinedAt: Date | null;
}

@ObjectType('ApiTeamMembersResponse')
export class ApiTeamMembersResponse extends BaseResponse {
  @Field(() => [ApiTeamMember]) members: ApiTeamMember[];
}

@ObjectType('ApiTeamInvitation')
export class ApiTeamInvitation {
  @Field(() => ID) _id: string;
  @Field(() => InvitationChannel) channel: InvitationChannel;
  @Field(() => String) identifier: string;
  @Field(() => ID) roleId: string;
  @Field(() => String) roleTitle: string;
  @Field(() => String, { nullable: true }) invitedBy: string | null;
  @Field(() => PlatformInvitationStatus, { description: 'المعروضة — المعلّقة اللي عدّى ميعادها `EXPIRED`' })
  status: PlatformInvitationStatus;
  @Field(() => Date) expiresAt: Date;
  @Field(() => Date) createdAt: Date;
  @Field(() => InvitationKind, { description: 'رابط أو كود تفعيل (مدرّس سنتر)' }) kind: InvitationKind;
  @Field(() => ID, { nullable: true, description: 'ملف المدرّس اللي هيتربط — دعوة مدرّس مقيّد بكورساته' })
  instructor: string | null;
}

@ObjectType('ApiTeamInvitationsResponse')
export class ApiTeamInvitationsResponse extends BaseResponse {
  @Field(() => [ApiTeamInvitation]) invitations: ApiTeamInvitation[];
}

@ObjectType('ApiInviteMemberResponse')
export class ApiInviteMemberResponse extends BaseResponse {
  @Field(() => ApiTeamInvitation) invitation: ApiTeamInvitation;
  @Field(() => String, { description: 'رابط القبول — بيرجع هنا بس، الرمز مش متخزّن' }) link: string;
  @Field(() => Boolean, { description: 'اتبعت بريد — دعوة التليفون رابطها بيتنسخ' }) emailed: boolean;
}

@ObjectType('ApiInvitationView')
export class ApiInvitationView {
  @Field(() => ID) _id: string;
  @Field(() => String) platformName: string;
  @Field(() => String) platformSubdomain: string;
  @Field(() => String, { nullable: true }) platformLogo: string | null;
  @Field(() => String) roleTitle: string;
  @Field(() => [PlatformAction]) actions: PlatformAction[];
  @Field(() => String, { nullable: true }) invitedBy: string | null;
  @Field(() => InvitationChannel) channel: InvitationChannel;
  @Field(() => String, { description: '`m***@gmail.com` — تأكيد من غير كشف' }) maskedIdentifier: string;
  @Field(() => PlatformInvitationStatus) status: PlatformInvitationStatus;
  @Field(() => Date) expiresAt: Date;
}

@ObjectType('ApiInvitationViewResponse')
export class ApiInvitationViewResponse extends BaseResponse {
  @Field(() => ApiInvitationView) invitation: ApiInvitationView;
}

@ObjectType('ApiMyInvitationsResponse')
export class ApiMyInvitationsResponse extends BaseResponse {
  @Field(() => [ApiInvitationView]) invitations: ApiInvitationView[];
}

@ObjectType('ApiAcceptInvitationResponse')
export class ApiAcceptInvitationResponse extends BaseResponse {
  @Field(() => String, { description: 'subdomain المنصّة — اللوحة بتفتحها بعد القبول' }) platform: string;
}

@InputType('ApiSaveTeamRoleInput')
export class ApiSaveTeamRoleInput {
  @Field(() => ID, { nullable: true, description: 'فاضي = دور جديد' }) @IsOptional() @IsString() role?: string | null;
  @Field(() => String) @IsString() @IsNotEmpty() @MaxLength(64) title: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(255) description?: string | null;
  @Field(() => [PlatformAction])
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(100) @IsEnum(PlatformAction, { each: true })
  actions: PlatformAction[];
}

@InputType('ApiInviteMemberInput')
export class ApiInviteMemberInput {
  @Field(() => String, { description: 'بريد، أو تليفون بالصيغة الدولية' })
  @IsString() @IsNotEmpty() @MaxLength(254) identifier: string;
  @Field(() => ID) @IsString() @IsNotEmpty() role: string;
}

@InputType('ApiInvitationRefInput')
export class ApiInvitationRefInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(200) token?: string | null;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsString() @MaxLength(64) id?: string | null;
}

@InputType('ApiAddTeacherInput')
export class ApiAddTeacherInput {
  @Field(() => String, { description: 'الاسم — بيتعمل بيه ملف المدرّس لو مفيش `instructor`' })
  @IsString() @IsNotEmpty() @MaxLength(120)
  name: string;

  @Field(() => String, { description: 'رقم الهاتف (أو البريد) — الكود بيتقبل مع المعرّف ده بس' })
  @IsString() @IsNotEmpty() @MaxLength(160)
  identifier: string;

  @Field(() => ID)
  @IsString()
  role: string;

  @Field(() => ID, { nullable: true, description: 'ملف مدرّس موجود — غير كده بيتعمل ملف جديد بالاسم' })
  @IsOptional() @IsString()
  instructor?: string | null;

  @Field(() => [ID], {
    nullable: true,
    description: 'اختياري (قديم) — النطاق هو كورسات ملف المدرّس نفسها: اللي الكورس مربوط بيه بيشوفه تلقائيًا',
  })
  @IsOptional() @IsArray() @ArrayMaxSize(100) @IsString({ each: true })
  courses?: string[] | null;
}

@ObjectType('ApiTeacherCodeResponse')
export class ApiTeacherCodeResponse extends BaseResponse {
  @Field(() => ApiTeamInvitation) invitation: ApiTeamInvitation;
  @Field(() => String, { description: 'كود التفعيل — بيرجع مرّة واحدة هنا ومش متخزّن (تجزئته بس)' }) code: string;
}

@InputType('ApiStaffCodeInput')
export class ApiStaffCodeInput {
  @Field(() => String) @IsString() @IsNotEmpty() @MaxLength(32) code: string;
  @Field(() => String, { description: 'الرقم (أو البريد) اللي الإدارة كتبته' }) @IsString() @IsNotEmpty() @MaxLength(160) identifier: string;
}

@InputType('ApiActivateStaffCodeInput')
export class ApiActivateStaffCodeInput extends ApiStaffCodeInput {
  @Field(() => String) @IsString() @IsNotEmpty() @MaxLength(120) fullname: string;
  @Field(() => String) @IsString() @MinLength(6) @MaxLength(128) password: string;
  @Field(() => Gender) @IsEnum(Gender) gender: Gender;
  @Field(() => DateOnlyScalar, { description: 'YYYY-MM-DD' }) @IsDate() dateOfBirth: Date;
  @Field(() => ApiClientContextInput) @ValidateNested() @Type(() => ApiClientContextInput) context: ApiClientContextInput;
}
