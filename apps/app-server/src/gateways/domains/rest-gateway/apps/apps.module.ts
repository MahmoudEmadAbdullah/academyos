import { Module } from '@nestjs/common';
import { AppsMeetingsModule } from 'src/domains/apps/meetings/meetings.module';
import { RestMeetingsController } from './controllers/meetings.controller';

@Module({
  imports: [AppsMeetingsModule],
  controllers: [RestMeetingsController],
})
export class RestAppsDomainModule {}
