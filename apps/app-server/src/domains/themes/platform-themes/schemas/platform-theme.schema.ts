import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';

export type PlatformThemeDocument = PlatformTheme & Document;

@Schema({ timestamps: true })
export class PlatformTheme {
  scid: string;

  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Theme', required: true })
  theme: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'ThemeVersion', required: true })
  themeVersion: Types.ObjectId;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true }) layoutKey: string;
  @Prop({ required: true }) layoutVersion: string;

  @Prop({ type: Object, default: () => ({}) })
  designTokens: Record<string, unknown>;

  @Prop({ type: Object, default: () => ({}) })
  settings: Record<string, unknown>;

  @Prop({ type: Object, default: null })
  draftDesignTokens: Record<string, unknown> | null;

  @Prop({ type: Object, default: null })
  draftSettings: Record<string, unknown> | null;

  @Prop({ default: false })
  isActive: boolean;

  @Prop({ type: Date, default: null })
  lastPublishedAt: Date | null;

  @Prop({ default: false })
  adminPreview: boolean;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const PlatformThemeSchema = SchemaFactory.createForClass(PlatformTheme);

PlatformThemeSchema.plugin(scidPlugin, { type: ScidType.PlatformTheme });
PlatformThemeSchema.index(
  { platform: 1, isActive: 1 },
  { unique: true, partialFilterExpression: { isActive: true, deleted: false } },
);
PlatformThemeSchema.index({ platform: 1, deleted: 1 });

PlatformThemeSchema.post('init', function (this: PlatformThemeDocument) {
  if (!this.name) this.name = 'نسختي';
});
