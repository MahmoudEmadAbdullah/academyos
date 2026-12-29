import type { ToolDefinition } from '../../shared/tool.types';
import { getOrderTool } from './get-order.tool';
import { getOrdersSummaryTool } from './get-orders-summary.tool';
import { listOrdersTool } from './list-orders.tool';
import { approveOrderTool, rejectOrderTool } from './review-order.tools';

export const ORDER_TOOLS: ToolDefinition[] = [
  listOrdersTool,
  getOrderTool,
  getOrdersSummaryTool,
  approveOrderTool,
  rejectOrderTool,
];
