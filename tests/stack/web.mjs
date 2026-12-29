// Derlenmiş web uygulamasını canlıdaki nginx ayarlarının davranışıyla (SPA yönlendirmesi + /api vekili) sunar.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const dist = process.env.WEB_DIST ?? path.resolve(import.meta.dirname, '../../apps/web/dist');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.ico': 'image/x-icon' };
http.createServer((request, response) => {
  if (request.url.startsWith('/api/')) {
    const upstream = http.request({ host: '127.0.0.1', port: process.env.API_PORT ?? 5088, path: request.url, method: request.method, headers: request.headers }, (answer) => { response.writeHead(answer.statusCode, answer.headers); answer.pipe(response); });
    upstream.on('error', () => { if (!response.headersSent) response.writeHead(502); response.end(); });
    return request.pipe(upstream);
  }
  let file = path.join(dist, decodeURIComponent(new URL(request.url, 'http://x').pathname));
  if (!file.startsWith(dist) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dist, 'index.html');
  response.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(response);
}).listen(process.env.WEB_PORT ?? 4173);
