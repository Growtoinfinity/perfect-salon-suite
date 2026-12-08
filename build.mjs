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
// phone/tablet header fixes (see the comments inside the file); linked from every page after Elementor's own CSS
fs.copyFileSync('src/overrides.css', 'dist/overrides.css');

const PAGES = { '/': 'index.html', '/about-us/': 'about-us/index.html', '/terms-and-conditions/': 'terms-and-conditions/index.html', '/privacy-policy/': 'privacy-policy/index.html' };
const out = {};

// ---- helpers: remove / edit Elementor elements (balanced <div> matching) ----
const byId = (id) => new RegExp(`<div class="elementor-element elementor-element-${id}[ "]`);
const endOf = (h, i) => {
  const tok = /<div\b|<\/div>/g; tok.lastIndex = i;
  let depth = 0, t;
  while ((t = tok.exec(h))) { depth += t[0] === '</div>' ? -1 : 1; if (!depth) return tok.lastIndex; }
  throw new Error('unbalanced <div>');
};
// remove every element whose opening tag matches re (and whose markup passes test); returns [html, count]
const dropAll = (h, re, test = () => true) => {
  const g = new RegExp(re.source, 'g');
  let n = 0, from = 0, m;
  while ((g.lastIndex = from, m = g.exec(h))) {
    const end = endOf(h, m.index);
    if (test(h.slice(m.index, end))) { h = h.slice(0, m.index) + h.slice(end); n++; from = m.index; } else from = m.index + 1;
  }
  return [h, n];
};
const drop = (page, h, re, expected, what, test) => {
  const [o, n] = dropAll(h, re, test);
  if (n !== expected) throw new Error(`${page}: removed ${n} ${what}, expected ${expected}`);
  return o;
};
// replace that must hit at least once, so a changed mirror can't silently skip an edit
const sub = (page, html, re, to) => {
  if (!(typeof re === 'string' ? html.includes(re) : new RegExp(re.source, re.flags.replace('g', '')).test(html))) throw new Error(`${page}: patch did not match ${re}`);
  return typeof re === 'string' ? html.replaceAll(re, to) : html.replace(re, to);
};
const related = (m) => { const w = /y$/i.test(m) ? 'Related Party' : 'Related Parties'; return m === m.toUpperCase() ? w.toUpperCase() : w; };

const BUTTON = /<div class="elementor-element elementor-element-\w+[^"]*elementor-widget-button"/;
const ICON_WIDGET = /<div class="elementor-element elementor-element-\w+[^"]*elementor-widget-icon"/;
const BUTTONS_EXPECTED = { '/': 4, '/about-us/': 2 };
// Elementor ids (same on every page's footer): newsletter = heading, intro text, email form container, divider line
const NEWSLETTER = ['f8b470f', '0d81697', '357d2e9', 'c760b7c'];
const FOOTER_CALL_US = '427e22d'; // footer "CALL US <phone>" icon box
const HOME_CTA_ROW = '57e0f9b'; // home: "BOOK A TOUR TODAY..." heading + "YOU CAN CALL US... <phone>" block
const FOOTER_ADDRESS_KEEP = '8df25a2'; // footer "ADDRESS" box #1 (live site: the Doral suite) -> rewritten to the registered address
const FOOTER_ADDRESS_DROP = '555f9a9'; // footer "ADDRESS" box #2 (live site: the Flagler suite) -> removed: the footer shows one address only
const LIVE_FOOTER_ADDRESS_1 = '1455 NW 107TH AVE, DORAL, FL 33172';
const LOGO_LABEL = `${F.BRAND} home`;

for (const [p, file] of Object.entries(PAGES)) {
  let h = read(path.join('dist', file));

  // --- no Contact page: drop its menu items (and any leftover link to it) ---
  h = sub(p, h, /<li[^>]*>\s*<a [^>]*href="\/contact\/"[^>]*>Contact<\/a>\s*<\/li>/g, '');
  h = h.replaceAll('href="/contact/"', 'href="/"');
  h = h.replaceAll('href="https://perfectsalonsuites.com"', 'href="/"');
  // --- WordPress endpoints that do not exist on a static host ---
  h = h.replace(/<link [^>]*rel=['"](?:alternate|https:\/\/api\.w\.org\/|EditURI|shortlink)['"][^>]*>\s*/g, '').replace(/<meta name="generator"[^>]*>\s*/g, '');
  // --- no call-to-action buttons, no newsletter ---
  h = drop(p, h, BUTTON, BUTTONS_EXPECTED[p] || 0, 'buttons');
  for (const id of NEWSLETTER) h = drop(p, h, byId(id), 1, `newsletter block ${id}`);
  // --- old phone blocks removed (header phone + map icons, footer "CALL US", home call-us block, "Call or text" sentence); the business phone is in the footer line instead ---
  h = drop(p, h, ICON_WIDGET, 2, 'header icons', (seg) => /e-fas-(?:phone|map-marker-alt)/.test(seg));
  h = drop(p, h, byId(FOOTER_CALL_US), 1, 'footer phone block');
  if (p === '/') {
    h = drop(p, h, byId(HOME_CTA_ROW), 1, 'home call-to-action row');
    h = sub(p, h, /<p><strong>Call or text 305-477-6252 or fill out our contact us form\.<\/strong><\/p>/, '');
  }
  h = sub(p, h, '</body>', read('src/_widget.html') + '\n</body>'); // chat widget on every page
  // --- logos: header (inner pages) and footer (all pages) link to the homepage; existing logo links get an accessible name ---
  for (const id of ['c2fa1de', 'ea937aa']) {
    const m = byId(id).exec(h);
    if (!m) continue;
    const end = endOf(h, m.index), seg = h.slice(m.index, end);
    if (/<a\b/.test(seg)) continue;
    const seg2 = seg.replace(/(<div class="elementor-widget-container">\s*)(<img [^>]*>)/, `$1<a href="/" aria-label="${LOGO_LABEL}">$2</a>`);
    if (seg2 === seg) throw new Error(`${p}: could not link logo ${id}`);
    h = h.slice(0, m.index) + seg2 + h.slice(end);
  }
  h = h.replace(/<a href="\/">(\s*<img )/g, `<a href="/" aria-label="${LOGO_LABEL}">$1`);
  // --- footer shows ONE address only: the registered one from the CP-575 (first ADDRESS box rewritten, second removed) ---
  h = drop(p, h, byId(FOOTER_ADDRESS_DROP), 1, 'second footer address box');
  {
    const m = byId(FOOTER_ADDRESS_KEEP).exec(h);
    if (!m) throw new Error(`${p}: footer address box not found`);
    const end = endOf(h, m.index), seg = h.slice(m.index, end), seg2 = seg.replace(LIVE_FOOTER_ADDRESS_1, ADDR);
    if (seg2 === seg) throw new Error(`${p}: footer address text not found`);
    h = h.slice(0, m.index) + seg2 + h.slice(end);
  }
  // --- footer: legal name (CP-575), brand relationship and email on every page (the address is in the ADDRESS box above) ---
  h = sub(p, h, /(©|&copy;) 2024 THE PERFECT SALON SUITES\. ALL RIGHTS RESERVED\s*<\/h2>/,
    `© 2024 ${F.LEGAL_NAME}. ALL RIGHTS RESERVED<span style="display:block;margin-top:8px;font-size:14px;font-weight:400;line-height:1.5;text-transform:none;overflow-wrap:anywhere">${F.BRAND} is a brand of ${F.LEGAL_NAME} &middot; <a href="mailto:${F.EMAIL}" style="color:inherit">${F.EMAIL}</a> &middot; <a href="tel:${F.PHONE_TEL}" style="color:inherit;white-space:nowrap">${F.PHONE}</a></span></h2>`);

  if (p === '/terms-and-conditions/') {
    h = sub(p, h, '<div class="page-content">', '<div class="page-content">\n' + fill(read('src/terms-sms.body.html')));
    h = sub(p, h, /affiliated part(?:y|ies)/gi, related);
    h = sub(p, h, /\baffiliates\b/g, 'related parties');
    h = sub(p, h, 'The Perfect Salon Suites, LLC', F.LEGAL_NAME);
    h = sub(p, h, '3399 nw 72 Ave suite 201 Miami FL 33122', ADDR);
    h = sub(p, h, 'perfectsalonsuites@gmail.com', F.EMAIL);
  }
  if (p === '/privacy-policy/')
    h = sub(p, h, /<div class="page-content">[\s\S]*?(?=\s*<\/div>\s*<\/main>)/, '<div class="page-content">\n' + fill(read('src/privacy-policy.body.html')));

  // Terms/Privacy: tag <main> so overrides.css can give these pages top/bottom spacing and wrap long URLs/emails on phones
  if (p === '/terms-and-conditions/' || p === '/privacy-policy/') h = sub(p, h, '<main id="content" class="site-main', '<main id="content" class="policy-page site-main');
  // phone/tablet header fixes: last stylesheet in <head> so it wins over Elementor's CSS
  h = sub(p, h, '</head>', '<link rel="stylesheet" href="/overrides.css">\n</head>');

  fs.writeFileSync(path.join('dist', file), h);
  out[p] = h;
}

// ---- compliance + integrity self-check (A2P guideline + owner rules) ----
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
  must(!/The Perfect Salon Suites, LLC/i.test(h), `${p}: old company name still present`);
  must(!/affiliat/i.test(h.replace(CLAUSE, '')), `${p}: "affiliate" wording`);
  must(!/calendly|elementor-widget-button|BOOK A TOUR|MAKE AN APPOINTMENT|SUBSCRIBE TO OUR NEWSLETTER|<form\b/i.test(h), `${p}: call-to-action, newsletter or form remains`);
  must(!/CALL US/i.test(h), `${p}: old footer "Call us" block remains`);
  must(h.includes(`href="tel:${F.PHONE_TEL}"`), `${p}: business phone missing from footer`);
  must(!/e-fas-(?:phone|map-marker-alt)/.test(h), `${p}: header phone/map icon remains`);
  for (const need of ['href="/privacy-policy/"', 'href="/terms-and-conditions/"', 'href="/overrides.css"', F.LEGAL_NAME, ADDR, F.EMAIL, F.PHONE, `${F.BRAND} is a brand of ${F.LEGAL_NAME}`])
    must(h.includes(need), `${p}: missing "${need}"`);
  // the footer shows exactly one address: the CP-575 one
  const ftr = h.slice(h.indexOf('elementor-location-footer'));
  must(ftr.length < h.length, `${p}: footer not found`);
  must((ftr.match(/>\s*ADDRESS\s*</g) || []).length === 1 && ftr.split(ADDR).length === 2, `${p}: footer must show exactly one address (${ADDR})`);
  must(!/1455 NW 107|7795 W FLAGLER|DORAL/i.test(ftr), `${p}: a suite-location address is still in the footer`);
  // every logo image sits inside a link to the homepage
  const logos = (h.match(/<img[^>]*(?:Mask-group-24\.webp|Untitled-design-90\.png)[^>]*>/g) || []).length;
  const linked = (h.match(/<a href="\/"[^>]*>\s*<img[^>]*(?:Mask-group-24\.webp|Untitled-design-90\.png)/g) || []).length;
  must(logos > 0 && logos === linked, `${p}: ${logos - linked} of ${logos} logo(s) not linked to the homepage`);
  // every root-relative src/href target must exist in dist/
  for (const m of h.matchAll(/(?:src|href)=["'](\/[^"'#?]*)(?:\?[^"'#]*)?["']/g)) {
    const f = path.join('dist', m[1].endsWith('/') ? m[1] + 'index.html' : m[1]);
    must(fs.existsSync(f), `${p}: broken link/asset ${m[1]}`);
  }
  must(!/<(input|textarea)\b/i.test(h), `${p}: has an input field (the chat widget must be the only SMS opt-in)`);
}
const priv = body(out['/privacy-policy/']);
must(priv.includes(CLAUSE), 'privacy: required non-sharing clause missing or altered');
must(!/localhost|Suggested text|http:\/\//i.test(priv), 'privacy: placeholder text left');
must(!/\b(sell|selling|sold|buy|buying|leads?|marketing partners?)\b/i.test(priv.replace(CLAUSE, '')), 'privacy: banned lead/selling wording');
const terms = body(out['/terms-and-conditions/']);
for (const t of TERMS_VERBATIM) must(terms.includes(t), `terms: missing verbatim "${t.slice(0, 50)}..."`);
must(terms.includes('id="sms"'), 'terms: no #sms anchor');
for (const p of ['/terms-and-conditions/', '/privacy-policy/']) must(out[p].includes('<main id="content" class="policy-page site-main'), `${p}: policy-page class missing (top/bottom spacing)`);
must(!/\bleads?\b/i.test(terms), 'terms: "lead" wording');

if (errs.length) { console.error('CHECK FAILED:\n- ' + errs.join('\n- ')); process.exit(1); }
console.log(`OK: ${Object.keys(PAGES).length} pages built to dist/, compliance + link checks passed.`);
if (read('src/_widget.html').includes('GHL-WIDGET-PLACEHOLDER')) console.warn('NOTE: src/_widget.html is still the placeholder; paste the GHL chat widget code when you get it (every page).');
