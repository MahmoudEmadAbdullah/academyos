import { Module } from '@nestjs/common';
import { MediaModule } from '../media/media.module';
import { GetMediaOverviewService } from './services';

@Module({
  imports: [MediaModule],
  providers: [GetMediaOverviewService],
  exports: [GetMediaOverviewService],
})
export class AdminMediaModule {}
