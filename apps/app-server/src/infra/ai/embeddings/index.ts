export { EmbeddingsModule } from './embeddings.module';
export { EmbeddingProvider } from './embedding-provider.service';
export {
  EmbeddingProviders,
  DEFAULT_EMBEDDING_PROVIDER,
} from './embedding.types';
export type {
  EmbeddingProviderName,
  EmbedOptions,
  EmbeddingStrategy,
  ResolvedProvider,
} from './embedding.types';
export { cosineSimilarity, dotProduct } from './cosine.util';
export { rankBySimilarity } from './rank.util';
export type { Vectorized, RankHit, RankOptions } from './rank.util';
