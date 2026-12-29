import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CdnStorageModule } from 'src/domains/cdn/storage/storage.module';
import { CdnStreamingModule } from 'src/domains/cdn/streaming/streaming.module';
import { Media, MediaSchema } from './schemas/media.schema';
import {
  GetPlatformMediaUsageService,
  CreateMediaUploadService,
  ConfirmMediaUploadService,
  FindPlatformMediaService,
  FindMediaByIdService,
  FindMediaByIdsService,
  AssertMediaBelongsToPlatformService,
  UpdateMediaService,
  DeleteMediaService,
  ProcessMediaImageService,
  TranscodeMediaVideoService,
  OpenMediaStreamService,
  EnsureMediaStreamService,
  OpenMediaFileService,
  CountPlatformStorageService,
} from './services';

const services = [
  CountPlatformStorageService,
  GetPlatformMediaUsageService,
  CreateMediaUploadService,
  ConfirmMediaUploadService,
  FindPlatformMediaService,
  FindMediaByIdService,
  FindMediaByIdsService,
  AssertMediaBelongsToPlatformService,
  UpdateMediaService,
  DeleteMediaService,
  ProcessMediaImageService,
  TranscodeMediaVideoService,
  OpenMediaStreamService,
  EnsureMediaStreamService,
  OpenMediaFileService,
];

@Module({
  imports: [MongooseModule.forFeature([{ name: Media.name, schema: MediaSchema }]), CdnStorageModule, CdnStreamingModule],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class MediaModule {}
