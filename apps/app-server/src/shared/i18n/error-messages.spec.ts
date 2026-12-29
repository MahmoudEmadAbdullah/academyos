import { readFileSync, readdirSync, statSync } from 'fs';
import { join, relative } from 'path';
import { ERROR_MESSAGES_EN, ERROR_PATTERNS_EN } from './error-messages.en';
import { translateErrorMessage } from './translate-error';

const SRC = join(__dirname, '..', '..');
const ARABIC = /[؀-ۿ]/;

function thrownMessages(): Map<string, string> {
  const found = new Map<string, string>();
  const direct = /new\s+\w*Exception\(\s*(?:\{[^}]*?message:\s*)?(['`])((?:(?!\1).)*?)\1/gs;
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (name.endsWith('.ts') && !name.endsWith('.spec.ts')) {
        const source = readFileSync(full, 'utf8');
        for (const match of source.matchAll(direct)) {
          if (ARABIC.test(match[2])) found.set(match[2], relative(SRC, full));
        }
      }
    }
  };
  walk(SRC);
  return found;
}

describe('ERROR_MESSAGES_EN', () => {
  it('كل رسالة عربية في throw ليها ترجمة إنجليزي', () => {
    const templates = new Set(ERROR_PATTERNS_EN.map(([ar]) => ar));
    const missing = [...thrownMessages()]
      .filter(([message]) => !ERROR_MESSAGES_EN[message] && !templates.has(message))
      .map(([message, file]) => `${file}: ${message}`);
    expect(missing).toEqual([]);
  });

  it('علامات القوالب نفسها في اللغتين', () => {
    const tokens = (text: string) => (text.match(/\$\{[^}]*\}/g) ?? []).sort();
    const broken = ERROR_PATTERNS_EN.filter(([ar, en]) => tokens(ar).join() !== tokens(en).join());
    expect(broken).toEqual([]);
  });
});

describe('translateErrorMessage', () => {
  it('العربي ومن غير لغة = زي ما هي', () => {
    expect(translateErrorMessage('الكورس غير موجود', 'ar')).toBe('الكورس غير موجود');
    expect(translateErrorMessage('الكورس غير موجود', null)).toBe('الكورس غير موجود');
  });

  it('النصّ بالظبط', () => {
    expect(translateErrorMessage('الكورس غير موجود', 'en')).toBe('The course does not exist');
  });

  it('قالب: القيمة بتتنقل، واسم الاستحقاق بيتترجم', () => {
    expect(translateErrorMessage('أقصى نسبة خصم 90٪', 'en')).toBe('The maximum discount is 90%');
    expect(translateErrorMessage('بلغت الحدّ الأقصى من «الكورسات» في باقتك (10 من 10).', 'en')).toBe(
      'You reached the maximum of "Courses" in your plan (10 of 10).',
    );
  });

  it('رسالة مش معروفة بترجع زي ما هي', () => {
    expect(translateErrorMessage('رسالة جديدة', 'en')).toBe('رسالة جديدة');
  });
});
