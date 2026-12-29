import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';
import { MenuItemType } from '@academyos/enums';

export type MenuDocument = Menu & Document;

@Schema({ _id: false })
export class MenuItem {
  @Prop({ required: true }) id: string;
  @Prop({ required: true, trim: true }) title: string;
  @Prop({ type: String, enum: Object.values(MenuItemType), required: true }) type: MenuItemType;
  @Prop({ type: String, default: null }) value: string | null;
  @Prop({ default: false }) newTab: boolean;
  @Prop({ type: [Object], default: [] }) children: MenuItem[];
}
const MenuItemSchema = SchemaFactory.createForClass(MenuItem);

@Schema({ timestamps: true })
export class Menu {
  scid: string;

  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ required: true, lowercase: true, trim: true })
  handle: string;

  @Prop({ type: [MenuItemSchema], default: [] })
  items: MenuItem[];

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const MenuSchema = SchemaFactory.createForClass(Menu);

MenuSchema.plugin(scidPlugin, { type: ScidType.Menu });
MenuSchema.index({ platform: 1, handle: 1 }, { unique: true, partialFilterExpression: { deleted: false } });
MenuSchema.index({ platform: 1, deleted: 1 });
