# Green Valley Dental concept (Monroe and Monticello, WI)

Independent Riverbend Web Co. redesign concept. Not the official site. The real site (greenvalleydds.com) was not modified.
Every page is `noindex`. Static HTML/CSS/JS, no build step on the live site.

## Pages
Home, `services/`, `team/`, `new-patients/` (first visit, forms, financial policy, emergency), `membership/` (selector and savings estimator),
`locations/` (selector), `locations/monroe/`, `locations/monticello/`, `contact/`. Studio "Green Valley Dental" redirects here (rule in `tools/demo_template.js`).

## Motion
GSAP 3.15 + ScrollTrigger + SplitText, Lenis 1.3 (vendored in `vendor/`). The page is complete without them; motion only runs when the visitor has not asked for reduced motion.
Only one short pin (the smile photo opening, about 85% of a screen on computers, 50% on phones). No horizontal pinned scroll; the team row is a normal swipe row with a "Scroll to see all" hint.
GSAP SplitText is under the GreenSock standard license: confirm it before charging a client for the finished site.

## Photos and logo (all hotlinked from the current site, to replace before launch)
- Logo (horizontal) and favicon: greenvalleydds.com Squarespace CDN. Always shown on an ivory plate so it works on dark sections.
- Hero: Dr. Pearson (lab coat). Doctor section and team page: Dr. Pearson (outdoors). Smile moment: stock photo from the current site (not a patient). Emergency: stock photo from the current site.
- Team photos exist only for Hannah, Kathy and Amy. Laura, Jonna, Mary and Jessica have no photo on the current site, so they show a plain leaf panel. No fake portraits.
- No office or building photos were found. Needed: exterior and interior photos for Monroe and Monticello, a team photo, and real service photography (the service explorer is type only on purpose).
- Fonts: Cormorant Garamond and Figtree (SIL OFL), self-hosted in `fonts/`.

## Facts to verify with the practice
- Testimonials are copied from greenvalleydds.com/testimonials. Permission to republish is needed.
- Dr. Pearson's Wisconsin National Guard role, and the 2018 expansion wording (the site says she added Monroe plus a Monticello office taken over from a retiring dentist).
- Service list follows the Monroe services page; confirm per-office availability before making location claims.
- Hours: Monroe Mon 8-6, Tue 8-5, Fri 7-3 except the 1st Friday. Monticello Thu 7-5, Fri 7-3 on the 1st Friday only. Banner on the current site; no hours for Wednesday or weekends are shown.
- Membership: new adult $350, adult renewal $330, new child $305, child renewal $285. Savings table fees are the office's posted examples and are labelled subject to change. In-house discount plan, not insurance.
- Accepted insurance: the current site shows logos only (images), so this concept says to call. Add the real list.
- Financial policy, forms and first-visit wording come from the current site. Forms link to the practice's own PDFs.
- The appointment form only opens the visitor's email app (mailto). There is no booking system and nothing is stored or collected.
- Structured data (Dentist, two offices) is included and correct for the info above, but the pages stay noindex until the practice signs off.

## Dental implant (Dec 30, 2026)
- Section `#implant` on the home page, after Services (linked from Restorative > Dental implants). Scroll takes the crown, abutment and implant fixture apart along one line, puts them back together and shows them seated between teeth. Scrolling back reverses it. "Skip this" jumps past.
- The parts are an original 3D model rendered with Blender (`tools/dental/implant.py`, packed by `implant_pack.py`), 24 pictures per part plus the cutaway, about 1.2 MB, loaded only when the visitor gets near. No WebGL, so it looks the same on every device.
- It is a simplified teaching picture, labeled that way. **Dr. Pearson should read the wording and look at the parts before launch**: implant shapes, whether a molar is the right example, and whether the office wants the word "fixture".
- The current site lists implants under services. No claim is made about brand, success rate, price, healing time or who places them.
- Less motion setting: one still view with all three parts named.
