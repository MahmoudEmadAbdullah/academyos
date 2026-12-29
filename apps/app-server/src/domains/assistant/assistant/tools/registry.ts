import { ENTITLEMENTS } from 'src/shared/constants';
import { isOpen } from 'src/domains/billing/entitlements/utils/resolve-entitlements.util';
import { CONFIRM_PREFIX, toolTimeoutMs } from '../runtime.config';
import { isToolError, toolError } from '../shared/tool-error';
import type { ToolContext, ToolDefinition } from '../shared/tool.types';
import { canRunTool } from '../shared/tool.types';
import { DOMAIN_TOOL_MAP } from './domain-tools';

const TIMEOUT = Symbol('tool-timeout');

function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
): Promise<T | typeof TIMEOUT> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const guard = new Promise<typeof TIMEOUT>((resolve) => {
    timer = setTimeout(() => resolve(TIMEOUT), ms);
  });
  return Promise.race([promise, guard]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

export const findDomainTool = (name: string): ToolDefinition | undefined =>
  DOMAIN_TOOL_MAP[name];

export const isClientActionTool = (name: string): boolean =>
  DOMAIN_TOOL_MAP[name]?.isClientAction === true;

export async function executeDomainTool(
  name: string,
  args: Record<string, unknown>,
  ctx: ToolContext,
): Promise<unknown> {
  const tool = DOMAIN_TOOL_MAP[name];
  if (!tool)
    return toolError('tool_not_found', `الأداة "${name}" غير موجودة`, { name });

  if (!canRunTool(tool, ctx.access)) {
    return toolError(
      'forbidden',
      'المستخدم مالوش صلاحية على العملية دي — قوله إنها محتاجة صلاحية من مالك المنصّة.',
      { tool: name },
    );
  }

  if (tool.write && !ctx.confirmed) {
    return toolError(
      'confirmation_required',
      `العملية دي محتاجة تأكيد من المستخدم. اطبع بلوك action_confirm (هات شكله بـgetFormat({name:"action_confirm"})) واستنّى رسالة بادئة بـ«${CONFIRM_PREFIX}».`,
      { tool: name },
    );
  }

  if (tool.write && !ctx.billing.active) {
    return toolError(
      'subscription_required',
      'باقة المنصّة انتهت — قول للمستخدم إن التعديل متوقّف لحد ما يجدّد اشتراكه من صفحة الباقة.',
      { tool: name },
    );
  }

  if (tool.feature && !isOpen(ctx.billing.values[tool.feature])) {
    return toolError(
      'feature_not_available',
      `«${ENTITLEMENTS[tool.feature].label.ar}» مش في باقة المنصّة الحالية — قول للمستخدم إنها محتاجة ترقية الباقة.`,
      { tool: name, entitlement: tool.feature },
    );
  }

  if (tool.limit) {
    try {
      await ctx.assertLimit(tool.limit);
    } catch (error) {
      return toolError('limit_reached', (error as Error)?.message ?? 'المنصّة وصلت حدّ باقتها', {
        tool: name,
        entitlement: tool.limit,
      });
    }
  }

  const timeout = tool.timeoutMs ?? toolTimeoutMs();
  try {
    const result = await withTimeout(tool.handler(args ?? {}, ctx), timeout);
    if (result === TIMEOUT) {
      return toolError(
        'tool_timeout',
        `العملية خدت أكتر من ${Math.round(timeout / 1000)} ثانية ومارجعتش — جرّب تاني.`,
        { tool: name },
      );
    }
    return result;
  } catch (error) {
    return toolError(
      'tool_execution_failed',
      (error as Error)?.message ?? 'فشل تنفيذ العملية',
      { tool: name },
    );
  }
}

export { isToolError };
