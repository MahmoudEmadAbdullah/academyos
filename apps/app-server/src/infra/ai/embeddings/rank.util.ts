import { cosineSimilarity, dotProduct } from './cosine.util';

export interface Vectorized {
  vector: readonly number[];
}

export interface RankHit<T> {
  item: T;
  score: number;
}

export interface RankOptions {
  topK?: number;
  minScore?: number;
  assumeNormalized?: boolean;
}

export function rankBySimilarity<T extends Vectorized>(
  queryVector: readonly number[],
  items: readonly T[],
  opts: RankOptions = {},
): RankHit<T>[] {
  const { topK = 5, minScore = 0, assumeNormalized = true } = opts;
  if (queryVector.length === 0 || items.length === 0) return [];
  const score = assumeNormalized ? dotProduct : cosineSimilarity;
  return items
    .map((item) => ({ item, score: score(queryVector, item.vector) }))
    .filter((hit) => hit.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}
