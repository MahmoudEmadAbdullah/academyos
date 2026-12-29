import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';
import { LocalizedText } from '../utils/localized-text.util';
import { InsightSeverity, InsightSource, PlatformStage } from '@academyos/enums';

export type PlatformInsightDocument = PlatformInsight & Document;

@Schema({ _id: false })
export class InsightScores {
  @Prop({ type: Number, default: null }) overall: number | null;
  @Prop({ type: Number, default: null }) content: number | null;
  @Prop({ type: Number, default: null }) traffic: number | null;
  @Prop({ type: Number, default: null }) conversion: number | null;
  @Prop({ type: Number, default: null }) engagement: number | null;
  @Prop({ type: Number, default: null }) completion: number | null;
}

@Schema({ _id: false })
export class InsightNote {
  @Prop({ type: MongooseSchema.Types.Mixed, required: true }) title: LocalizedText | string;
  @Prop({ type: MongooseSchema.Types.Mixed, required: true }) description: LocalizedText | string;
  @Prop({ type: String, enum: InsightSeverity, default: InsightSeverity.INFO }) severity: InsightSeverity;
}

@Schema({ _id: false })
export class InsightRecommendation {
  @Prop({ type: MongooseSchema.Types.Mixed, required: true }) title: LocalizedText | string;
  @Prop({ type: MongooseSchema.Types.Mixed, required: true }) reason: LocalizedText | string;
  @Prop({ type: String, default: null }) action: string | null;
}

@Schema({ timestamps: { createdAt: true, updatedAt: false }, versionKey: false })
export class PlatformInsight {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: String, enum: InsightSource, required: true })
  source: InsightSource;

  @Prop({ required: true }) periodStart: string;
  @Prop({ required: true }) periodEnd: string;

  @Prop({ type: String, enum: PlatformStage, required: true })
  stage: PlatformStage;

  @Prop({ type: InsightScores, required: true })
  scores: InsightScores;

  @Prop({ type: Object, required: true })
  numbers: Record<string, number>;

  @Prop({ type: MongooseSchema.Types.Mixed, default: null })
  summary: LocalizedText | string | null;

  @Prop({ type: [InsightNote], default: [] })
  insights: InsightNote[];

  @Prop({ type: [InsightRecommendation], default: [] })
  recommendations: InsightRecommendation[];

  @Prop({ type: String, default: null })
  model: string | null;

  createdAt?: Date;
}

export const PlatformInsightSchema = SchemaFactory.createForClass(PlatformInsight);

PlatformInsightSchema.index({ platform: 1, createdAt: -1 });
