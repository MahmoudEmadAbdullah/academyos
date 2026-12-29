import { Injectable } from '@nestjs/common';
import { AiProvider, AiProviderType } from './ai.types';
import { ChatGptService } from './chatgpt/chatgpt.service';
import { ClaudeSdkService } from './claude/sdk/claude-sdk.service';
import { DeepseekService } from './deepseek/deepseek.service';

@Injectable()
export class AiFactory {
  constructor(
    private readonly chatGptService: ChatGptService,
    private readonly deepseekService: DeepseekService,
    private readonly claudeSdkService: ClaudeSdkService,
  ) {}

  getProvider(type: AiProviderType): AiProvider {
    switch (type) {
      case AiProviderType.CLAUDE_SDK:
        return this.claudeSdkService;
      case AiProviderType.DEEPSEEK:
        return this.deepseekService;
      case AiProviderType.CHATGPT:
      default:
        return this.chatGptService;
    }
  }
}
