import type { ToolDefinition } from '../../shared/tool.types';
import { draftBlogPostTool, listBlogPostsTool } from './blog.tools';

export const BLOG_TOOLS: ToolDefinition[] = [listBlogPostsTool, draftBlogPostTool];
