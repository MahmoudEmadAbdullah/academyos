import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions';

type Message = ChatCompletionMessageParam;
type WithCalls = { tool_calls?: { id: string }[] };
type ToolReply = { tool_call_id?: string };

export function sanitizeHistory(messages: Message[]): Message[] {
  const cleaned: Message[] = [];

  for (let i = 0; i < messages.length; i++) {
    const message = messages[i];

    if (message.role === 'tool') {
      const previous = cleaned[cleaned.length - 1] as
        (Message & WithCalls) | undefined;
      const answered =
        previous?.role === 'assistant' &&
        previous.tool_calls?.some(
          (call) => call.id === (message as ToolReply).tool_call_id,
        );
      if (answered) cleaned.push(message);
      continue;
    }

    const calls =
      message.role === 'assistant'
        ? (message as WithCalls).tool_calls
        : undefined;
    if (calls?.length) {
      const expected = new Set(calls.map((call) => call.id));
      const replies: Message[] = [];
      let j = i + 1;
      while (j < messages.length && messages[j].role === 'tool') {
        const reply = messages[j] as Message & ToolReply;
        if (reply.tool_call_id && expected.has(reply.tool_call_id)) {
          replies.push(reply);
          expected.delete(reply.tool_call_id);
        }
        j++;
      }
      if (expected.size > 0) {
        i = j - 1;
        continue;
      }
      cleaned.push(message, ...replies);
      i += replies.length;
      continue;
    }

    cleaned.push(message);
  }

  return cleaned;
}
