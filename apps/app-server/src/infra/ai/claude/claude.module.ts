import { Module } from '@nestjs/common';
import { ClaudeSdkModule } from './sdk/claude-sdk.module';

@Module({
  imports: [ClaudeSdkModule],
  exports: [ClaudeSdkModule],
})
export class ClaudeModule {}
