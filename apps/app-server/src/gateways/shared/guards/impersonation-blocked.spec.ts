import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';
import { IMPERSONATION_BLOCKED_OPERATIONS } from 'src/shared/constants';

const API_GATEWAY = join(__dirname, '../../domains/api-gateway');

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : name.endsWith('.ts') && !name.endsWith('.spec.ts') ? [path] : [];
  });

describe('impersonation blocked operations', () => {
  const source = files(API_GATEWAY).map((file) => readFileSync(file, 'utf8')).join('\n');

  it.each([...IMPERSONATION_BLOCKED_OPERATIONS])('«%s» عملية موجودة في بوابة المنصّات', (name) => {
    expect(source).toMatch(new RegExp(`name:\\s*'${name}'`));
  });

  it('فتح جلسة الدعم نفسه مش ممنوع، والخروج منها مسموح', () => {
    expect(IMPERSONATION_BLOCKED_OPERATIONS.has('logout')).toBe(false);
    expect(IMPERSONATION_BLOCKED_OPERATIONS.has('refresh')).toBe(false);
  });
});
