// One-time snapshot of the live WordPress/Elementor site into site/ (exact copy of HTML, CSS, JS, fonts, images).
// Usage: node mirror.mjs        (re-run only if the live site changes)
import fs from 'node:fs';
import path from 'node:path';

const ORIGIN = 'https://perfectsalonsuites.com';
const PAGES = ['/', '/about-us/', '/terms-and-conditions/', '/privacy-policy/']; // no /contact/ on purpose
const OUT = 'site';
const HEAD = { 'user-agent': 'Mozilla/5.0' };
const TEXT = /\.(html|css|js|json|svg)$/i;
const done = new Set();
const todo = [];

const rewrite = (s) => s.replace(/https?:(\\?\/)\1perfectsalonsuites\.com(?=\\?\/)/g, ''); // absolute -> root-relative (also JSON-escaped form)

async function fetchBuf(url) {
  const r = await fetch(url, { headers: HEAD });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return Buffer.from(await r.arrayBuffer());
}

function save(rel, buf) {
  const dest = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, TEXT.test(rel) ? rewrite(buf.toString('utf8')) : buf);
}

// same-origin asset URLs found in any text (handles JSON-escaped slashes and &#038;)
function assetsIn(text, baseUrl) {
  const t = text.replace(/\\\//g, '/').replace(/&#0?38;|&amp;/g, '&');
  const found = new Set();
  for (const m of t.matchAll(/https?:\/\/perfectsalonsuites\.com(\/wp-(?:content|includes)\/[^"'\s)<>\\,;]+)/g)) found.add(m[1]);
  if (baseUrl && baseUrl.endsWith('.css')) // relative url() inside CSS
    for (const m of t.matchAll(/url\(\s*['"]?(?!data:|https?:|\/\/|#)([^'")\s]+)['"]?\s*\)/g))
      found.add(new URL(m[1], baseUrl).pathname);
  return [...found].map((u) => u.split('?')[0].split('#')[0]);
}

function enqueue(list) {
  for (const p of list) if (!done.has(p)) { done.add(p); todo.push(p); }
}

for (const p of PAGES) {
  const html = (await fetchBuf(ORIGIN + p)).toString('utf8');
  save(p.endsWith('/') ? p + 'index.html' : p, Buffer.from(html));
  enqueue(assetsIn(html));
  console.log('page', p);
}

while (todo.length) {
  const p = todo.shift();
  let buf;
  try { buf = await fetchBuf(ORIGIN + p); } catch (e) { console.warn('skip', e.message); continue; }
  save(p, buf);
  if (/\.css$/i.test(p)) enqueue(assetsIn(buf.toString('utf8'), ORIGIN + p));
}
console.log(`mirrored ${PAGES.length} pages + ${done.size} assets into ${OUT}/`);
