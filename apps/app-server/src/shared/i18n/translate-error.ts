import { ENTITLEMENTS } from '../constants/billing-constants';
import { ERROR_MESSAGES_EN, ERROR_PATTERNS_EN } from './error-messages.en';

interface CompiledPattern {
  regex: RegExp;
  parts: (string | number)[];
}

const TOKEN = /\$\{[^}]*\}/g;
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function compile([ar, en]: readonly [string, string]): CompiledPattern {
  const tokens: string[] = ar.match(TOKEN) ?? [];
  const regex = new RegExp(`^${ar.split(TOKEN).map(escape).join('(.+?)')}$`, 's');
  const parts: (string | number)[] = [];
  let last = 0;
  for (const match of en.matchAll(TOKEN)) {
    parts.push(en.slice(last, match.index));
    parts.push(tokens.indexOf(match[0]));
    last = (match.index ?? 0) + match[0].length;
  }
  parts.push(en.slice(last));
  return { regex, parts };
}

let compiled: CompiledPattern[] | null = null;
let fragments: Map<string, string> | null = null;

function fragment(value: string): string {
  fragments ??= new Map(
    Object.values(ENTITLEMENTS).map((entry) => [entry.label.ar, entry.label.en] as [string, string]),
  );
  return ERROR_MESSAGES_EN[value] ?? fragments.get(value) ?? value;
}

export function translateErrorMessage(message: string, locale: string | null | undefined): string {
  if (locale !== 'en' || !message) return message;
  const exact = ERROR_MESSAGES_EN[message];
  if (exact) return exact;

  compiled ??= ERROR_PATTERNS_EN.map(compile);
  for (const pattern of compiled) {
    const match = message.match(pattern.regex);
    if (!match) continue;
    return pattern.parts.map((part) => (typeof part === 'number' ? fragment(match[part + 1] ?? '') : part)).join('');
  }
  return message;
}
