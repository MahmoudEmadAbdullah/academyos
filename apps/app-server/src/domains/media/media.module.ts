import { Module } from '@nestjs/common';
import { AdminMediaModule } from './admin-media/admin-media.module';
import { MediaModule } from './media/media.module';

@Module({
  imports: [MediaModule, AdminMediaModule],
  exports: [MediaModule, AdminMediaModule],
})
export class MediaDomainModule {}
