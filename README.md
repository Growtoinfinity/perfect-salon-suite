# The Perfect Salon Suites: copy of perfectsalonsuites.com + A2P compliance (GHL Chat Widget route)

A static website. Nothing to install: only Node.js 18+ is needed to rebuild it.

## Hosting on Vercel

1. Import this repo into Vercel. `vercel.json` already sets the build command (`node build.mjs`) and output folder (`dist`); every push to `main` rebuilds the site.
2. Domains: `www.perfectsalonsuites.com` is the main address and `perfectsalonsuites.com` redirects (308) to it. DNS at GoDaddy: A `@` → 216.150.1.1 and 216.150.16.1, CNAME `www` → the value Vercel shows.
3. The site must be served over http(s) (Vercel does this). Opening `dist/index.html` by double-click will not work: pages use root-relative paths and the YouTube embeds need a web address.

Any other static host: run `node build.mjs` and upload the contents of `dist/` (generated, not committed). Local preview: `node serve.mjs dist`, then open http://localhost:4173.

## What is in the repo

| Folder / file | What it is |
|---|---|
| `site/` | Exact snapshot of the live site (Elementor HTML, CSS, JS, fonts, images; 3 YouTube videos and 2 Google Maps embedded as on the live site). Made by `node mirror.mjs`; re-run only if the live site changes. |
| `build.mjs` | Takes `site/`, applies the edits below, runs the compliance checks, writes `dist/`. Fails loudly if a rule is broken. |
| `facts.json` | Legal name, address, email and the text-message wording. Every edit reads from here. |
| `src/` | Privacy Policy body, Terms SMS section, `_widget.html` (chat widget slot) and `overrides.css` (phone/tablet header fixes, see below). |

Change a fact in `facts.json`, run `node build.mjs`, commit, push.

## Business details used (from the IRS CP-575 letter dated 11-22-2019)

- Legal name: **PERFECT SALON SUITES MIAMI LLC**
- Address: **3399 NW 72ND AVE STE 201, MIAMI, FL 33122**
- Email: **perfectsalonsuites@gmail.com** (owner's choice; the CP-575 does not list an email)
- The EIN and the person named on line 2 of the letter are not on the website.
- Footer on every page: one "Address" box with the address above (the only address in the footer), plus a line "The Perfect Salon Suites is a brand of PERFECT SALON SUITES MIAMI LLC" + email.

## Changes from the live site

Rules from the owner: one business phone number only (305-477-6252, in the footer of every page, the Privacy Policy contact section and the Terms HELP line), no Contact page, no call-to-action, no newsletter or forms, nothing invented.

- **Phone number:** the business phone (`PHONE` in `facts.json`) is in the footer line of every page; removed the header phone and map icons, the footer "Call us" block, the home "You can call us for more information" block, and the "Call or text..." sentence.
- **No Contact page; no call-to-action buttons** (4 "Book a Tour/Visit" on Home, 2 "Make an Appointment" on About; Calendly is no longer linked); the "Book a tour today..." heading is removed.
- **No newsletter** in any footer, so the site has no forms.
- **Logo:** now links to the homepage everywhere (on the live site the inner-page header logo and every footer logo were not linked).
- **Footer:** copyright and legal line use the CP-575 name, and the email is added. The footer shows **one address only**, the CP-575 one: the first "Address" box was rewritten to it and the second (live site: the two suite locations, Doral and Flagler St) was removed.
- **Terms and Privacy spacing:** added space under the header (58px on desktop, 40px on phones) and above the footer (84px / 62px), and on phones the page title now lines up with the text below it (the theme indented it an extra 10px). Rules are in `src/overrides.css` under `.policy-page`.
- **Privacy Policy:** the default WordPress placeholder was replaced with a real policy (includes the required non-sharing clause and describes the chat widget).
- **Terms and Conditions:** SMS section added at the top (`#sms`); the original terms are kept; "affiliates" reworded to "related parties"; the old company name, address and Gmail address replaced with the details above.
- **Phone/tablet menu fixed** (`src/overrides.css`, applies at 1024px and below only; desktop is identical to the live site). On the original site the dropdown sat 20px too far left and stopped 20px short of the right edge (on tablets it also overlapped the header), and below about 306px the menu button wrapped under the logo. Now the dropdown is exactly full width directly under the header, the header stays on one row, and the logo, menu button and menu text share one 10px side gutter.
- WordPress-only link tags removed (feeds, API); long text on policy pages and the footer email now wraps on phones; on screens under about 290px a long word in a big heading breaks instead of widening the page.

## Responsiveness

Checked in a browser on all four pages from 260px up to 1920px: no sideways scrolling, no image, video or map wider than the screen. The mobile menu was opened and measured at every phone and tablet width (260 to 1024px): it is exactly full width, sits directly under the header, and the header never wraps.

## Before you submit the Campaign

1. In `facts.json`, `DISCLOSURE_INFO` and `DISCLOSURE_PROMO` are example wording from the A2P guideline. When the chat widget exists, replace them with the widget's exact text (the Terms quote it). Message types and frequency in the Terms (`src/terms-sms.body.html`) must match what GHL generates and what you really send.
2. Chat widget: done. The GHL code is in `src/_widget.html` and the build adds it to **every page**. To replace it, paste the new code over that file, run `node build.mjs`, push.
3. Tick the Website Compliance Checklist only for what is true, then Review Application.

## Points to decide (flagged against the A2P guideline)

- **Gmail address:** the guideline says a Standard Brand's email must be on your own domain; a Gmail address can be rejected (30971/30881).
- **Phone number:** 305-477-6252 is shown because the checklist requires the Brand's phone. It must be the exact number used to register the Brand; change `PHONE` and `PHONE_TEL` in `facts.json` if not.
- **Brand vs legal name:** the site brand is "The Perfect Salon Suites" but the legal name is "PERFECT SALON SUITES MIAMI LLC". The guideline requires the DBA to be declared in the Brand and Campaign ("We are doing DBA as ...").
- **Line 2 of the CP-575 ("KEMYANA YOUNG MBR")** is a person's name line. The guideline says to combine every line above the address for the Brand name; check this with GHL when registering the Brand. The website uses the first line only.
- **"What Miami's mayor has said about us"** (home): a YouTube video plus CBS 4, NBC News, Telemundo 51 and WPLG logos. Logos work like "as seen on" marks and need permission (rejection risk 30959/30962).
- **The home page still shows the two suite locations** in its two Google Maps ("Two Amazing Locations", as on the live site). They are not in the footer; remove them if you want only the registered address visible anywhere.
- **Console message:** `this.$element.sticky is not a function`. The live site shows the same one; it comes from the original Elementor setup and does not affect the page.
- Privacy Policy and Terms were drafted from the guideline's wording and your old Terms; have a lawyer review them.
