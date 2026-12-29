import type { ToolDefinition } from '../../shared/tool.types';
import { getStudentsSummaryTool } from './get-students-summary.tool';
import { listStudentsTool } from './list-students.tool';
import { updateStudentStatusTool } from './update-student-status.tool';

export const STUDENT_TOOLS: ToolDefinition[] = [
  listStudentsTool,
  getStudentsSummaryTool,
  updateStudentStatusTool,
];
