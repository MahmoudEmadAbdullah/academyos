import type { EntitlementKey } from 'src/shared/constants';
import type { ResolvedBilling } from 'src/domains/billing/entitlements/utils/resolve-entitlements.util';
import type { ChatCompletionTool } from 'openai/resources/chat/completions';
import type { ToolServices } from './tool-services.types';
import { PlatformAction } from '@academyos/enums';

export type { ToolServices };

export interface ToolContext {
  platformId: string;
  subdomain: string;
  userId: string;
  access: { isOwner: boolean; actions: PlatformAction[] };
  confirmed: boolean;
  currency: string | null;
  billing: ResolvedBilling;
  assertLimit: (key: EntitlementKey) => Promise<void>;
  services: ToolServices;
}

export type ToolHandler = (
  args: Record<string, any>,
  ctx: ToolContext,
) => Promise<unknown>;

export interface ToolDefinition {
  schema: ChatCompletionTool;
  requiredActions?: PlatformAction[];
  write?: boolean;
  feature?: EntitlementKey;
  limit?: EntitlementKey;
  page?: string | ((result: Record<string, any>) => string | undefined);
  isClientAction?: boolean;
  timeoutMs?: number;
  handler: ToolHandler;
}

export const toolName = (tool: ToolDefinition): string =>
  (tool.schema as { function: { name: string } }).function.name;

export const toolDescription = (tool: ToolDefinition): string =>
  (tool.schema as { function: { description?: string } }).function
    .description ?? '';

export const canRunTool = (
  tool: ToolDefinition,
  access: ToolContext['access'],
): boolean =>
  !tool.requiredActions?.length ||
  access.isOwner ||
  tool.requiredActions.some((action) => access.actions.includes(action));
