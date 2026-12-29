import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const PORT = Number(process.env.HARNESS_PORT ?? 3010);
const page = join(dirname(fileURLToPath(import.meta.url)), 'index.html');

createServer(async (request, response) => {
  if (request.url !== '/' && request.url !== '/index.html') {
    response.writeHead(404).end('not found');
    return;
  }
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  response.end(await readFile(page));
}).listen(PORT, () => {
  console.log(`🧪 اختبار جسر المعاينة → http://localhost:${PORT}`);
  console.log(`   لازم يكون ضمن DASHBOARD_ORIGIN في .env.local`);
});
