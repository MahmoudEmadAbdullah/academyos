import { readFileSync, readdirSync, statSync } from 'fs';
import { join, relative } from 'path';

const ROOT = __dirname;

const PUBLIC = new Set([
  'users/auth/mutations/login.mutation.ts',
  'users/auth/mutations/refresh.mutation.ts',
  'users/auth/mutations/logout.mutation.ts',
  'users/auth/mutations/logout-all.mutation.ts',
  'health/queries/health.query.ts',
]);

const ANY_ADMIN = new Set(['users/auth/queries/me.query.ts']);

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return name.endsWith('.ts') && !name.endsWith('.spec.ts') ? [path] : [];
  });

const operations = files(ROOT)
  .map((path) => ({ path: relative(ROOT, path).replace(/\\/g, '/'), source: readFileSync(path, 'utf8') }))
  .filter(({ source }) => /@(Query|Mutation)\(/.test(source));

describe('admin gateway guards', () => {
  it('فيه عمليات تتفحص أصلًا', () => expect(operations.length).toBeGreaterThan(20));

  it.each(operations.filter(({ path }) => !PUBLIC.has(path)).map(({ path, source }) => [path, source]))(
    '%s محروس بـAdminScopeGuard',
    (_path, source) => {
      const handlers = (source.match(/@(Query|Mutation)\(/g) ?? []).length;
      const guarded = (source.match(/@UseGuards\(GqlAuthGuard, AdminScopeGuard\)/g) ?? []).length;
      expect(guarded).toBeGreaterThanOrEqual(handlers);
    },
  );

  it.each(
    operations.filter(({ path }) => !PUBLIC.has(path) && !ANY_ADMIN.has(path)).map(({ path, source }) => [path, source]),
  )('%s بيسمّي صلاحيته', (_path, source) => {
    const handlers = (source.match(/@(Query|Mutation)\(/g) ?? []).length;
    const scoped = (source.match(/@RequireScope\(/g) ?? []).length;
    expect(scoped).toBeGreaterThanOrEqual(handlers);
  });

  it('القايمة العامّة مافيهاش ملف اتمسح', () => {
    const known = new Set(operations.map(({ path }) => path));
    expect([...PUBLIC, ...ANY_ADMIN].filter((path) => !known.has(path))).toEqual([]);
  });
});
