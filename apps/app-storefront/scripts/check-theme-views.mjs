#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const viewsIndex = readFileSync(join(root, 'src/views/index.ts'), 'utf8');
const block = viewsIndex.match(/export interface ThemeViews \{([\s\S]*?)\n\}/)?.[1] ?? '';
const required = [...block.matchAll(/^\s*([a-zA-Z]+)\??:/gm)].map((m) => m[1]);

if (!required.length) {
  console.error('❌ مالقيتش مفاتيح `ThemeViews` في src/views/index.ts');
  process.exit(1);
}

const themesDir = join(root, 'src/themes');
const problems = [];

for (const key of readdirSync(themesDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)) {
  for (const version of readdirSync(join(themesDir, key)).filter((v) => /^v\d+$/.test(v))) {
    const id = `${key}@${version}`;
    const dir = join(themesDir, key, version);
    const index = readFileSync(join(dir, 'index.ts'), 'utf8');
    const views = index.match(/views:\s*\{([\s\S]*?)\}/)?.[1] ?? '';
    const present = new Set([...views.matchAll(/([a-zA-Z]+)\s*:/g)].map((m) => m[1]));
    const missing = required.filter((name) => !present.has(name));
    if (missing.length) problems.push(`${id}: ناقصه رسمة ${missing.join(' · ')}`);
    if (!existsSync(join(dir, 'pages.css'))) problems.push(`${id}: مالوش pages.css`);
  }
}

if (problems.length) {
  console.error('❌ قالب بيستعير صفحات مشتركة — كل قالب يرسم صفحاته (THEMES.md):\n');
  for (const line of problems) console.error(`   · ${line}`);
  process.exit(1);
}

console.log(`✓ كل القوالب بترسم صفحاتها — ${required.length} صفحة`);
