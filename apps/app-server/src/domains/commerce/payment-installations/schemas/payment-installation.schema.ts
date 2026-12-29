import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';
import { SealedSecret } from 'src/shared/utils/secret-box.util';
import { PaymentProviderKey } from '@academyos/enums';

export type PaymentInstallationDocument = PaymentInstallation & Document;

@Schema({ timestamps: true })
export class PaymentInstallation {
  scid: string;

  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: String, enum: Object.values(PaymentProviderKey), required: true })
  provider: PaymentProviderKey;

  @Prop({ type: String, default: null, trim: true })
  label: string | null;

  @Prop({ type: Map, of: String, default: () => new Map() })
  settings: Map<string, string>;

  @Prop({ type: Map, of: Object, default: () => new Map() })
  secrets: Map<string, SealedSecret>;

  @Prop({ type: Map, of: String, default: () => new Map() })
  secretHints: Map<string, string>;

  @Prop({ default: false })
  configured: boolean;

  @Prop({ default: false })
  enabled: boolean;

  @Prop({ type: Number, default: 0 })
  position: number;

  @Prop({ type: Date, default: null })
  lastTestedAt: Date | null;

  @Prop({ type: Boolean, default: null })
  lastTestOk: boolean | null;

  @Prop({ type: String, default: null })
  lastTestError: string | null;

  @Prop({ type: Date, default: null })
  lastWebhookAt: Date | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  installedBy: Types.ObjectId | null;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const PaymentInstallationSchema = SchemaFactory.createForClass(PaymentInstallation);

PaymentInstallationSchema.plugin(scidPlugin, { type: ScidType.PaymentInstallation });
PaymentInstallationSchema.index({ platform: 1, deleted: 1, position: 1 });
PaymentInstallationSchema.index({ platform: 1, provider: 1, deleted: 1 });
