// Usage: node build.mjs   ->  site/ (exact mirror of the live site) + A2P edits  =>  dist/   (upload dist/ to your host)
import fs from 'node:fs';
import path from 'node:path';

const F = JSON.parse(fs.readFileSync('facts.json', 'utf8'));
const fill = (s) => s.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in F ? F[k] : m));
const read = (f) => fs.readFileSync(f, 'utf8');
const ADDR = `${F.STREET}, ${F.CITY}, ${F.STATE} ${F.ZIP}`;

fs.rmSync('dist', { recursive: true, force: true });
fs.cpSync('site', 'dist', { recursive: true });
// the live site redirects /favicon.ico to its 32px site icon; keep that behaviour on a static host
fs.copyFileSync('site/wp-content/uploads/2026/09/cropped-WhatsApp-Image-2026-09-24-at-1.47.06-AM-32x32.jpg', 'dist/favicon.ico');

const PAGES = { '/': 'index.html', '/about-us/': 'about-us/index.html', '/terms-and-conditions/': 'terms-and-conditions/index.html', '/privacy-policy/': 'privacy-policy/index.html' };
const out = {};

// remove every Elementor button widget (the "Book a tour / Make an appointment" call-to-action buttons); returns [html, count]
const BUTTON = /<div class="elementor-element elementor-element-\w+[^"]*elementor-widget-button"/;
const byId = (id) => new RegExp(`<div class="elementor-element elementor-element-${id}[ "]`);
const dropAll = (h, re) => {
  let n = 0, m;
  while ((m = re.exec(h))) {
    const tok = /<div\b|<\/div>/g; tok.lastIndex = m.index;
    let depth = 0, t;
    while ((t = tok.exec(h))) {
      depth += t[0] === '</div>' ? -1 : 1;
      if (!depth) { h = h.slice(0, m.index) + h.slice(tok.lastIndex); n++; break; }
    }
    if (depth) throw new Error('unbalanced <div> while removing an element');
  }
  return [h, n];
};
// Elementor ids: newsletter = heading, intro text, email form container, divider line (same on every page's footer);
// home only: a63f3bc = the "BOOK A TOUR TODAY..." heading (the phone block beside it stays)
const NEWSLETTER = ['f8b470f', '0d81697', '357d2e9', 'c760b7c'];
const drop = (page, h, re, expected, what) => {
  const [out, n] = dropAll(h, re);
  if (n !== expected) throw new Error(`${page}: removed ${n} ${what}, expected ${expected}`);
  return out;
};
const BUTTONS_EXPECTED = { '/': 4, '/about-us/': 2 };

// replace that must hit at least once, so a changed mirror can't silently skip an A2P edit
const sub = (page, html, re, to) => {
  if (!(typeof re === 'string' ? html.includes(re) : re.test(html))) throw new Error(`${page}: patch did not match ${re}`);
  return html.replace(re, to);
};
const related = (m) => { const w = /y$/i.test(m) ? 'Related Party' : 'Related Parties'; return m === m.toUpperCase() ? w.toUpperCase() : w; };

for (const [p, file] of Object.entries(PAGES)) {
  let h = read(path.join('dist', file));

  // --- no Contact page: drop its menu items, send the header map icon to the Locations section ---
  h = sub(p, h, /<li[^>]*>\s*<a [^>]*href="\/contact\/"[^>]*>Contact<\/a>\s*<\/li>/g, '');
  h = (p === '/' ? sub(p, h, 'href="/contact/"', 'href="/#location"') : h).replace(/href="\/contact\/"/g, 'href="/#location"');
  h = h.replaceAll('href="https://perfectsalonsuites.com"', 'href="/"');
  // --- WordPress endpoints that do not exist on a static host ---
  h = h.replace(/<link [^>]*rel=['"](?:alternate|https:\/\/api\.w\.org\/|EditURI|shortlink)['"][^>]*>\s*/g, '').replace(/<meta name="generator"[^>]*>\s*/g, '');
  // --- no call-to-action buttons ---
  h = drop(p, h, BUTTON, BUTTONS_EXPECTED[p] || 0, 'buttons');
  // --- no newsletter section, no "book a tour today" heading ---
  for (const id of NEWSLETTER) h = drop(p, h, byId(id), 1, `newsletter block ${id}`);
  if (p === '/') h = drop(p, h, byId('a63f3bc'), 1, 'call-to-action heading');
  // --- footer: legal name, address, email, phone on every page ---
  h = sub(p, h, /(©|&copy;) 2024 THE PERFECT SALON SUITES\. ALL RIGHTS RESERVED\s*<\/h2>/,
    `© 2024 THE PERFECT SALON SUITES. ALL RIGHTS RESERVED<span style="display:block;margin-top:8px;font-size:14px;font-weight:400;line-height:1.5;text-transform:none">${F.LEGAL_NAME} &middot; ${ADDR} &middot; <a href="mailto:${F.EMAIL}" style="color:inherit">${F.EMAIL}</a> &middot; <a href="tel:${F.PHONE_TEL}" style="color:inherit">${F.PHONE}</a></span></h2>`);

  if (p === '/') {
    h = sub(p, h, 'Call or text 305-477-6252 or fill out our contact us form.', 'Call or text 305-477-6252.');
    h = sub(p, h, '</body>', read('src/_widget.html') + '\n</body>'); // widget lives on the submitted page only (home)
  }
  if (p === '/terms-and-conditions/') {
    h = sub(p, h, '<div class="page-content">', '<div class="page-content">\n' + fill(read('src/terms-sms.body.html')));
    h = sub(p, h, /affiliated part(?:y|ies)/gi, related);
    h = sub(p, h, /\baffiliates\b/g, 'related parties');
    h = sub(p, h, '3399 nw 72 Ave suite 201 Miami FL 33122', ADDR);
    h = sub(p, h, 'perfectsalonsuites@gmail.com', `${F.EMAIL}</p>\n\n<p class="wp-block-paragraph">${F.PHONE}`);
  }
  if (p === '/privacy-policy/')
    h = sub(p, h, /<div class="page-content">[\s\S]*?(?=\s*<\/div>\s*<\/main>)/, '<div class="page-content">\n' + fill(read('src/privacy-policy.body.html')));

  fs.writeFileSync(path.join('dist', file), h);
  out[p] = h;
}

// ---- compliance + integrity self-check (A2P guideline) ----
const CLAUSE = 'No mobile information will be shared with third parties/affiliates for marketing/promotional purposes. Information sharing to subcontractors in support services, such as customer service, is permitted. All other use case categories exclude text messaging originator opt-in data and consent; this information will not be shared with any third parties.';
const TERMS_VERBATIM = [
  'Carriers are not liable for delayed or undelivered messages.',
  'You must be 18 years or older to participate in our SMS program.',
  'If you have any questions regarding privacy, please read our privacy policy: ' + F.SITE + '/privacy-policy/',
  'You can cancel the SMS service at any time. Just text "STOP" to the phone number that sent you the message.',
  'If you want to join again, just sign up as you did the first time and we will start sending SMS messages to you again.',
  'message and data rates may apply',
];
const errs = [];
const must = (ok, msg) => ok || errs.push(msg);
const body = (h) => (h.match(/<main id="content"[\s\S]*?<\/main>/) || [''])[0];

for (const [p, h] of Object.entries(out)) {
  must(!/\{\{/.test(h), `${p}: unfilled {{token}}`);
  must(!/href="\/contact\/?"|perfectsalonsuites\.com\/contact/.test(h), `${p}: still links to /contact/`);
  must(!/perfectsalonsuites@gmail|3399 nw 72/i.test(h), `${p}: old gmail/address still present`);
  must(!/affiliat/i.test(h.replace(CLAUSE, '')), `${p}: "affiliate" wording`);
  must(!/calendly|elementor-widget-button|BOOK A TOUR|MAKE AN APPOINTMENT|SUBSCRIBE TO OUR NEWSLETTER|<form\b/i.test(h), `${p}: call-to-action, newsletter or form remains`);
  for (const need of ['href="/privacy-policy/"', 'href="/terms-and-conditions/"', F.LEGAL_NAME, ADDR, F.EMAIL, F.PHONE])
    must(h.includes(need), `${p}: missing "${need}"`);
  // every root-relative src/href/srcset target must exist in dist/
  for (const m of h.matchAll(/(?:src|href)=["'](\/[^"'#?]*)(?:\?[^"'#]*)?["']/g)) {
    const f = path.join('dist', m[1].endsWith('/') ? m[1] + 'index.html' : m[1]);
    must(fs.existsSync(f), `${p}: broken link/asset ${m[1]}`);
  }
}
const priv = body(out['/privacy-policy/']);
must(priv.includes(CLAUSE), 'privacy: required non-sharing clause missing or altered');
must(!/localhost|Suggested text|http:\/\//i.test(priv), 'privacy: placeholder text left');
must(!/\b(sell|selling|sold|buy|buying|leads?|marketing partners?)\b/i.test(priv.replace(CLAUSE, '')), 'privacy: banned lead/selling wording');
const terms = body(out['/terms-and-conditions/']);
for (const t of TERMS_VERBATIM) must(terms.includes(t), `terms: missing verbatim "${t.slice(0, 50)}..."`);
must(terms.includes('id="sms"'), 'terms: no #sms anchor');
must(!/\bleads?\b/i.test(terms), 'terms: "lead" wording');
for (const [p, h] of Object.entries(out)) must(!/<(input|textarea)\b/i.test(h), `${p}: has an input field (the chat widget must be the only SMS opt-in)`);

if (errs.length) { console.error('CHECK FAILED:\n- ' + errs.join('\n- ')); process.exit(1); }
console.log(`OK: ${Object.keys(PAGES).length} pages built to dist/, compliance + link checks passed.`);
if (read('src/_widget.html').includes('GHL-WIDGET-PLACEHOLDER')) console.warn('NOTE: src/_widget.html is still the placeholder; paste the GHL chat widget code when you get it (home page only).');
