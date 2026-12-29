import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { InvitationChannel, InvitationKind, PlatformInvitationStatus } from '@academyos/enums';

export type PlatformInvitationDocument = PlatformInvitation & Document;

@Schema({ timestamps: true })
export class PlatformInvitation {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'PlatformRole', required: true })
  role: Types.ObjectId;

  @Prop({ type: String, enum: Object.values(InvitationChannel), required: true })
  channel: InvitationChannel;

  @Prop({ required: true })
  identifier: string;

  @Prop({ required: true, select: false })
  tokenHash: string;

  @Prop({ type: String, enum: Object.values(InvitationKind), default: InvitationKind.LINK })
  kind: InvitationKind;

  @Prop({
    type: { instructor: { type: Types.ObjectId, ref: 'Instructor', default: null }, courses: [{ type: Types.ObjectId, ref: 'Course' }] },
    _id: false,
    default: null,
  })
  courseScope: { instructor: Types.ObjectId | null; courses: Types.ObjectId[] } | null;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  invitedBy: Types.ObjectId;

  @Prop({ type: String, enum: Object.values(PlatformInvitationStatus), default: PlatformInvitationStatus.PENDING })
  status: PlatformInvitationStatus;

  @Prop({ type: Date, required: true })
  expiresAt: Date;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  acceptedBy: Types.ObjectId | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const PlatformInvitationSchema = SchemaFactory.createForClass(PlatformInvitation);

PlatformInvitationSchema.index(
  { platform: 1, identifier: 1 },
  { unique: true, partialFilterExpression: { status: PlatformInvitationStatus.PENDING } },
);
PlatformInvitationSchema.index({ tokenHash: 1 }, { unique: true });
PlatformInvitationSchema.index({ identifier: 1, status: 1 });
