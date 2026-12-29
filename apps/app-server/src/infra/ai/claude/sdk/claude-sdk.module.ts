import { Module } from '@nestjs/common';
import { ClaudeSdkService } from './claude-sdk.service';
import {
  ClaudeSdkGenerateJsonService,
  ClaudeSdkGenerateTextService,
  ClaudeSdkStreamTextService,
} from './services';

@Module({
  providers: [
    ClaudeSdkService,
    ClaudeSdkGenerateTextService,
    ClaudeSdkGenerateJsonService,
    ClaudeSdkStreamTextService,
  ],
  exports: [ClaudeSdkService],
})
export class ClaudeSdkModule {}
