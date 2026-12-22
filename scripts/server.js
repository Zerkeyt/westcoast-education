
import http from 'node:http';
import { stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.wav': 'audio/wav',
};
const server = http.createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const file = resolve(root, `.${pathname === '/' ? '/index.html' : pathname}`);
    if (!file.startsWith(resolve(root) + sep)) {
      response.writeHead(403);
      response.end();
      return;
    }
    const info = await stat(file);
    if (!info.isFile()) {
      response.writeHead(404);
      response.end();
      return;
    }
    const headers = {
      'Content-Type': types[extname(file)] || 'application/octet-stream',
      'Accept-Ranges': 'bytes',
    };
    let start = 0;
    let end = info.size - 1;
    if (request.headers.range) {
      const match = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range);
      start = match ? Number(match[1]) : NaN;
      end = match?.[2] ? Math.min(Number(match[2]), end) : end;
      if (!Number.isSafeInteger(start) || start < 0 || start > end) {
        response.writeHead(416, { 'Content-Range': `bytes */${info.size}` });
        response.end();
        return;
      }
      headers['Content-Range'] = `bytes ${start}-${end}/${info.size}`;
    }
    headers['Content-Length'] = Math.max(0, end - start + 1);
    response.writeHead(request.headers.range ? 206 : 200, headers);
    if (request.method === 'HEAD' || !info.size) {
      response.end();
      return;
    }
    const stream = createReadStream(file, { start, end });
    stream.on('error', () => response.destroy());
    stream.pipe(response);
  } catch {
    response.writeHead(404);
    response.end('Sidan saknas.');
  }
});
server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(
      'Port 5173 används redan. Öppna http://localhost:5173 eller stoppa den befintliga servern med Ctrl+C innan du startar en ny.',
    );
  } else {
    console.error(`Servern kunde inte starta: ${error.message}`);
  }
  process.exitCode = 1;
});

server.listen(5173, '127.0.0.1', () => console.log('Westcoast Education: http://localhost:5173'));
