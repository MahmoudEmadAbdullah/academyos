import type { ToolDefinition } from '../../shared/tool.types';
import { getPlatformAnalyticsTool } from './get-platform-analytics.tool';
import { getPlatformHealthTool } from './get-platform-health.tool';
import { buildPlatformInsightTool, getPlatformInsightTool } from './platform-insight.tools';

export const ANALYTICS_TOOLS: ToolDefinition[] = [
  getPlatformAnalyticsTool,
  getPlatformHealthTool,
  getPlatformInsightTool,
  buildPlatformInsightTool,
];
