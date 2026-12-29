import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
const AR = /[؀-ۿ]/;

const ALLOWED = new Set([
  'views/certificate/model.ts',
  'themes/academy/v3/views/CertificateView.tsx',
  'themes/adwaa/v1/views/CertificateView.tsx',
  'themes/riwaq/v1/views/CertificateView.tsx',
  'themes/sadeem/v1/views/CertificateView.tsx',
  'themes/athar/v1/views/CertificateView.tsx',
  'themes/naqsh/v1/views/CertificateView.tsx',
  'themes/hessa/v1/views/CertificateView.tsx',
  'themes/matn/v1/views/CertificateView.tsx',
  'components/Tracker.tsx',
  'lib/api.ts',
  'lib/env.ts',
  'lib/page-data.ts',
  'app/api/revalidate/route.ts',
  'app/api/certificate/route.ts',
  'app/api/checkpoint/route.ts',
  'app/api/progress/route.ts',
  'app/api/lesson-file/route.ts',
  'app/account/auth-panel.tsx',
  'app/account/orders/actions.ts',
  'components/FormattedText.tsx',
]);

const strip = (src) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:'"`])\/\/.*$/gm, (m, p) => p + ' '.repeat(m.length - p.length))
    .replace(/console\.(warn|error|log)\([^\n]*\);?/g, ' ');

const problems = [];
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(ROOT, full).split(path.sep).join('/');
    if (entry.isDirectory()) {
      if (rel !== 'lib/i18n/messages') walk(full);
      continue;
    }
    if (!/\.(ts|tsx)$/.test(entry.name) || ALLOWED.has(rel)) continue;
    strip(fs.readFileSync(full, 'utf8'))
      .split('\n')
      .forEach((line, index) => {
        if (AR.test(line)) problems.push(`${rel}:${index + 1}  ${line.trim().slice(0, 100)}`);
      });
  }
};
walk(ROOT);

if (problems.length) {
  console.error('✗ نصّ عربي برّه قواميس اللغة — مكانه src/lib/i18n/messages باللغتين:\n');
  for (const line of problems) console.error('  ' + line);
  process.exit(1);
}
console.log('✓ i18n: مفيش نصّ عربي برّه القواميس');
