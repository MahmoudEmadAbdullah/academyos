import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { DEFAULT_GROUPS_ORDER } from 'src/shared/constants';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';
import { SEMVER_PATTERN, semverFromSequence } from 'src/shared/utils/semver.util';
import { ThemePageKind, ThemeStatus, WidgetZone } from '@academyos/enums';

export type ThemeVersionDocument = ThemeVersion & Document;

@Schema({ _id: false })
export class ThemeWidgetDefinition {
  @Prop({ required: true }) key: string;
  @Prop({ required: true }) name: string;
  @Prop({ type: String, default: null }) icon: string | null;
  @Prop({ type: Object, default: () => ({}) }) settingsSchema: Record<string, unknown>;
  @Prop({ type: Object, default: () => ({}) }) blockSchemas: Record<string, unknown>;
  @Prop({ type: Number, default: null }) maxInstances: number | null;
  @Prop({ type: [String], enum: Object.values(WidgetZone), default: [WidgetZone.MAIN] }) zones: WidgetZone[];
}
const ThemeWidgetDefinitionSchema = SchemaFactory.createForClass(ThemeWidgetDefinition);

@Schema({ _id: false })
export class ThemePageDefinition {
  @Prop({ required: true }) key: string;
  @Prop({ required: true }) title: string;
  @Prop({ required: true }) slug: string;
  @Prop({ type: String, enum: Object.values(ThemePageKind), default: ThemePageKind.PAGE }) kind: ThemePageKind;
  @Prop({ type: Boolean, default: true }) allowAdd: boolean;
  @Prop({ type: Boolean, default: true }) allowRemove: boolean;
  @Prop({ type: Boolean, default: true }) allowReorder: boolean;
  @Prop({ type: [Object], default: [] }) sections: Record<string, unknown>[];
}
const ThemePageDefinitionSchema = SchemaFactory.createForClass(ThemePageDefinition);

@Schema({ timestamps: true })
export class ThemeVersion {
  scid: string;

  @Prop({ type: Types.ObjectId, ref: 'Theme', required: true })
  theme: Types.ObjectId;

  @Prop({ type: Number, required: true })
  version: number;

  @Prop({ type: String, required: true, match: SEMVER_PATTERN })
  semver: string;

  @Prop({ required: true, lowercase: true, trim: true })
  layoutKey: string;

  @Prop({ required: true, lowercase: true, trim: true })
  layoutVersion: string;

  @Prop({ type: Object, default: () => ({}) })
  designTokens: Record<string, unknown>;

  @Prop({ type: Object, default: () => ({}) })
  settingsSchema: Record<string, unknown>;

  @Prop({ type: Object, default: () => ({}) })
  defaultSettings: Record<string, unknown>;

  @Prop({ type: [ThemeWidgetDefinitionSchema], default: [] })
  widgetCatalog: ThemeWidgetDefinition[];

  @Prop({ type: [ThemePageDefinitionSchema], default: [] })
  pages: ThemePageDefinition[];

  @Prop({ type: [String], default: () => [...DEFAULT_GROUPS_ORDER] })
  groupsOrder: string[];

  @Prop({ type: String, enum: Object.values(ThemeStatus), default: ThemeStatus.DRAFT })
  status: ThemeStatus;

  @Prop({ type: Date, default: null })
  publishedAt: Date | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const ThemeVersionSchema = SchemaFactory.createForClass(ThemeVersion);

ThemeVersionSchema.plugin(scidPlugin, { type: ScidType.ThemeVersion });
ThemeVersionSchema.index({ theme: 1, version: 1 }, { unique: true });
ThemeVersionSchema.index({ theme: 1, status: 1 });
ThemeVersionSchema.index({ theme: 1, semver: 1 }, { unique: true });

ThemeVersionSchema.post('init', function (this: ThemeVersionDocument) {
  if (!this.isSelected('semver')) return;

  if (!this.semver && typeof this.version === 'number') {
    this.semver = semverFromSequence(this.version);
  }
});
