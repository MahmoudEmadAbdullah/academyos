import type { ToolDefinition } from '../../shared/tool.types';
import { getMediaUsageTool } from './get-media-usage.tool';
import { listMediaTool } from './list-media.tool';

export const MEDIA_TOOLS: ToolDefinition[] = [listMediaTool, getMediaUsageTool];
