import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';
import { Document } from 'mongoose';
import { AdminScope } from '@academyos/enums';

export type AdminRoleDocument = AdminRole & Document;

@Schema({ timestamps: true })
export class AdminRole {
  scid: string;

  @Prop({ required: true, uppercase: true, trim: true })
  name: string;

  @Prop({ type: String, default: '' })
  description: string;

  @Prop({ type: [String], enum: Object.values(AdminScope), default: [] })
  scopes: AdminScope[];

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const AdminRoleSchema = SchemaFactory.createForClass(AdminRole);

AdminRoleSchema.plugin(scidPlugin, { type: ScidType.AdminRole });

AdminRoleSchema.index(
  { name: 1 },
  { unique: true, partialFilterExpression: { deleted: false } },
);
