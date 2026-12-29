import { Module } from '@nestjs/common';
import { TuitionModule } from './tuition/tuition.module';

@Module({
  imports: [TuitionModule],
  exports: [TuitionModule],
})
export class TuitionDomainModule {}
