import { readFileSync } from 'node:fs';
import { readdir } from 'node:fs/promises';
import { join, relative } from 'node:path';

const ENDPOINT =
  process.env.GRAPHQL_ENDPOINT ?? 'http://localhost:4000/graphql';
const ROOT = 'src';

const TEMPLATE = /=\s*`\n([\s\S]*?)\n`/g;

const FRAGMENT = /(?:export\s+)?const ([A-Z_0-9]+)\s*=\s*`([\s\S]*?)`/g;

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(path)));
    else if (/\.(ts|tsx)$/.test(entry.name)) files.push(path);
  }

  return files;
}

const files = await walk(ROOT);

const fragments = new Map();
for (const file of files) {
  const source = readFileSync(file, 'utf8');
  for (const [, name, body] of source.matchAll(FRAGMENT)) fragments.set(name, body);
}

const resolve = (doc) => {
  let out = doc;
  for (let pass = 0; pass < 5 && out.includes('${'); pass++) {
    for (const [name, body] of fragments) out = out.split('${' + name + '}').join(body);
  }
  return out;
};

const isDocument = (text) => /^\s*(query|mutation|subscription)\s/.test(text);

let checked = 0;
const broken = [];

for (const file of files) {
  const source = readFileSync(file, 'utf8');
  for (const match of source.matchAll(TEMPLATE)) {
  const doc = resolve(match[1]);
  if (!isDocument(doc)) continue;

  const unresolved = doc.match(/\u0024\{([A-Z_0-9]+)\}/);
  if (unresolved) {
    checked++;
    broken.push({
      file: relative('.', file),
      message: `الجزء ${unresolved[1]} مش متعرّف — السكربت مش شايف تعريفه`,
    });
    continue;
  }

  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query: doc }),
  }).catch((error) => {
    console.error(`\n❌ تعذّر الاتصال بـ ${ENDPOINT}\n   ${error.message}`);
    process.exit(1);
  });

  const body = await response.json();

  const failure = (body.errors ?? []).find((error) =>
    ['GRAPHQL_VALIDATION_FAILED', 'GRAPHQL_PARSE_FAILED'].includes(
      error.extensions?.code,
    ),
  );

  checked++;
  if (failure) broken.push({ file: relative('.', file), message: failure.message });
  }
}

function declaredVariables(doc) {
  const header = doc.match(/^\s*(?:query|mutation|subscription)\s+\w*\s*\(([\s\S]*?)\)\s*\{/);
  if (!header) return [];

  return [...header[1].matchAll(/\$(\w+)\s*:\s*([^,)]+)/g)].map(([, name, type]) => ({
    name,
    required: type.trim().endsWith('!'),
  }));
}

function balanced(text, start) {
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}' && --depth === 0) return text.slice(start + 1, i);
  }
  return null;
}

function topLevelKeys(body) {
  const keys = [];
  let depth = 0;
  let index = 0;

  while (index < body.length) {
    const char = body[index];

    if (char === '/' && body[index + 1] === '/') {
      index = body.indexOf('\n', index);
      if (index === -1) break;
      continue;
    }
    if (char === '/' && body[index + 1] === '*') {
      index = body.indexOf('*/', index) + 2;
      continue;
    }
    if (char === '"' || char === "'" || char === '`') {
      index++;
      while (index < body.length && body[index] !== char) index += body[index] === '\\' ? 2 : 1;
      index++;
      continue;
    }
    if ('{[('.includes(char)) { depth++; index++; continue; }
    if ('}])'.includes(char)) { depth--; index++; continue; }

    if (depth === 0 && /[A-Za-z_$]/.test(char)) {
      const word = body.slice(index).match(/^[\w$]+/)[0];
      const after = body.slice(index + word.length).match(/^\s*(.|$)/)[1];
      if (after === ':' || after === ',' || after === '' ) keys.push(word);
      index += word.length;
      if (after === ':') {
        index = body.indexOf(':', index) + 1;
        let valueDepth = 0;
        while (index < body.length) {
          const value = body[index];
          if ('{[('.includes(value)) valueDepth++;
          else if ('}])'.includes(value)) valueDepth--;
          else if (value === ',' && valueDepth === 0) break;
          index++;
        }
      }
      continue;
    }

    index++;
  }

  return keys;
}

const documentFailures = broken.length;

const CALL = /query:\s*([A-Z_0-9]+)\s*,/g;

for (const file of files) {
  const source = readFileSync(file, 'utf8');

  for (const match of source.matchAll(CALL)) {
    const docSource = fragments.get(match[1]);
    if (!docSource) continue;

    const declared = declaredVariables(resolve(docSource));
    if (!declared.length) continue;

    const rest = source.slice(match.index + match[0].length);
    const nextCall = rest.search(/\bquery:\s*[A-Z_0-9]+\s*,/);
    const after = rest.slice(0, nextCall === -1 ? 600 : Math.min(nextCall, 600));

    const at = after.search(/\bvariables:\s*\{/);

    const required = declared.filter((variable) => variable.required).map((v) => v.name);

    if (at === -1) {
      if (/\bvariables:/.test(after) || !required.length) continue;
      broken.push({
        file: relative('.', file),
        message: `${match[1]} بتستنى ${required.map((n) => '$' + n).join('، ')} والنداء مش باعت variables`,
      });
      continue;
    }

    const body = balanced(after, after.indexOf('{', at));
    if (body === null) continue;

    const passed = topLevelKeys(body);
    const missing = required.filter((name) => !passed.includes(name));
    const unknown = passed.filter((name) => !declared.some((v) => v.name === name));

    if (missing.length || unknown.length) {
      const parts = [];
      if (missing.length) parts.push(`ناقص ${missing.map((n) => '$' + n).join('، ')}`);
      if (unknown.length) parts.push(`زيادة ${unknown.join('، ')}`);
      broken.push({ file: relative('.', file), message: `${match[1]}: ${parts.join(' · ')}` });
    }
  }
}

for (const item of broken) console.log(`❌ ${item.file}\n   ${item.message}`);

console.log(`\nوثائق سليمة ${checked - documentFailures} · مكسورة ${broken.length}`);
process.exit(broken.length ? 1 : 0);
