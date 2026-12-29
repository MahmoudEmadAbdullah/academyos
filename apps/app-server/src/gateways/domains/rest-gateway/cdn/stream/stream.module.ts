import { Module } from '@nestjs/common';
import { CdnStreamingModule } from 'src/domains/cdn/streaming/streaming.module';
import { MediaModule } from 'src/domains/media/media/media.module';
import { AccessModule } from 'src/domains/courses/access/access.module';
import { RestStreamController } from './controllers/stream.controller';

@Module({
  imports: [CdnStreamingModule, MediaModule, AccessModule],
  controllers: [RestStreamController],
})
export class RestStreamModule {}
