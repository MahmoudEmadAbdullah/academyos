import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';
import { PlatformPermissionStatus } from '@academyos/enums';

export type PlatformPermissionDocument = PlatformPermission & Document;

@Schema({ timestamps: true })
export class PlatformPermission {
  scid: string;

  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'PlatformRole', required: true })
  role: Types.ObjectId;

  @Prop({ type: String, enum: Object.values(PlatformPermissionStatus), default: PlatformPermissionStatus.PENDING })
  status: PlatformPermissionStatus;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  invitedBy: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  acceptedAt: Date | null;

  @Prop({
    type: { instructor: { type: Types.ObjectId, ref: 'Instructor', default: null }, courses: [{ type: Types.ObjectId, ref: 'Course' }] },
    _id: false,
    default: null,
  })
  courseScope: { instructor: Types.ObjectId | null; courses: Types.ObjectId[] } | null;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const PlatformPermissionSchema = SchemaFactory.createForClass(PlatformPermission);

PlatformPermissionSchema.plugin(scidPlugin, { type: ScidType.PlatformPermission });
PlatformPermissionSchema.index({ platform: 1, user: 1 }, { unique: true, partialFilterExpression: { deleted: false } });
PlatformPermissionSchema.index({ user: 1, status: 1, deleted: 1 });
PlatformPermissionSchema.index({ platform: 1, status: 1, deleted: 1 });
