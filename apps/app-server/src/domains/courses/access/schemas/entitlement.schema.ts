import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';
import { EntitlementScope, EntitlementSource } from '@academyos/enums';

export type EntitlementDocument = Entitlement & Document;

@Schema({ timestamps: true })
export class Entitlement {
  scid: string;

  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'PlatformAccount', default: null })
  platformAccount: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'StudentGroup', default: null })
  group: Types.ObjectId | null;

  @Prop({ type: String, enum: Object.values(EntitlementScope), required: true })
  scope: EntitlementScope;

  @Prop({ type: Types.ObjectId, ref: 'Course', default: null })
  course: Types.ObjectId | null;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Course' }], default: [] })
  courses: Types.ObjectId[];

  @Prop({ type: String, enum: Object.values(EntitlementSource), required: true })
  source: EntitlementSource;

  @Prop({ type: Date, default: Date.now })
  startsAt: Date;

  @Prop({ type: Date, default: null })
  endsAt: Date | null;

  @Prop({ type: Date, default: null })
  revokedAt: Date | null;

  @Prop({ type: Types.ObjectId, ref: 'Order', default: null })
  order: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'StudentSubscription', default: null })
  subscription: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  grantedBy: Types.ObjectId | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const EntitlementSchema = SchemaFactory.createForClass(Entitlement);

EntitlementSchema.plugin(scidPlugin, { type: ScidType.Entitlement });
EntitlementSchema.index({ platform: 1, platformAccount: 1, revokedAt: 1 });
EntitlementSchema.index({ platform: 1, group: 1, revokedAt: 1 });
EntitlementSchema.index({ platform: 1, course: 1, revokedAt: 1 });
EntitlementSchema.index({ order: 1 }, { sparse: true });
EntitlementSchema.index({ subscription: 1 }, { sparse: true });
EntitlementSchema.index({ platform: 1, source: 1, platformAccount: 1, course: 1 });
