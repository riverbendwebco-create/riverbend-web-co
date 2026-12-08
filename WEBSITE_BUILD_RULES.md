# Riverbend Web Co. Website Build Rules

The standard for every website Riverbend builds, including our own (riverbendwebco.com).
These rules come from building and launching riverbendwebco.com. Follow them on every new site unless the client asks for something different.

---

## 1. How we work

1. **Ask before guessing on anything visual or legal.** If a request can be read two ways (a color, a layout, a term in a contract), ask one short question with options before building.
2. **Confirm every claim before it goes live.** Only publish facts the owner has confirmed: "veteran-owned," licenses, years in business, review counts, portfolio sites. Never invent credentials.
3. **Portfolio sites must be our own work.** Before showing a site as "work we built," confirm we built it. If not, it can be inspiration only and never appears on the page.
4. **Show before you push.** Screenshot desktop (1360px) and phone (390px) for every change. Look at the screenshots before committing.
5. **Pull before you push.** Always `git fetch` and fast-forward `main` before editing, so you never overwrite someone else's change.
6. **One change, one commit, clear message.** Say what changed and why in plain English.
7. **Small, honest updates to the client.** Say what changed, what to check, and anything that could not be verified (for example, outside images that could not load in the build environment).

---

## 2. Hosting and launch checklist (GitHub + Render + Cloudflare)

- [ ] Site is a single static `index.html` at the repo root (plus any images or assets).
- [ ] Render static site settings: **Branch** `main`, **Build command** blank, **Publish directory** `.`
- [ ] Auto-deploy is on, so every push to `main` goes live in about a minute.
- [ ] Custom domain added in Render for both `domain.com` and `www.domain.com` (www redirects to the root).
- [ ] Cloudflare DNS records point to Render: `A` record for the root (use the address Render shows, for example `216.24.57.1`) and `CNAME` for `www` pointing to `servicename.onrender.com`.
- [ ] Cloudflare proxy is **off (grey cloud, DNS only)**. Ignore Cloudflare's "proxying is required" banner. Orange cloud breaks Render's certificate.
- [ ] Render shows **Verified** and **Certificate Issued** for both domains.
- [ ] After the custom domain works, **turn off the onrender.com subdomain** so Google only sees one address.
- [ ] Add a canonical tag: `<link rel="canonical" href="https://domain.com/">` and a matching `og:url`.
- [ ] Test `http://domain.com` and `http://www.domain.com`: both must redirect to `https://domain.com`.
- [ ] If the owner sees "Not Found" or "Not secure" right after launch: hard refresh (Ctrl + Shift + R) or test in a private window first. Chrome also labels `view-source:` pages "Not secure"; that is not a real problem.
- [ ] Give Claude push access: the Claude GitHub App must be installed on the account that owns the repo (github.com/apps/claude/installations/select_target), with access to that repo.

---

## 3. Forms

- **Render does not process form submissions.** Netlify Forms (`data-netlify="true"`) only work when hosted on Netlify.
- On Render, use a form service (Formspree, or a Google Apps Script that writes to a Google Sheet and emails the owner).
- **Render answers a POST to `/` with 200 OK**, so a `fetch('/')` form looks like it sent when nothing was delivered. Never treat a 200 from your own static host as proof of delivery.
- Riverbend uses **FormSubmit** (free, no account, supports file attachments up to 10 MB): the preview form posts multipart to `https://formsubmit.co/<email>` with `_next` back to `/?sent=1#contact`; the agreement copy uses `https://formsubmit.co/ajax/<email>` and checks `success` in the JSON. Add `https://formsubmit.co` to CSP `form-action` and `connect-src`.
- FormSubmit needs a one-time activation: submit the live form once, then click "Activate Form" in the email it sends. Until then nothing is delivered.
- **Never show a success message unless the submission actually went through.** On failure, show an error with the business email.
- Large fields (like a drawn signature image) can exceed a form service's size limit. Fall back to "save a PDF and email it."

---

## 4. Design rules

### Look and feel
These rules apply to every site, page, app screen and design Riverbend makes, in this repo and in client repos, **unless the owner or client asks for something different in that request.** They exist so nothing we ship reads as machine-made.
- **Clean and confident.** Generous space, big headlines, real photography, thin hairline dividers, big stat numbers.
- **Corners are square by default.** If a corner is rounded at all, it is super tight: 2px to 4px on boxes, cards, buttons, inputs and screenshots. Never the standard 10 to 16px soft rounding. Hardware (a phone body, the Dynamic Island, a round chat launcher) may keep its true shape.
- **No pills.** No capsule buttons, chips, tags, badges or tab bars. Use square or 2px to 4px corners, an underline, or no box at all.
- **No category, filter or type pills over scrolling content.** Carousels, showcases and scroll stories do not get a row of chips or tabs naming the site types or categories ("Pub", "Restaurant", "Contractor"). Let the content advance by scroll or autoplay with one plain caption. If the visitor really needs to jump, use plain text navigation links with an underline, never boxed chips.
- **Buttons are uniform or absent.** One height (44px), one padding, one weight, 2px to 4px corners, flat fill, no glow or lift. One solid primary style and one outlined secondary style for the whole site. If an action does not need to be a button, make it a text link in the navigation style.
- **No skinny text bullets.** No dot or circle bullets, no small monospace eyebrow labels, no `01 / 06` counters, no `BARS · TAVERNS` tag lines, no ALL-CAPS letter-spaced micro labels over headings. Label things with a heavier word, a square marker, a rule or a left edge bar instead.
- **No default type.** Never fall back to Inter, system-ui or SF Pro as the look of the site, and never set labels in a monospace font. Pick a distinctive heading face and a separate body face that fit the business, load them properly, and keep the pairing to two families.
- **No light tinted boxes.** No pale gray, pale blue or off-white card and panel backgrounds. Boxes are white on dark pages with a hairline, or dark with a hairline, or have no fill at all. Sections alternate between full white and dark bands only.
- **No beige.** Stick to the brand palette.
- **No em dashes anywhere.** Use commas, periods or colons instead.
- **No emoji in the interface.** Use real SVG icons.
- **Avoid the generic "AI landing page" look:** rows of identical boxed icon cards, colored eyebrow labels, gradient blobs, pill chips, and a centered hero with three feature boxes under it. Vary the layout from section to section.
- **Text must be readable on its background.** Never put dark text on a photo or dark text on dark art. Over photos use white or yellow text with a light dark scrim behind it (about 35% to 55% black, not a heavy box). Big numbers on photos are yellow `#FBBF24`.

### Device mockups (MacBook, iMac, iPhone, any device)
- **Use the real device frame images, never a CSS or SVG imitation.** The MacBook frame is `preview/river/devices/macbook-frame.png`, the same logo-free, transparent-screen PNG the C.O.S.M.O and G.H.O.S.T. sites use. Do not draw laptops or phones with CSS, SVG or vectors, and do not use Apple product photos.
- **Every screen inside a device is a real capture.** Take it with headless Chrome at the size of that frame's screen opening. Never use a third-party screenshot service, a guessed crop, a stretched image or a hand-built fake screen.
- **Sizes:** MacBook frame screen opening is 935 x 586, so capture at 1440 x 902. iPhone: capture at 393 x 798 with the mobile user agent, touch and `isMobile` so the site serves its real phone layout (a desktop page shrunk to 393px, or a window narrower than the site allows, is wrong). Use the frame image's own screen opening for any other device and measure it from the PNG's transparent area.
- **Place the capture behind the frame image** (screen layer under, frame PNG on top, both positioned in percent of the frame's pixel size). The capture and the opening must have the same aspect ratio, so nothing is cropped or stretched. Check the rendered boxes.
- **Screens are square.** No rounded corners on screenshots.
- **Tool:** `python3 tools/capture_device_shots.py [names]` writes the webp files. After a capture, read the pixel size and look at the image before using it. Do not tell the owner it cannot be done; run the tool.

### Riverbend brand palette
| Use | Color |
|---|---|
| Primary (cobalt) | `#0052CC` |
| Light accent | `#60A5FA` |
| Dark base | `#0F172A` |
| Dark secondary | `#1E293B` |
| Near-black bands | `#050507` |

### Page rhythm
- Alternate section backgrounds so scrolling has rhythm: **full white and dark bands.** No pale gray or tinted section backgrounds.
- Do not make too many sections dark. If something "looks too dark," switch it to white first.

### Header and hero
- Dark glass sticky header that blends into the hero (no harsh white bar at the top).
- Hero backdrop: a real photo with a navy overlay (darker on the text side), not a flat color.
- Credentials (for example "Veteran-Owned | Built by cybersecurity experts") sit above the hero quote as **one clean line**: bold white uppercase, wide letter spacing, blue icons, thin divider. No boxes. Stack the two parts on phones.
- A quote callout uses real curly quotes and an attribution line, not a pill box.

### Logo
- Convert the logo to a **true SVG** (trace the PNG into vector paths) and store light and dark versions as `<symbol>`s. Use it in the header, footer, favicon and chat assistant.

### Images
- Use real photography (Unsplash) for food, drinks, interiors and trades.
- Every photo area has a **CSS gradient fallback** so the layout still looks right if an image fails to load.
- Portfolio and device screenshots are real files captured in headless Chrome at the device size (see Device mockups) and committed to the repo. No live screenshot services.
- **Never use Apple product photos** or other brand imagery. Device frames come from the logo-free frame images described in Device mockups.

### Motion and scroll effects
- Every section responds to the scroll wheel (scroll-linked fade and slide), not just a one-time fade.
- Signature effects that worked well:
  - **Laptop scroll showcase:** the lid opens as you scroll, the screen cycles through demo sites, an iPhone slides in and overlaps the corner. White background.
  - **Sticky scroll story:** a phone stays pinned while steps scroll past, with a center timeline and a dot fixed at the middle of the screen.
  - **Portfolio carousel:** auto-scrolling sideways in a loop, pauses on hover, every card clickable. No scroll bars, no bullet lists.
  - **Count-up stats** when a section scrolls into view.
- Respect `prefers-reduced-motion`.
- The iPhone mockup screen must fill its frame edge to edge inside a thin, even black bezel, as on a real iPhone.

### Sections that convert
1. Hero with clear promise and two buttons (see demos, get a free mockup).
2. Recent work (real portfolio).
3. What missing a website costs you: **real, sourced stats** with a "without a site / with us" comparison and a moving visual for each.
4. Facebook vs. a real website comparison.
5. Demo styles (clickable live mini-sites).
6. Pricing with plain-English terms and add-ons.
7. How it works (three steps).
8. Local trust section (guarantees).
9. FAQ as a foldable list (no boxes), detailed answers.
10. Contact or free preview form.

### FAQ
- Foldable rows separated by thin lines, numbered, plus/minus toggle. No boxes.
- Answers are specific: real prices, real terms, real timelines.

### Owner preferences (learned Nov-Dec 2026)
These apply to every new design, demo and preview.
- **No cartoony effects or drawn illustrations.** Use real photos and clean, modern SVG visuals.
- **Readable text first.** Text over a photo or animated background must be clearly readable (light text on a dark veil). No white boxes with light text, and no gray-on-gray.
- **No glass or frosted boxes** around content. Let text sit directly on the background.
- **Buttons are consistent.** Every "Choose plan" or primary call-to-action button in a set uses the same brand blue. The featured plan must still be readable, never a white card on a dark page.
- **Device mockups look real.** Match the homepage showcase: silver MacBook frame with a small camera notch, dark iPhone with a thin bezel. Screens are filled edge to edge with a sharp, real screenshot or live page (no blurry thumbnails, no empty bands, no backgrounds peeking through behind the phone).
- **Every demo link must load.** Open each demo before pushing; one broken demo (like the contractor demo crash) is a lost sale.
- **Always real pricing** ($249 / $399 / $499 for $0 down, from the pricing table below). Never placeholder prices, even in a concept or preview.

### Full-screen and immersive pages (river preview style)
For pages built on one continuous background (for example the 3D river preview at `/preview/river/`). These rules replace "Page rhythm" above on those pages only.
- **The hero fits exactly one screen** (100dvh, including the header) with nothing cut off. Test at 1920x1080, 1440x900, 1366x768, 390x844 and 375x667, plus a phone layout built for phones, not a shrunken desktop.
- **No white sections.** Sections are transparent so the background keeps flowing from top to bottom; darken behind text instead of adding a white band.
- **No dark strips or empty space** at the top of the hero. Compress the layout instead of leaving gaps.
- **No sideways scrolling** at any width.
- **Font:** Lexend for headings and body on these pages (not a serif). The main homepage still uses SF Pro / Inter until the owner approves a switch.
- **Use the real Riverbend logo** (the SVG symbol), never a placeholder mark.
- Keep the page in `/preview/` (noindex) until the owner approves it for production.

---

## 5. Content and honesty

- **Stats must be sourced.** Put the source in small print under the number. Prefer recent, traceable research. Avoid stats that cannot be traced (for example, an old "62% of calls go unanswered" claim from a tiny 2016 study).
- **Demo sites are labeled as demos.** Reviews, names and ratings inside demos are sample content. Keep the "Demo · sample content" label visible.
- **Never claim terms the business does not offer.** If plans have a minimum term, do not say "no long-term contracts."
- **Check demo business names** against real local businesses before showing them to prospects.
- **Contracts and service agreements get reviewed by an attorney** before real clients sign.

---

## 6. Riverbend pricing (current: Agreement 3.1, live since Dec 8, 2026)

Clients keep the prices and terms they signed forever: Agreement 2.1 (book v2, before Dec 7, 2026), Agreement 3.0 (book v3, Dec 7 to 8, 2026: $149/$249/$379 then a care rate). Everything below is for new signups (book v4).

Every package has two ways to pay. Pricing section: "Every package includes" strip (9 benefits), "$0 Down / Pay Upfront & Save" toggle ($0 Down selected by default), three cards (Custom = Recommended, Premium = 24/7 support card), a $0 Down vs Pay Upfront & Save terms box, the "Need More Than a Website?" custom technology section with its inquiry form, and expandable explainers. No per-page pricing anywhere.

| Package | $0 down (12-month minimum, then month-to-month at the same rate) | Pay upfront & save (6-month minimum) | Upfront saves |
|---|---|---|---|
| Starter | $249/mo | $999 development fee + $149/mo | $1,200 a year |
| Custom (recommended) | $399/mo | $1,499 development fee + $249/mo | $1,800 a year |
| Premium | $499/mo | $1,999 development fee + $299/mo | $2,400 a year |

Upfront also costs less in the first year once the development fee is counted (Starter $201, Custom $301, Premium $401 less). Prices were checked against Dubuque and Platteville web designers on Dec 8, 2026 (local builds about $800 to $3,000+, hosting and care $25 to $200+/mo).

- Every package includes: fully custom design and development, pages based on agreed business requirements, desktop and mobile optimization, secure managed hosting and SSL, unlimited routine website updates, ongoing maintenance, website security monitoring, foundational SEO setup, Google Business Profile setup assistance.
- Packages: Starter (professional custom site, standard business-hours support, updates within 3 business days), Custom (enhanced design, expanded functionality, personalized experiences, priority business-hours support, updates within 2 business days), Premium (premium development, advanced interactive design, 3D animations and visual effects where appropriate, advanced functionality, 24/7 priority support for critical emergencies, updates within 1 business day).
- Routine updates are unlimited, with no monthly limit or per-update fee: changes to existing content (hours, photos, text, contact info, menus, existing services, events). Bigger work (new systems, redevelopment, features outside the package) is quoted in writing and approved first; Starter larger work $65/hour quoted first.
- No care rate in 3.1: $0 down stays at the same monthly rate after the 12-month minimum (3.0 clients keep their care-rate step).
- Ownership: $0 down = after all 12 required full payments and any prorated launch charge; pay upfront & save = once the development fee is paid.
- Cancellation: during either minimum (12 or 6 full payments), the remaining payments are invoiced as an early-cancellation balance (never charged to the card automatically). After the minimum, 30 days' written notice, final month prorated to the effective date.
- Premium 24/7: critical emergencies get priority attention around the clock; routine changes follow the normal business-hours schedule. Never advertise guaranteed instant fixes.
- Billing: every recurring payment is on the 1st. Launch-day charge = monthly price / days in month x days remaining including launch day, rounded to the cent; launch on the 1st = full month and counts as payment 1. The prorated launch charge is in addition to the 12 (or 6) full payments.
- Custom apps, portals, dashboards and software: never fixed prices on the site. "Book Your Free Consultation" / "Request a Custom Quote" -> inquiry email + "Custom Tech Inquiries" sheet -> personalized written proposal ($0 down or upfront). Nothing is agreed or charged until approved.
- Payment method authorized through Square before development; Riverbend never stores card numbers.
- Billing runs from riverbendwebco.com/billing: client saves a card on the private /pay/ link (setup fee charged then for upfront), owner clicks "Website Live - Activate Billing" at launch, the daily job charges the 1st. Test mode until an owner switches to live.
- Failed payments: 1st charge/notify, 3rd reminder, 5th grace ends, 6th past due (no late fee), 10th final warning, 15th may suspend non-essential services (never auto take site offline or hold domain; hosting interruption needs separate notice and owner approval), 30 days termination process. Restore within 1 business day, no reinstatement fee.
- Development fee refunds (2.1 clients: setup fee): full before design starts, 50% after design starts and before first preview, none after first preview; full if Riverbend can't deliver.
- Ownership excludes third-party licenses (fonts, plugins, stock photos, integrations) and Riverbend's pre-existing tools; files + domain help within 10 business days after obligations are resolved.
- The agreement includes a Project Scope Details section (sent with the signed agreement); scope is not per-page pricing. Premium scope changes add no development charges.
- The contract language source of truth lives in the agreement modal in tools/homepage_source.html (built into index.html); the lawyer PDF is generated from the same text.
- The service agreement language must be reviewed by a lawyer before it is used with customers.

**Payment methods:** credit and debit cards through Square, ACH bank transfer, Venmo and PayPal. Listed in the pricing note, FAQ 08, agreement section 5 and the chat assistant `paymethod` answer.

**Main call to action:** "Request Free Web Preview" (no "10-minute chat" wording anywhere).

- Add-ons: photo shoot $150 to $300, logo $150 to $250, QR menu and table tents $75, online ordering or reservations setup $150, email or text club $49/mo, Google Business Profile management only $99/mo.
- Market context: $0-down managed website plans commonly run about $149 to $599/mo; Google Business Profile management alone commonly runs $125 to $400/mo. Riverbend sits in the middle of the local market; the upfront build fees are at or below local build prices. Do not compete with Wix on price; sell "done for you."
- Whenever pricing changes, update **every** place it appears: pricing cards, terms strip, FAQ, service agreement (plan cards, summary boxes, term text, ownership text), chat assistant answers, and the hero or guarantee wording.

---

## 7. Service agreement modal

- Header with logo, email, city and today's date filled in automatically.
- Plan picker that highlights the chosen plan and updates amount due, monthly price, term, early-exit fee, ownership and what's included.
- Client fields: business name, owner or manager, phone, email (validated).
- Signature: draw (finger, stylus or mouse) or type. Requires an "I'm authorized to sign" checkbox.
- After signing: lock the form, show a signed stamp with date and time.
- Print / Save as PDF prints only the agreement in a clean black-and-white layout (light version of the logo).
- `window.print()` is blocked inside sandboxed previews; it works on the live site.

---

## 8. Chat assistant (scripted, no AI)

- Round launcher in the bottom-right corner using the **logo** as the icon, always visible. On phones it sits above the sticky bottom buttons.
- Clean white panel, logo avatar, no pill chips. Links inside answers are plain text links.
- Auto-opens once per visit on desktop. On phones show a small greeting bubble instead of a full-screen takeover.
- Large question bank (Riverbend: 76 topics, 1,200+ phrasings) with typo, plural and filler-word tolerance.
- Professional tone, no emoji. If it does not know: "Please contact us at [email]."
- Be honest: it is an automated assistant with pre-written answers. Do not call it AI.

---

## 9. Security checklist

- [ ] Content-Security-Policy meta tag limiting scripts, styles, fonts, images and connections to known sources, plus `upgrade-insecure-requests`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`.
- [ ] `<meta name="referrer" content="strict-origin-when-cross-origin">`.
- [ ] Nothing on the page loads over plain `http`.
- [ ] User-typed text is only ever inserted with `textContent`, never `innerHTML`.
- [ ] Chat and forms: cap input length, strip control characters, rate limit, and only render links from a fixed allow-list.
- [ ] No secrets, API keys or private data in the page source.
- [ ] Chat assistant makes no network calls and stores no conversations.
- [ ] Note: **SOC 2 is an audit of a company's practices, not something a website can be "compliant" with by code.** Never claim SOC 2 on a site unless the business has passed the audit.

---

## 10. Common mistakes to avoid (learned the hard way)

- **Class name collisions.** Generic names like `.pub`, `.trade`, `.lounge` used in two places caused white boxes behind headlines. Prefix component classes (for example `w-pub`, `mp-tr`).
- **Over-broad selectors.** `.hero .wrap` also hit the trust strip inside the hero. Use `.hero > .wrap`.
- **Old CSS overriding new CSS.** An old `.reveal{opacity:0}` rule further down the file hid the FAQ. Remove the old rule when replacing a system.
- **Sticky offsets.** When the header height changes, update `scroll-padding-top` and the hero's negative margin.
- **Phones:** check that floating buttons do not cover the sticky bottom bar, long labels wrap instead of overflowing, and pinned mockups do not hide the text they explain.
- **Text inside dark sections:** buttons and cards inherit white text. Set text colors on cards explicitly.
- **Fonts and photos may not load in the build environment.** Check them on the live site before saying they work.
- **Public artifacts cannot be republished** from a session. Publish a new version or update from claude.ai.

---

## 11. Final QA before telling the owner it's done

- [ ] Desktop and phone screenshots reviewed.
- [ ] No JavaScript errors in the console.
- [ ] Every button and link goes where it says.
- [ ] Demos open, tabs switch, forms validate, agreement signs and prints.
- [ ] Chat assistant answers the top 30 questions correctly and falls back to "contact us."
- [ ] Prices and terms match in every section.
- [ ] No em dashes, no emoji in the interface, no placeholder text.
- [ ] Pushed to `main`, Render shows the deploy as Live, live site checked after a hard refresh.

## Demo Studio

- **/studio/** is the password-protected admin for building prospect demos. **/demo/?d=slug** renders a demo in the Pub, Lounge or Trade style. Both are `noindex` and blocked in robots.txt.
- Data lives in the Apps Script backend (`apps-script/Code.gs`, Demo Studio section): Demos tab in the Riverbend Leads sheet, images in Drive. Password is the `ADMIN_PASSWORD` script property, compared server-side; sessions are 6-hour tokens.
- Private fields (contact, notes, status) never leave the admin. Demo pages render all text with `textContent`, never `innerHTML`.
- Demo pages must not invent facts: no fake reviews, awards, years in business or licenses. Only show what was entered.

## Hearth platform integration (required on every customer website)
Every restaurant website we build must plug into the Hearth platform (orders, POS, loyalty, the app, text/email/push marketing, guest data). **Before design starts and before launch, follow `HEARTH_INTEGRATION.md`.** Short version: load `sdk/embed.js` from the restaurant's Hearth address, every Order button uses `data-hearth-order`, forms use `data-hearth-form`, the menu comes from `data-hearth-menu` or the SDK (never typed prices), link "Get the app" to the Hearth `/store/` page, serve over HTTPS. Run "Check this website" in the Hearth Super admin and clear every required item before launch. A site that skips this breaks ordering, the POS and marketing for that customer.
