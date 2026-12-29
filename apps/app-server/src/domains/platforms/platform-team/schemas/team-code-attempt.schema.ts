import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type TeamCodeAttemptDocument = TeamCodeAttempt & Document;

@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class TeamCodeAttempt {
  @Prop({ required: true })
  identifier: string;

  createdAt?: Date;
}

export const TeamCodeAttemptSchema = SchemaFactory.createForClass(TeamCodeAttempt);

TeamCodeAttemptSchema.index({ identifier: 1, createdAt: -1 });
TeamCodeAttemptSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 });
