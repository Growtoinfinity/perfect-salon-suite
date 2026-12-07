# Perfect Salon Suites: exact copy of perfectsalonsuites.com + A2P compliance (GHL Chat Widget route)

**Hosting on Vercel:** import this repo; `vercel.json` already sets the build command (`node build.mjs`) and output folder (`dist`), so every push rebuilds the site. Add `perfectsalonsuites.com` under the project's Domains and point DNS as Vercel instructs. (`dist/` is generated and not committed; for any other host, run `node build.mjs` and upload the contents of `dist/`.) Preview locally: `node serve.mjs dist`, then open http://localhost:4173.

| Folder / file | What it is |
|---|---|
| `site/` | Exact snapshot of the live site (Elementor HTML, CSS, JS, fonts, images; the 3 YouTube videos and 2 Google Maps are embedded as on the live site). Made by `node mirror.mjs`; re-run only if the live site changes. |
| `build.mjs` | `site/` + the A2P edits below, then compliance checks => `dist/` |
| `facts.json` | Legal name, address, email, phone (every A2P edit reads from here) |
| `src/` | Privacy Policy body, Terms SMS section, and `_widget.html` (chat widget slot) |

Run `node build.mjs` after any change. Fidelity test (Dec 6, 2026, 1280px): all 93 visible blocks on the home page of `site/` match the live site's position and size, same page height. `dist/` differs only in the intended places below.

## Changes from the live site (all A2P-driven, nothing else touched)

- **Contact page removed** (per owner): no `/contact/`; Contact menu items removed; the header map icon now jumps to the "Two Amazing Locations" section; the sentence "or fill out our contact us form" is dropped.
- **Footer (all pages):** one extra small line under the copyright: legal name, address, email, phone.
- **Privacy Policy:** the WordPress placeholder text is replaced with a real policy containing the required non-sharing clause and a chat-widget description.
- **Terms and Conditions:** SMS section added at the top (`#sms`); original terms kept; "affiliates / Affiliated Parties" reworded to "related parties"; contact block updated to the Doral address and `info@` email.
- **No SMS call-to-action text** was added to any page (per owner).
- **All call-to-action buttons removed** (per owner): 4 "Book a Tour/Visit" on Home, 2 "Make an Appointment" on About Us (all linked to Calendly, so no Calendly link remains).
- **"Book a tour today for your ideal salon suite experience!" heading removed** from Home (the "You can call us for more information" phone block beside it stays).
- **Newsletter section removed from every page's footer** (heading, intro text, email form, divider line). The site now has no forms at all; the footer logo, details, menu and social icons are unchanged.
- WordPress feed/API link tags removed (they don't exist on a static host).

## Before you submit the Campaign

1. Confirm `facts.json` against the IRS CP-575/147C letter and Brand registration. Address confirmed by owner: 1455 NW 107th Ave, Doral, FL 33172. "The Perfect Salon Suites, LLC" came from the old Terms page; check it matches the IRS letter exactly. `info@perfectsalonsuites.com` must be a real mailbox and the Brand email.
2. Later (widget step): Trust Center > Campaign registration > Chat Widget Setup > Mixed > website URL `https://perfectsalonsuites.com/` > Copy code. Paste it, unchanged, over `src/_widget.html`, then `node build.mjs`. It is injected on the **home page only**, which is the submitted URL; the pages that carry it must have no other SMS opt-in.
3. When the widget is live, compare its wording with `DISCLOSURE_INFO` / `DISCLOSURE_PROMO` in `facts.json` (quoted in the Terms) and fix any difference. Check Send works with both boxes unchecked.
4. Tick the Website Compliance Checklist only for what is true, then Review Application.

## Known risks (kept because the owner asked for an exact copy)

- **"What Miami's mayor has said about us"** is still on the home page: a YouTube video ("Miami Dade Mayor Daniella Levine Cava Recognizes Perfect Salon Suites") plus CBS 4, NBC News, Telemundo 51 and WPLG logos. The video is verifiable; the TV-station logos work like "as seen on" marks, and guideline section 2 says every such mark must be true and used with permission (rejection risk 30959/30962). Remove the logos if you can't back them up.
- **Footer shows both suite addresses** (as on the live site); the legal line names the Doral address as the business address.
- There is no Contact page; the footer, home map section and Terms/Privacy carry the contact details.
