import { Module } from '@nestjs/common';
import { ChatGptService } from './chatgpt.service';
import {
  ChatGptGenerateJsonService,
  ChatGptGenerateTextService,
  ChatGptStreamTextService,
} from './services';

@Module({
  providers: [
    ChatGptService,
    ChatGptGenerateTextService,
    ChatGptGenerateJsonService,
    ChatGptStreamTextService,
  ],
  exports: [ChatGptService],
})
export class ChatGptModule {}
