import type { ToolDefinition } from '../../shared/tool.types';
import { listCertificatesTool } from './list-certificates.tool';

export const CERTIFICATE_TOOLS: ToolDefinition[] = [listCertificatesTool];
