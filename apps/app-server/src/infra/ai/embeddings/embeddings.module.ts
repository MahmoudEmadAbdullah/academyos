import { Module } from '@nestjs/common';
import { EmbeddingProvider } from './embedding-provider.service';
import { OpenAIEmbeddingStrategy } from './strategies/openai-embedding.strategy';

@Module({
  providers: [OpenAIEmbeddingStrategy, EmbeddingProvider],
  exports: [EmbeddingProvider],
})
export class EmbeddingsModule {}
