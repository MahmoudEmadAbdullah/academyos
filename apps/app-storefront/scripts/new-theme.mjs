#!/usr/bin/env node
import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const [key, version = 'v1'] = process.argv.slice(2);

if (!key || !/^[a-z][a-z0-9-]*$/.test(key)) {
  console.error('الاستخدام: npm run theme:new -- <layout-key> [version]');
  console.error('الـ key بحروف صغيرة وشرطات: minimal · modern-academy');
  process.exit(1);
}

if (!/^v\d+$/.test(version)) {
  console.error('النسخة لازم تكون بالشكل v1 · v2 · v3');
  process.exit(1);
}

const root = join(process.cwd(), 'src', 'themes');
const target = join(root, key, version);

if (existsSync(target)) {
  console.error(`المجلد موجود بالفعل: src/themes/${key}/${version}`);
  process.exit(1);
}

const existing = existsSync(join(root, key))
  ? (await readdir(join(root, key))).filter((v) => /^v\d+$/.test(v)).sort().pop()
  : null;

const source = existing ? join(root, key, existing) : join(root, 'adwaa', 'v1');

await mkdir(join(root, key), { recursive: true });
await cp(source, target, { recursive: true });

const indexPath = join(target, 'index.ts');
const index = await readFile(indexPath, 'utf8');
await writeFile(
  indexPath,
  index
    .replace(/id: '[^']+'/, `id: '${key}@${version}'`)
    .replace(/^ \* [a-z0-9-]+@v\d+$/m, ` * ${key}@${version}`),
);

console.log(`✅ اتعمل: src/themes/${key}/${version}`);
console.log(`   المصدر: ${existing ? `${key}/${existing}` : 'adwaa/v1 (هيكل البداية — غيّر الهويّة كلها، شوف THEMES.md)'}`);
console.log('');
console.log('ضيف السطر ده في src/themes/registry.ts:');
console.log(`   '${key}@${version}': () => import('./${key}/${version}'),`);
