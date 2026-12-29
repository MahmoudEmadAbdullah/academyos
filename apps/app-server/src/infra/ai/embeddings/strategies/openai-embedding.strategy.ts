import { Injectable } from '@nestjs/common';
import { chatGptClient } from '../../chatgpt/chatgpt.client';
import { EmbeddingProviders, type EmbeddingStrategy } from '../embedding.types';

@Injectable()
export class OpenAIEmbeddingStrategy implements EmbeddingStrategy {
  readonly name = EmbeddingProviders.OPENAI;
  readonly model = 'text-embedding-3-large';
  readonly normalized = true;

  async embedBatch(texts: readonly string[]): Promise<number[][]> {
    if (texts.length === 0) return [];
    const res = await chatGptClient().embeddings.create({
      model: this.model,
      input: texts as string[],
    });
    return res.data.map((row) => row.embedding);
  }
}
