import { Global, Module } from '@nestjs/common';
import { AiFactory } from './ai.factory';
import { AiService } from './ai.service';
import { ChatGptModule } from './chatgpt/chatgpt.module';
import { ClaudeModule } from './claude/claude.module';
import { DeepseekModule } from './deepseek/deepseek.module';
import { EmbeddingsModule } from './embeddings/embeddings.module';
import { AiVisionService } from './vision/ai-vision.service';

@Global()
@Module({
  imports: [ChatGptModule, DeepseekModule, ClaudeModule, EmbeddingsModule],
  providers: [AiService, AiFactory, AiVisionService],
  exports: [
    AiService,
    AiFactory,
    AiVisionService,
    ChatGptModule,
    DeepseekModule,
    ClaudeModule,
    EmbeddingsModule,
  ],
})
export class AiModule {}
