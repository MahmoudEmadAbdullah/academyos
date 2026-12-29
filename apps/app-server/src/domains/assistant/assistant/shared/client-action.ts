export interface ClientActionPayload {
  name: string;
  args: Record<string, unknown>;
  label?: string;
}

export interface ClientActionResult {
  __clientAction: ClientActionPayload;
  forModel: unknown;
}

export function clientAction(
  payload: ClientActionPayload,
  forModel: unknown,
): ClientActionResult {
  return { __clientAction: payload, forModel };
}

export function isClientActionResult(
  value: unknown,
): value is ClientActionResult {
  return (
    !!value &&
    typeof value === 'object' &&
    '__clientAction' in value &&
    'forModel' in value
  );
}
