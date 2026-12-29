import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { MEDIA_PENDING_TTL_SEC } from 'src/shared/constants';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';
import { cdnPublicUrl } from 'src/shared/utils/cdn.util';
import { MediaKind, MediaStatus, StreamStatus } from '@academyos/enums';

export type MediaDocument = Media & Document;

@Schema({ _id: false, toJSON: { virtuals: true }, toObject: { virtuals: true } })
export class MediaVariant {
  @Prop({ type: Number, required: true }) width: number;
  @Prop({ type: Number, required: true }) height: number;
  @Prop({ type: String, required: true }) path: string;
}

export const MediaVariantSchema = SchemaFactory.createForClass(MediaVariant);

@Schema({ _id: false })
export class MediaStream {
  @Prop({ type: String, enum: Object.values(StreamStatus), required: true }) status: StreamStatus;
  @Prop({ type: String, default: null }) path: string | null;
  @Prop({ type: Object, default: null }) key: { v: number; iv: string; tag: string; data: string } | null;
  @Prop({ type: Number, default: null }) durationSec: number | null;
  @Prop({ type: [Number], default: [] }) heights: number[];
  @Prop({ type: String, default: null }) error: string | null;
  @Prop({ type: Date, default: null }) readyAt: Date | null;
}

export const MediaStreamSchema = SchemaFactory.createForClass(MediaStream);
MediaVariantSchema.virtual('url').get(function (this: MediaVariant) {
  return cdnPublicUrl(this.path);
});

@Schema({
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
})
export class Media {
  scid: string;

  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true, index: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  uploadedBy: Types.ObjectId;

  @Prop({ type: String, enum: Object.values(MediaKind), required: true })
  kind: MediaKind;

  @Prop({ required: true, trim: true })
  file: string;

  @Prop({ required: true })
  path: string;

  @Prop({ required: true })
  mimetype: string;

  @Prop({ type: Number, required: true })
  sizeInBytes: number;

  @Prop({ type: Number, default: null }) width?: number | null;
  @Prop({ type: Number, default: null }) height?: number | null;
  @Prop({ type: Number, default: null }) durationSec?: number | null;

  @Prop({ type: String, default: null }) title?: string | null;
  @Prop({ type: String, default: null }) alt?: string | null;
  @Prop({ type: String, default: null }) description?: string | null;

  @Prop({ type: String, enum: Object.values(MediaStatus), default: MediaStatus.PENDING })
  status: MediaStatus;

  @Prop({ type: [MediaVariantSchema], default: [] })
  variants: MediaVariant[];

  @Prop({ type: MediaStreamSchema, default: null })
  stream?: MediaStream | null;

  @Prop({ type: Date, default: null })
  processedAt?: Date | null;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const MediaSchema = SchemaFactory.createForClass(Media);

MediaSchema.plugin(scidPlugin, { type: ScidType.Media });
MediaSchema.index({ platform: 1, deleted: 1, createdAt: -1 });
MediaSchema.index({ platform: 1, kind: 1, deleted: 1 });
MediaSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: MEDIA_PENDING_TTL_SEC, partialFilterExpression: { status: MediaStatus.PENDING } },
);

MediaSchema.virtual('fileUrl').get(function (this: Media) {
  return cdnPublicUrl(this.path);
});

MediaSchema.virtual('previewUrl').get(function (this: Media) {
  const preview = this.variants?.[0];
  return cdnPublicUrl(preview?.path ?? this.path);
});
