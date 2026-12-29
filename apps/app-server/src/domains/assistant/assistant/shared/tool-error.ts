export interface ToolError {
  error: {
    code: string;
    message: string;
    context?: Record<string, unknown>;
  };
}

export function toolError(
  code: string,
  message: string,
  context?: Record<string, unknown>,
): ToolError {
  const error: ToolError['error'] = { code, message };
  if (context && Object.keys(context).length > 0) error.context = context;
  return { error };
}

export function isToolError(value: unknown): value is ToolError {
  const error = (value as { error?: { code?: unknown } } | null)?.error;
  return !!error && typeof error === 'object' && typeof error.code === 'string';
}

export function toolFailure(
  code: string,
  error: unknown,
  context?: Record<string, unknown>,
): ToolError {
  const status = (error as { status?: number } | null)?.status;
  const message = (error as Error | null)?.message || 'تعذّر تنفيذ العملية';
  return toolError(status === 404 ? 'not_found' : code, message, context);
}
