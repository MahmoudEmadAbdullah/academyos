import { TRANSLATION_VALUE_MAX } from 'src/shared/constants';

export interface DraftRequestItem {
  id: string;
  text: string;
}

const LANGUAGE_NAMES: Record<string, string> = { ar: 'Arabic', en: 'English' };

export function buildDraftPrompt(from: string, to: string, platformName: string, items: DraftRequestItem[]): string {
  const source = LANGUAGE_NAMES[from] ?? from;
  const target = LANGUAGE_NAMES[to] ?? to;
  const tone =
    to === 'ar'
      ? 'Write in simple, polite Modern Standard Arabic (not colloquial Egyptian).'
      : 'Write natural, clear, friendly English suitable for a learning platform.';
  return [
    `You translate the website texts of an online academy called "${platformName}" from ${source} to ${target}.`,
    tone,
    'Rules:',
    '- Translate every item. Return the same ids, one translation per id, nothing else.',
    '- Keep square-bracket highlight markers: "[word]" must stay around the translated word, e.g. "Learn a [skill]".',
    '- Keep line breaks, markdown (**bold**, lists, links), numbers, prices, URLs, emails, phone numbers and emojis exactly.',
    '- Do not translate personal names or brand names — transliterate names written in Arabic script (e.g. "أحمد سمير" → "Ahmed Samir").',
    '- Keep the meaning and length close to the source. Do not add explanations or notes.',
    'Reply with JSON only, in this shape: {"items":[{"id":"0","text":"..."}]}',
    '',
    'Items:',
    JSON.stringify({ items }),
  ].join('\n');
}

export function parseDraftReply(reply: unknown, requested: DraftRequestItem[]): Map<string, string> {
  const result = new Map<string, string>();
  const sources = new Map(requested.map((item) => [item.id, item.text]));
  const rows = reply && typeof reply === 'object' ? (reply as { items?: unknown }).items : undefined;
  if (!Array.isArray(rows)) return result;

  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    const id = String((row as { id?: unknown }).id ?? '');
    const text = (row as { text?: unknown }).text;
    const source = sources.get(id);
    if (source === undefined || typeof text !== 'string') continue;
    const value = text.trim();
    if (!value || value.length > Math.min(TRANSLATION_VALUE_MAX, source.length * 4 + 200)) continue;
    result.set(id, value);
  }
  return result;
}

export const estimateTokens = (prompt: string, reply: unknown): number =>
  Math.ceil((prompt.length + JSON.stringify(reply ?? '').length) / 3);
