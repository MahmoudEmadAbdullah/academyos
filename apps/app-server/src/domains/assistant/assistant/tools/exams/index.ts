import type { ToolDefinition } from '../../shared/tool.types';
import { examReportTool, listExamsTool, listPaperExamsTool } from './exam.tools';

export const EXAM_TOOLS: ToolDefinition[] = [listExamsTool, listPaperExamsTool, examReportTool];
