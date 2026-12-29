import type { ToolDefinition } from '../../shared/tool.types';
import { getMenuTool, listMenusTool } from './menu.tools';

export const MENU_TOOLS: ToolDefinition[] = [listMenusTool, getMenuTool];
