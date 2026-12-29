export const EmbeddingProviders = {
  OPENAI: 'openai',
} as const;

export type EmbeddingProviderName =
  (typeof EmbeddingProviders)[keyof typeof EmbeddingProviders];

export interface EmbedOptions {
  provider?: EmbeddingProviderName;
}

export interface EmbeddingStrategy {
  readonly name: EmbeddingProviderName;
  readonly model: string;
  readonly normalized: boolean;
  embedBatch(texts: readonly string[]): Promise<number[][]>;
}

export interface ResolvedProvider {
  name: EmbeddingProviderName;
  model: string;
  normalized: boolean;
}

export const DEFAULT_EMBEDDING_PROVIDER: EmbeddingProviderName =
  EmbeddingProviders.OPENAI;
