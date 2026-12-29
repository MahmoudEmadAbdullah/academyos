import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';
import { Document } from 'mongoose';

export type CurrencyDocument = Currency & Document;

@Schema({ timestamps: true })
export class Currency {
  scid: string;

  @Prop({ required: true, unique: true })
  title: string;

  @Prop({ required: true, unique: true, uppercase: true })
  currencyCode: string;

  @Prop({ required: true })
  currencySymbol: string;

  @Prop({ default: true })
  active: boolean;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const CurrencySchema = SchemaFactory.createForClass(Currency);

CurrencySchema.plugin(scidPlugin, { type: ScidType.Currency });
