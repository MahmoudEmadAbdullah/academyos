import { Injectable, Logger } from '@nestjs/common';
import { EmbeddingProvider, rankBySimilarity } from 'src/infra/ai/embeddings';
import type { ToolContext, ToolDefinition } from '../shared/tool.types';
import { canRunTool, toolDescription, toolName } from '../shared/tool.types';
import { ALL_DOMAIN_TOOLS } from '../tools/domain-tools';
import { rankLexically } from '../utils/lexical-rank.util';

interface IndexedTool {
  tool: ToolDefinition;
  name: string;
  description: string;
  vector: number[];
}

export interface ToolSearchHit {
  name: string;
  description: string;
  parameters: unknown;
  score: number | null;
}

const parametersOf = (tool: ToolDefinition): unknown =>
  (tool.schema as { function: { parameters?: unknown } }).function.parameters ??
  {};

@Injectable()
export class ToolIndexService {
  private readonly logger = new Logger(ToolIndexService.name);
  private index: Promise<IndexedTool[] | null> | null = null;

  constructor(private readonly embeddings: EmbeddingProvider) {}

  async search(
    query: string,
    topK: number,
    access: ToolContext['access'],
  ): Promise<ToolSearchHit[]> {
    const allowed = (tool: ToolDefinition) => canRunTool(tool, access);
    const lexical = (): ToolSearchHit[] =>
      rankLexically(
        query,
        ALL_DOMAIN_TOOLS.filter(allowed).map((tool) => ({
          item: tool,
          name: toolName(tool),
          text: toolDescription(tool),
        })),
        topK,
      ).map((hit) => ({
        name: toolName(hit.item),
        description: toolDescription(hit.item),
        parameters: parametersOf(hit.item),
        score: Number(hit.score.toFixed(2)),
      }));

    const indexed = await this.load();
    if (!indexed) return lexical();

    try {
      const vector = await this.embeddings.embed(query);
      return rankBySimilarity(
        vector,
        indexed.filter((item) => allowed(item.tool)),
        { topK, assumeNormalized: this.embeddings.resolve().normalized },
      ).map((hit) => ({
        name: hit.item.name,
        description: hit.item.description,
        parameters: parametersOf(hit.item.tool),
        score: Number(hit.score.toFixed(4)),
      }));
    } catch (error) {
      this.logger.warn(
        `tool search fell back to lexical ranking: ${(error as Error)?.message}`,
      );
      return lexical();
    }
  }

  private load(): Promise<IndexedTool[] | null> {
    this.index ??= this.build();
    return this.index;
  }

  private async build(): Promise<IndexedTool[] | null> {
    const tools = ALL_DOMAIN_TOOLS.map((tool) => ({
      tool,
      name: toolName(tool),
      description: toolDescription(tool),
    }));
    try {
      const vectors = await this.embeddings.embedBatch(
        tools.map((tool) => `${tool.name}: ${tool.description}`),
      );
      const resolved = this.embeddings.resolve();
      this.logger.log(
        `indexed ${tools.length} tools (provider=${resolved.name} model=${resolved.model})`,
      );
      return tools.map((tool, i) => ({ ...tool, vector: vectors[i] }));
    } catch (error) {
      this.logger.warn(
        `tool embeddings unavailable — searchTools ranks lexically: ${(error as Error)?.message}`,
      );
      this.index = null;
      return null;
    }
  }
}
