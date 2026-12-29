import { Injectable } from '@nestjs/common';
import {
  DEFAULT_EMBEDDING_PROVIDER,
  type EmbedOptions,
  type EmbeddingProviderName,
  type EmbeddingStrategy,
  type ResolvedProvider,
} from './embedding.types';
import { OpenAIEmbeddingStrategy } from './strategies/openai-embedding.strategy';

@Injectable()
export class EmbeddingProvider {
  private readonly strategies: Map<EmbeddingProviderName, EmbeddingStrategy>;

  constructor(openai: OpenAIEmbeddingStrategy) {
    this.strategies = new Map(
      [openai].map((strategy) => [
        strategy.name,
        strategy as EmbeddingStrategy,
      ]),
    );
  }

  async embed(text: string, opts?: EmbedOptions): Promise<number[]> {
    const [vector] = await this.embedBatch([text], opts);
    return vector;
  }

  async embedBatch(
    texts: readonly string[],
    opts?: EmbedOptions,
  ): Promise<number[][]> {
    if (texts.length === 0) return [];
    return this.resolveStrategy(opts?.provider).embedBatch(texts);
  }

  resolve(provider?: EmbeddingProviderName): ResolvedProvider {
    const strategy = this.resolveStrategy(provider);
    return {
      name: strategy.name,
      model: strategy.model,
      normalized: strategy.normalized,
    };
  }

  listProviders(): ResolvedProvider[] {
    return [...this.strategies.values()].map((strategy) => ({
      name: strategy.name,
      model: strategy.model,
      normalized: strategy.normalized,
    }));
  }

  private resolveStrategy(name?: EmbeddingProviderName): EmbeddingStrategy {
    const key = name ?? DEFAULT_EMBEDDING_PROVIDER;
    const strategy = this.strategies.get(key);
    if (!strategy) {
      const available = [...this.strategies.keys()].join(', ');
      throw new Error(
        `Unknown embedding provider "${key}". Available: ${available}`,
      );
    }
    return strategy;
  }
}
