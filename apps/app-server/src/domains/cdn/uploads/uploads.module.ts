import { Module } from '@nestjs/common';
import { UsersModule } from 'src/domains/users/users/users.module';
import { CdnStorageModule } from '../storage/storage.module';
import { ConfirmUploadService, LogicAfterUploadService } from './services';

const services = [ConfirmUploadService, LogicAfterUploadService];

@Module({
  imports: [CdnStorageModule, UsersModule],
  providers: services,
  exports: services,
})
export class CdnUploadsModule {}
