import { Module } from '@nestjs/common';
import { SendStudentNoticeService } from './services';

@Module({
  providers: [SendStudentNoticeService],
  exports: [SendStudentNoticeService],
})
export class StudentNoticesModule {}
