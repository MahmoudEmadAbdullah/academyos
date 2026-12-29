import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';
import { EventActorType, EventRecordType } from '@academyos/enums';

export type EventDocument = Event & Document;

@Schema({ timestamps: false, versionKey: false })
export class Event {
  @Prop({ type: String, enum: EventRecordType, required: true })
  recordType: EventRecordType;

  @Prop({ required: true })
  type: string;

  @Prop({ default: 1 })
  version: number;

  @Prop({ type: Types.ObjectId, ref: 'Platform', default: null })
  platform: Types.ObjectId | null;

  @Prop({ type: { kind: String, id: String }, _id: false, default: null })
  entity: { kind: string; id: string } | null;

  @Prop({
    type: { kind: { type: String, enum: EventActorType }, id: String },
    _id: false,
    default: null,
  })
  actor: { kind: EventActorType; id: string | null } | null;

  @Prop({ type: String, default: null })
  visitor: string | null;

  @Prop({ type: String, default: null })
  session: string | null;

  @Prop({ type: MongooseSchema.Types.Mixed, default: null })
  context: Record<string, unknown> | null;

  @Prop({ type: MongooseSchema.Types.Mixed, default: null })
  payload: Record<string, unknown> | null;

  @Prop({ type: Date, required: true })
  occurredAt: Date;

  @Prop({ type: String, default: null })
  dedupeKey: string | null;

  @Prop({ type: String, default: null })
  countKey: string | null;

  @Prop({ type: Date, default: null })
  expiresAt: Date | null;
}

export const EventSchema = SchemaFactory.createForClass(Event);

EventSchema.index({ platform: 1, type: 1, occurredAt: -1 });
EventSchema.index({ platform: 1, occurredAt: -1 });
EventSchema.index({ platform: 1, recordType: 1, occurredAt: -1 });
EventSchema.index({ platform: 1, 'actor.id': 1, occurredAt: -1 });

EventSchema.index(
  { platform: 1, visitor: 1, occurredAt: -1 },
  { partialFilterExpression: { visitor: { $type: 'string' } } },
);

EventSchema.index(
  { dedupeKey: 1 },
  { unique: true, partialFilterExpression: { dedupeKey: { $type: 'string' } } },
);

EventSchema.index(
  { countKey: 1 },
  { unique: true, partialFilterExpression: { countKey: { $type: 'string' } } },
);

EventSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
