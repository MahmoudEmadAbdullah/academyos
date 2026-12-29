import { Module } from '@nestjs/common';
import {
  CreateUploadUrlService,
  DeleteStoredFilesService,
  GenerateImageVariantsService,
  VerifyUploadedObjectService,
} from './services';

const services = [
  CreateUploadUrlService,
  VerifyUploadedObjectService,
  GenerateImageVariantsService,
  DeleteStoredFilesService,
];

@Module({
  providers: [...services],
  exports: [...services],
})
export class CdnStorageModule {}
