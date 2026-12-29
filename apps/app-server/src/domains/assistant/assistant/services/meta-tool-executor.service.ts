import { Injectable } from '@nestjs/common';
import { buildFormatIndex, getFormatBody } from '../formats/format-registry';
import { toolError } from '../shared/tool-error';
import type { ToolContext } from '../shared/tool.types';
import { META_TOOL_NAMES } from '../tools/meta/meta-tool.types';
import { executeDomainTool, findDomainTool } from '../tools/registry';
import { ToolIndexService } from './tool-index.service';

export interface MetaToolResult {
  result: unknown;
  delegatedTool?: string;
}

type Args = Record<string, unknown> | null | undefined;

@Injectable()
export class MetaToolExecutorService {
  constructor(private readonly toolIndex: ToolIndexService) {}

  isMetaTool(name: string): boolean {
    return (Object.values(META_TOOL_NAMES) as string[]).includes(name);
  }

  async execute(
    name: string,
    args: Args,
    ctx: ToolContext,
  ): Promise<MetaToolResult> {
    switch (name) {
      case META_TOOL_NAMES.searchTools:
        return { result: await this.searchTools(args, ctx) };
      case META_TOOL_NAMES.executeTool:
        return this.executeTool(args, ctx);
      case META_TOOL_NAMES.getFormat:
        return { result: this.getFormat(args) };
      default:
        return {
          result: toolError('unknown_meta_tool', `meta tool ${name} not found`),
        };
    }
  }

  private async searchTools(args: Args, ctx: ToolContext): Promise<unknown> {
    const query = typeof args?.query === 'string' ? args.query.trim() : '';
    if (!query) return toolError('invalid_query', 'query مطلوب');

    const requested = Number(args?.topK);
    const topK = Number.isFinite(requested)
      ? Math.min(Math.max(Math.floor(requested), 1), 10)
      : 5;
    const matches = await this.toolIndex.search(query, topK, ctx.access);

    return {
      query,
      matches,
      hint: matches.length
        ? 'نادِ executeTool بـname من القايمة و params بشكل parameters بتاعها.'
        : 'مفيش أداة مطابقة — جرّب صيغة تانية، أو قول للمستخدم إن العملية دي مش متاحة من هنا.',
    };
  }

  private async executeTool(
    args: Args,
    ctx: ToolContext,
  ): Promise<MetaToolResult> {
    const target = typeof args?.name === 'string' ? args.name.trim() : '';
    if (!target)
      return { result: toolError('invalid_tool_name', 'name مطلوب') };

    if (!findDomainTool(target)) {
      const suggestions = (
        await this.toolIndex.search(target, 3, ctx.access).catch(() => [])
      ).map((hit) => hit.name);
      return {
        result: toolError(
          'tool_not_found',
          suggestions.length
            ? `مفيش أداة بالاسم ده. الأقرب: ${suggestions.join(' / ')}. نادِ executeTool تاني بالاسم الصح بالظبط.`
            : 'مفيش أداة بالاسم ده. نادِ searchTools الأول وخد الاسم زي ما يرجع.',
          { name: target, suggestions },
        ),
      };
    }

    const params =
      [args?.params, args?.args, args?.arguments].find(
        (bag): bag is Record<string, unknown> =>
          !!bag && typeof bag === 'object' && !Array.isArray(bag),
      ) ?? {};

    return {
      result: await executeDomainTool(target, params, ctx),
      delegatedTool: target,
    };
  }

  private getFormat(args: Args): unknown {
    const name = typeof args?.name === 'string' ? args.name.trim() : '';
    if (!name) return toolError('invalid_format_name', 'name مطلوب');

    if (name === 'index') {
      return {
        name: 'index',
        body: buildFormatIndex(),
        hint: 'نادِ getFormat بـname من القايمة عشان تجيب الشكل الكامل.',
      };
    }

    const body = getFormatBody(name);
    return body
      ? { name, body }
      : toolError(
          'format_not_found',
          `الـformat "${name}" مش موجود — نادِ getFormat({name:"index"}) للقايمة.`,
          { name },
        );
  }
}
