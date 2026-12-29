import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type GroupMembershipDocument = GroupMembership & Document;

@Schema({ timestamps: true })
export class GroupMembership {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'StudentGroup', required: true })
  group: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'PlatformAccount', required: true })
  platformAccount: Types.ObjectId;

  @Prop({ type: Date, required: true })
  startsAt: Date;

  @Prop({ type: Date, default: null })
  endsAt: Date | null;

  @Prop({ type: String, default: 'manual' })
  source: string;

  @Prop({ type: String, default: null })
  endReason: string | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  by: Types.ObjectId | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const GroupMembershipSchema = SchemaFactory.createForClass(GroupMembership);

GroupMembershipSchema.index({ group: 1, platformAccount: 1 }, { unique: true, partialFilterExpression: { endsAt: null } });
GroupMembershipSchema.index({ platform: 1, group: 1, startsAt: 1 });
GroupMembershipSchema.index({ platform: 1, platformAccount: 1, startsAt: -1 });
