export type AtlasLine = { event: string; data: Record<string, unknown>; seq?: number; replay?: boolean };

export async function* readLines(body: ReadableStream<Uint8Array>): AsyncGenerator<AtlasLine> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  const parse = (raw: string): AtlasLine | null => {
    const text = raw.trim();
    if (!text) return null;
    try {
      const line = JSON.parse(text) as AtlasLine;
      return typeof line?.event === "string" ? { ...line, data: line.data ?? {} } : null;
    } catch {
      return null;
    }
  };
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let cut: number;
      while ((cut = buffer.indexOf("\n")) >= 0) {
        const line = parse(buffer.slice(0, cut));
        buffer = buffer.slice(cut + 1);
        if (line) yield line;
      }
    }
    const rest = parse(buffer);
    if (rest) yield rest;
  } finally {
    reader.releaseLock();
  }
}

export const RESUME_BACKOFF_MS = [1000, 2000, 4000, 8000, 15000];
export const RETRY_AFTER_MS = 5000;
export const RETRY_MAX = 3;
const REMEMBER_MS = 60 * 60 * 1000;
export const CONFIRM_FRESH_MS = 5 * 60 * 1000;

const openKey = (subdomain: string) => `atlas:open:${subdomain}`;

export function rememberConversation(subdomain: string, conversationId: string | null) {
  try {
    if (conversationId) localStorage.setItem(openKey(subdomain), JSON.stringify({ conversationId, at: Date.now() }));
    else localStorage.removeItem(openKey(subdomain));
  } catch {
  }
}

export function rememberedConversation(subdomain: string): string | null {
  try {
    const saved = JSON.parse(localStorage.getItem(openKey(subdomain)) ?? "null") as { conversationId?: string; at?: number } | null;
    if (!saved?.conversationId || !saved.at || Date.now() - saved.at > REMEMBER_MS) return null;
    return saved.conversationId;
  } catch {
    return null;
  }
}
