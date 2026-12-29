import type { ToolDefinition } from '../../shared/tool.types';
import { createJoinCodeTool } from './create-join-code.tool';
import { listJoinCodesTool } from './list-join-codes.tool';
import { listStudentGroupsTool } from './list-student-groups.tool';

export const GROUP_TOOLS: ToolDefinition[] = [
  listStudentGroupsTool,
  listJoinCodesTool,
  createJoinCodeTool,
];
