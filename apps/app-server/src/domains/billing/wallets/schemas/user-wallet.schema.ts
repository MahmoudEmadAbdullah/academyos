import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type UserWalletDocument = UserWallet & Document;

@Schema({ timestamps: true })
export class UserWallet {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Currency', default: null })
  currency: Types.ObjectId | null;

  @Prop({ type: Number, default: 0, min: 0 })
  balanceMinor: number;

  createdAt?: Date;
  updatedAt?: Date;
}

export const UserWalletSchema = SchemaFactory.createForClass(UserWallet);

UserWalletSchema.index({ user: 1, currency: 1 }, { unique: true });
