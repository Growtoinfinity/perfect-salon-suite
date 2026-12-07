// Local preview: node serve.mjs [dir=dist] [--record]
// Logs every 404. With --record, missing /wp-* files are fetched from the live site and saved into the dir (use on site/).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2]?.startsWith('--') ? 'dist' : process.argv[2] || 'dist';
const record = process.argv.includes('--record');
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', gif: 'image/gif', ico: 'image/x-icon' };

http.createServer(async (req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f = path.join(dir, u);
  if (u.endsWith('/')) f = path.join(f, 'index.html');
  if (!fs.existsSync(f) && record && /^\/wp-(content|includes)\//.test(u)) {
    const r = await fetch('https://perfectsalonsuites.com' + req.url, { headers: { 'user-agent': 'Mozilla/5.0' } });
    if (r.ok) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); console.log('RECORDED', u); }
  }
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { console.log('404', req.method, req.url); res.writeHead(404).end('not found'); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f).slice(1).toLowerCase()] || 'application/octet-stream' }).end(fs.readFileSync(f));
}).listen(4173, () => console.log(`serving ${dir}/ on http://localhost:4173${record ? ' (recording)' : ''}`));
