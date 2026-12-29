import type { ToolDefinition } from '../../shared/tool.types';
import { createCouponTool, listCouponsTool, setCouponActiveTool } from './coupon.tools';

export const COUPON_TOOLS: ToolDefinition[] = [listCouponsTool, createCouponTool, setCouponActiveTool];
