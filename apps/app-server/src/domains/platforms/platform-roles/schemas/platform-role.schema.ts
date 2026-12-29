import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { expandLegacyActions, withImpliedPlatformReads } from '../utils/platform-actions.util';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';
import { PlatformAction, PlatformRoleKey } from '@academyos/enums';

export type PlatformRoleDocument = PlatformRole & Document;

@Schema({ timestamps: true })
export class PlatformRole {
  scid: string;

  @Prop({ type: Types.ObjectId, ref: 'Platform', default: null })
  platform: Types.ObjectId | null;

  @Prop({ type: String, enum: [...Object.values(PlatformRoleKey), null], default: null })
  key: PlatformRoleKey | null;

  @Prop({ default: false })
  system: boolean;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ type: String, default: '' })
  description: string;

  @Prop({ type: [String], enum: Object.values(PlatformAction), default: [] })
  actions: PlatformAction[];

  @Prop({ type: Number })
  actionsVersion?: number;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const PlatformRoleSchema = SchemaFactory.createForClass(PlatformRole);

PlatformRoleSchema.plugin(scidPlugin, { type: ScidType.PlatformRole });
PlatformRoleSchema.index({ key: 1 }, { unique: true, partialFilterExpression: { system: true } });
PlatformRoleSchema.index({ platform: 1, deleted: 1 });

PlatformRoleSchema.post('init', function (this: PlatformRoleDocument) {
  if (!this.isSelected('actions') || !this.isSelected('actionsVersion') || !Array.isArray(this.actions)) return;
  const expanded = withImpliedPlatformReads(expandLegacyActions(this.actions, this.actionsVersion));
  if (expanded.length !== this.actions.length) this.actions = expanded;
});
