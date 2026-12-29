import { Field, ID, ObjectType } from '@nestjs/graphql';
import { DateOnlyScalar } from 'src/gateways/shared/scalars/date-only.scalar';
import { Gender, Language, UserRole } from '@academyos/enums';

@ObjectType('ApiUser')
export class ApiUser {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => String) fullname: string;
  @Field(() => UserRole) role: UserRole;
  @Field(() => String, { nullable: true }) phone?: string | null;
  @Field(() => String, { nullable: true }) email?: string | null;
  @Field(() => Boolean) phoneVerified: boolean;
  @Field(() => Boolean) emailVerified: boolean;
  @Field(() => String) avatar: string;
  @Field(() => String, { nullable: true }) avatarUrl?: string;
  @Field(() => Gender) gender: Gender;
  @Field(() => DateOnlyScalar) dateOfBirth: Date;
  @Field(() => ID, { nullable: true }) country?: string | null;
  @Field(() => Language) language: Language;
  @Field(() => Boolean) activated: boolean;
  @Field(() => Boolean) blocked: boolean;
  @Field(() => Date, { nullable: true }) lastSeen?: Date;
  @Field(() => Date, { nullable: true }) createdAt?: Date;
}
