import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { SealedSecret } from 'src/shared/utils/secret-box.util';
import {
  GuardianMessageKind,
  WhatsappConnectionStatus,
  WhatsappTemplateStatus,
} from '@academyos/enums';

export type PlatformWhatsappDocument = PlatformWhatsapp & Document;

@Schema({ _id: false })
export class WhatsappTemplateState {
  @Prop({ type: String, enum: Object.values(GuardianMessageKind), required: true })
  kind: GuardianMessageKind;

  @Prop({ type: String, required: true })
  language: string;

  @Prop({ type: String, enum: Object.values(WhatsappTemplateStatus), default: WhatsappTemplateStatus.PENDING })
  status: WhatsappTemplateStatus;

  @Prop({ type: String, default: null })
  rejectedReason: string | null;

  @Prop({ default: false })
  submitted: boolean;
}

const WhatsappTemplateStateSchema = SchemaFactory.createForClass(WhatsappTemplateState);

@Schema({ timestamps: true })
export class PlatformWhatsapp {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true, unique: true })
  platform: Types.ObjectId;

  @Prop({ type: String, required: true })
  wabaId: string;

  @Prop({ type: String, required: true, unique: true })
  phoneNumberId: string;

  @Prop({ type: String, default: null })
  displayPhone: string | null;

  @Prop({ type: String, default: null })
  verifiedName: string | null;

  @Prop({ default: false })
  coexistence: boolean;

  @Prop({ type: Object, required: true })
  token: SealedSecret;

  @Prop({ type: Object, default: null })
  pin: SealedSecret | null;

  @Prop({ type: String, enum: Object.values(WhatsappConnectionStatus), default: WhatsappConnectionStatus.CONNECTED })
  status: WhatsappConnectionStatus;

  @Prop({ type: String, default: null })
  lastError: string | null;

  @Prop({ type: Date, default: null })
  lastCheckedAt: Date | null;

  @Prop({ type: [WhatsappTemplateStateSchema], default: [] })
  templates: WhatsappTemplateState[];

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  connectedBy: Types.ObjectId | null;

  createdAt?: Date;
}

export const PlatformWhatsappSchema = SchemaFactory.createForClass(PlatformWhatsapp);
