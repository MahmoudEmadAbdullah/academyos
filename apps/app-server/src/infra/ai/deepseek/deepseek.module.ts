import { Module } from '@nestjs/common';
import { DeepseekService } from './deepseek.service';
import {
  DeepseekGenerateJsonService,
  DeepseekGenerateTextService,
  DeepseekStreamTextService,
} from './services';

@Module({
  providers: [
    DeepseekService,
    DeepseekGenerateTextService,
    DeepseekGenerateJsonService,
    DeepseekStreamTextService,
  ],
  exports: [DeepseekService],
})
export class DeepseekModule {}
