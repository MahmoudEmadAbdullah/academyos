import type { ToolDefinition } from '../shared/tool.types';
import { toolName } from '../shared/tool.types';
import { ANALYTICS_TOOLS } from './analytics';
import { CERTIFICATE_TOOLS } from './certificates';
import { navigateTool } from './client-actions/navigate.tool';
import { refreshTool } from './client-actions/refresh.tool';
import { BLOG_TOOLS } from './blog';
import { COUPON_TOOLS } from './coupons';
import { COURSE_TOOLS } from './courses';
import { EXAM_TOOLS } from './exams';
import { GROUP_TOOLS } from './groups';
import { MEDIA_TOOLS } from './media';
import { MENU_TOOLS } from './menus';
import { OFFER_TOOLS } from './offers';
import { RETENTION_TOOLS } from './retention';
import { ORDER_TOOLS } from './orders';
import { STUDENT_TOOLS } from './students';
import { THEME_TOOLS } from './themes';

export const ALL_DOMAIN_TOOLS: ToolDefinition[] = [
  ...COURSE_TOOLS,
  ...STUDENT_TOOLS,
  ...GROUP_TOOLS,
  ...ORDER_TOOLS,
  ...OFFER_TOOLS,
  ...COUPON_TOOLS,
  ...BLOG_TOOLS,
  ...RETENTION_TOOLS,
  ...EXAM_TOOLS,
  ...CERTIFICATE_TOOLS,
  ...MEDIA_TOOLS,
  ...MENU_TOOLS,
  ...THEME_TOOLS,
  ...ANALYTICS_TOOLS,
  navigateTool,
  refreshTool,
];

export const DOMAIN_TOOL_MAP: Record<string, ToolDefinition> =
  Object.fromEntries(ALL_DOMAIN_TOOLS.map((tool) => [toolName(tool), tool]));
