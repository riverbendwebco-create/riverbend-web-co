# The Vault, South Wayne WI: concept demo (Riverbend Web Co.)

Live at /demo/the-vault/. noindex. Static files only. The Studio "See demo" button for a lead named The Vault in South Wayne opens this page (rule in tools/demo_template.js).

## What is real and what is a stand-in
- Real: name, address 114 W. Center Street, South Wayne WI 53587, phone (608) 439-1036, email thevaultwi@gmail.com, Facebook link, the front-window photo (img/front-windows.jpg, only 348 px wide, so it is shown small).
- Supplied in the project brief (confirm with the owner): building is the Bank of South Wayne, built 1904; the original bank vault is still there; Bloody Madness events; elevated deck over the Cheese Country Trail; takeout by phone.
- Stand-ins: the wordmark in the header and footer is typeset to echo the window sticker. REPLACE with the real logo file. The hero vault door and the trail map are illustrations, not photos. Everything else that would be a photo is an honest labeled empty frame.

## Facts to confirm before showing the owner as final
- Hours: Wed to Sun 11 AM to 9 PM, closed Mon and Tue (Restaurantji). Older listings differ on Wed/Thu opening and some show later weekend hours. Kitchen vs bar hours unknown.
- Every menu price (menu.json has confirmed:false on everything). Pizza prices and most wraps, sandwiches and Southwest items have no price. No descriptions or ingredients were invented.
- Drinks list is from earlier listings, no prices.
- Bloody Madness: no dates, no "every Sunday" claim. Ask about reservations.
- Heated deck seating: not mentioned on purpose.
- Parking, trail access points, trail distances: not stated on purpose.
- Google rating: not shown. Restaurantji shows 4.7 from 138 ratings (third party). Reviews: only two phrases from the Restaurantji summary, no names. Get permission and real reviews.
- Specials: past examples only, labeled as past. Current specials are not shown.

## Photo replacement list (gallery, food stage, deck, vault, story)
Bank building (current and any historic photo for the 1904 story), original vault, interior, bar, elevated deck, pizzas, sandwiches, appetizers, cocktails, Bloody Madness, trail and countryside. Gallery tiles are in the generator list; to swap, put the file in img/ and set data-img on the tile.

## Editing content
- data/menu.json: names, prices, confirmed flag. The page reads it when loaded. Static copy is also baked into index.html for no-JS.
- data/specials.json: put running specials in "current" (title, description, price, date). Leave empty to show the Facebook message.

## Motion
GSAP 3.15 + ScrollTrigger, Lenis smooth scroll on non-touch only (vendor/). Hero vault door: short pin (about one screen on desktop, 0.7 on phones). Deck walk-out: short pin. Everything else is scrub or click. Reduced motion: no GSAP effects at all, page is fully readable. GSAP is under the GreenSock standard license: check it covers a paid client site before launch.

## Hearth
Not wired (no Hearth address for this prospect). Before launch follow HEARTH_INTEGRATION.md. The brief says no online ordering, so Order buttons are call-to-order for now.

## Rules deliberately bent
- Parchment and brass palette is from the owner-approved mock images (repo says no beige).
- Wordmark uses tracked caps as a logo, not as a micro label.

## Refinement round (Dec 20)
- Removed: the deck lookout section (illustrated scenery, pinned walk-out), the illustrated drink glasses, the Bloody Mary drawing and the orange food plates. The deck is now only a text mention (amenity line in the welcome strip, trail copy, gallery slot). No "More Than a Meal" replacement was built: there are not enough authentic photos yet. Add it when 6 or more real photos exist.
- Story is now a click timeline (1904, The vault, Today). No scroll coupling, crossfade only. Only dates from the brief; the 1904 and vault panels need real photos.
- Drinks: selector crossfades the name; add photos by setting data-photo on each drink button (img path). Descriptions left out until confirmed.
- Only one scroll pin remains (the hero).

## Round 3 (Dec 20, 2026)
- Removed: history timeline, gallery and lightbox, all photo placeholders. History is one line in the welcome strip (built 1904 as the Bank of South Wayne; source: The Monroe Times, "A place in history: Citizens Bank South Wayne"). The vault being inside is from visitor reviews and the brief.
- Business facts now live in data/business.json (hours, phone, email, address, Facebook). The page, the hours table, the footer line and the JSON-LD all read from it. Drinks live in data/drinks.json (name, line, accent, photo).
- Hours: UNCONFIRMED. Restaurantji, Restaurant Guru and goto-restaurants say Wed to Sun 11 to 9, closed Mon and Tue. Zmenu, Sirved and MenuPix say Wed and Thu 3 PM to 9 PM. Tripadvisor says Mon to Thu 11 to 11 and Fri to Sun 11 to 2 AM. usarestaurants.info says Tue closed, others 11 to 11. No source separates kitchen from bar hours. thevaultwi.com and Facebook were not readable from the build environment.
- Drink photos: none generated. Higgsfield quoted 0.75 credits an image (balance 2.44, nine drinks needed) and its output is a link that cannot be saved into the repo from here. Drinks use a typographic panel with a per-drink color wash. To add photos later, set "photo" in data/drinks.json.

## Drink photos
Nine conceptual drink images generated with Figma AI (gpt-image-2.5-sunburst), exported at 564x704, saved as optimized JPGs in img/drinks/ (about 540 KB total). They are AI concept images, not photos taken at The Vault, and the page says so. Garnishes on the Get Away, Southern Belle and Blueberry mules are invented for variety and are not recipes. Paths are set in data/drinks.json.

## Vault entrance (Dec 30, 2026; replaces the scroll door of Dec 20)
- A six second film of a round bank vault door: the wheel turns, twelve bolts pull back, the door swings out on two hinges and the camera goes through the stepped frame into the dining room. It is an original 3D model with real lighting (`tools/vault/vault.py`, packed by `tools/vault/pack.py`), not a photo and not a copy of anyone's door. The stock photo sites could not be reached from the build environment, and a photo could not have opened this way.
- Two films, same scene: `img/vault-w.mp4` (wide) and `img/vault-t.mp4` (upright screens). The last frame is exactly the hero picture (`img/room-*.webp`), so there is no cut.
- `entrance.js`: plays once per page load. The menu works the whole time. Skip, Escape or scrolling ends it. If it cannot start within 3.5 seconds, or a phone blocks video, the page opens straight on the hero. Links to a section (#menu) skip it. "Open the vault again" replays it.
- The dining room is an AI concept picture (free Hugging Face Z-Image). The page says so. REPLACE with a real photo of The Vault's dining room: put it through `pack.py` too, or the film will not match it.
- Animations turned off on the device: no film, a button offers it.

## Drinks (Dec 30, 2026)
- The section stays in place while the scroll goes through the nine drinks. `pour.js` fills the picture with the color of the drink that was there, turns it into the next one and drains, with ice, foam for the beer, and beads of water that dry. Colors are in `data-liq` on each drink button (light, deep, ice or foam).
- Tapping a name goes straight to that drink. WebGL where there is a graphics chip, plain canvas where there is not. Animations off: the old list and picture.
- No drink, ingredient or price was added.
