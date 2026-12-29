import { Field, Float, ID, Int, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiPaginationInfo } from '../../../shared/models/pagination.model';
import { MediaKind, MediaStatus, StreamStatus } from '@academyos/enums';

@ObjectType('ApiMediaVariant')
export class ApiMediaVariant {
  @Field(() => Int) width: number;
  @Field(() => Int) height: number;
  @Field(() => String) url: string;
}

@ObjectType('ApiMediaStream')
export class ApiMediaStream {
  @Field(() => StreamStatus) status: StreamStatus;
  @Field(() => Int, { nullable: true }) durationSec: number | null;
  @Field(() => [Int]) heights: number[];
  @Field(() => String, { nullable: true, description: 'سبب الفشل لو FAILED' }) error: string | null;
}

@ObjectType('ApiMedia')
export class ApiMedia {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => ID) platform: string;
  @Field(() => MediaKind) kind: MediaKind;
  @Field(() => String) file: string;
  @Field(() => String) mimetype: string;
  @Field(() => Float) sizeInBytes: number;
  @Field(() => Int, { nullable: true }) width?: number | null;
  @Field(() => Int, { nullable: true }) height?: number | null;
  @Field(() => Float, { nullable: true }) durationSec?: number | null;
  @Field(() => String, { nullable: true }) title?: string | null;
  @Field(() => String, { nullable: true }) alt?: string | null;
  @Field(() => String, { nullable: true }) description?: string | null;
  @Field(() => MediaStatus) status: MediaStatus;
  @Field(() => String) fileUrl: string;
  @Field(() => String, { description: 'أصغر نسخة webp — والأصل لحد ما التصغير يخلص' })
  previewUrl: string;
  @Field(() => [ApiMediaVariant], { description: 'من الأصغر للأكبر — للـsrcset. فاضية للأنواع اللي مابتتصغّرش' })
  variants: ApiMediaVariant[];
  @Field(() => ApiMediaStream, { nullable: true, description: 'الفيديو بس — null قبل التأكيد' })
  stream?: ApiMediaStream | null;
  @Field(() => Date, { nullable: true }) createdAt?: Date;
}

@ObjectType('ApiMediaResponse')
export class ApiMediaResponse extends BaseResponse {
  @Field(() => ApiMedia) media: ApiMedia;
}

@ObjectType('ApiMediaListResponse')
export class ApiMediaListResponse extends BaseResponse {
  @Field(() => [ApiMedia]) data: ApiMedia[];
  @Field(() => ApiPaginationInfo) pagination: ApiPaginationInfo;
}

@ObjectType('ApiMediaUploadResponse')
export class ApiMediaUploadResponse extends BaseResponse {
  @Field(() => ApiMedia) media: ApiMedia;
  @Field(() => String, { description: 'PUT الملف هنا مباشرة بنفس Content-Type' }) uploadUrl: string;
  @Field(() => Int) expiresInSec: number;
}

@ObjectType('ApiMediaUsage')
export class ApiMediaUsage {
  @Field(() => Float) usedBytes: number;
  @Field(() => Float, { nullable: true }) quotaBytes: number | null;
  @Field(() => Int) files: number;

  @Field(() => Boolean) uploadsEnabled: boolean;
}

@ObjectType('ApiMediaUsageResponse')
export class ApiMediaUsageResponse extends BaseResponse {
  @Field(() => ApiMediaUsage) usage: ApiMediaUsage;
}
