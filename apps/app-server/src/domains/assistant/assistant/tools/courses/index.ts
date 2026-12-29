import type { ToolDefinition } from '../../shared/tool.types';
import { createCourseTool } from './create-course.tool';
import { getCourseTool } from './get-course.tool';
import { listCoursesTool } from './list-courses.tool';
import { publishCourseTool } from './publish-course.tool';

export const COURSE_TOOLS: ToolDefinition[] = [
  listCoursesTool,
  getCourseTool,
  createCourseTool,
  publishCourseTool,
];
