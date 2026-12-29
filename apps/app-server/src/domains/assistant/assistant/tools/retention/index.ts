import type { ToolDefinition } from '../../shared/tool.types';
import {
  listAbandonedCheckoutsTool,
  listAtRiskStudentsTool,
  remindAbandonedCheckoutsTool,
  remindAtRiskStudentsTool,
  setCheckoutAutoRemindTool,
} from './retention.tools';

export const RETENTION_TOOLS: ToolDefinition[] = [
  listAtRiskStudentsTool,
  remindAtRiskStudentsTool,
  listAbandonedCheckoutsTool,
  remindAbandonedCheckoutsTool,
  setCheckoutAutoRemindTool,
];
