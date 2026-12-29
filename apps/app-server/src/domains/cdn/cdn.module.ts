import { Module } from '@nestjs/common';
import { CdnStorageModule } from './storage/storage.module';
import { CdnStreamingModule } from './streaming/streaming.module';
import { CdnFilesModule } from './files/files.module';
import { CdnUploadsModule } from './uploads/uploads.module';

@Module({
  imports: [CdnStorageModule, CdnStreamingModule, CdnFilesModule, CdnUploadsModule],
  exports: [CdnStorageModule, CdnStreamingModule, CdnFilesModule, CdnUploadsModule],
})
export class CdnDomainModule {}
