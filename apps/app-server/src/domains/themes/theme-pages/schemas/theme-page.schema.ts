import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';
import { ThemePageKind, ThemePageState } from '@academyos/enums';

export type ThemePageDocument = ThemePage & Document;

@Schema({ _id: false })
export class PageBlock {
  @Prop({ required: true }) id: string;
  @Prop({ required: true }) type: string;
  @Prop({ type: Object, default: () => ({}) }) settings: Record<string, unknown>;
}
const PageBlockSchema = SchemaFactory.createForClass(PageBlock);

@Schema({ _id: false })
export class PageSection {
  @Prop({ required: true }) id: string;
  @Prop({ required: true }) widget: string;
  @Prop({ default: true }) visible: boolean;
  @Prop({ type: Object, default: () => ({}) }) settings: Record<string, unknown>;
  @Prop({ type: [PageBlockSchema], default: [] }) blocks: PageBlock[];
}
const PageSectionSchema = SchemaFactory.createForClass(PageSection);

@Schema({ timestamps: true })
export class ThemePage {
  scid: string;

  @Prop({ type: Types.ObjectId, ref: 'PlatformTheme', required: true })
  platformTheme: Types.ObjectId;

  @Prop({ required: true, lowercase: true, trim: true })
  key: string;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ required: true, lowercase: true, trim: true })
  slug: string;

  @Prop({ type: String, enum: Object.values(ThemePageState), required: true })
  state: ThemePageState;

  @Prop({ type: String, enum: Object.values(ThemePageKind), default: ThemePageKind.PAGE })
  kind: ThemePageKind;

  @Prop({ default: true }) allowAdd: boolean;
  @Prop({ default: true }) allowRemove: boolean;
  @Prop({ default: true }) allowReorder: boolean;

  @Prop({ type: [PageSectionSchema], default: [] })
  sections: PageSection[];

  @Prop({ type: Object, default: () => ({}) })
  seo: Record<string, unknown>;

  @Prop({ default: true })
  isSystem: boolean;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const ThemePageSchema = SchemaFactory.createForClass(ThemePage);

ThemePageSchema.plugin(scidPlugin, { type: ScidType.ThemePage });
ThemePageSchema.index({ platformTheme: 1, key: 1, state: 1 }, { unique: true, partialFilterExpression: { deleted: false } });
ThemePageSchema.index({ platformTheme: 1, slug: 1, state: 1 });
