# The Vault, South Wayne WI: concept demo (Riverbend Web Co.)

Live at /demo/the-vault/. noindex. Static files only. The Studio "See demo" button for a lead named The Vault in South Wayne opens this page (rule in tools/demo_template.js).

## What is real and what is a stand-in
- Real: name, address 114 W. Center Street, South Wayne WI 53587, phone (608) 439-1036, email thevaultwi@gmail.com, Facebook link, the front-window photo (img/front-windows.jpg, only 348 px wide, so it is shown small).
- Supplied in the project brief (confirm with the owner): building is the Bank of South Wayne, built 1904; the original bank vault is still there; Bloody Madness events; elevated deck over the Cheese Country Trail; takeout by phone.
- Stand-ins: the wordmark in the header and footer is typeset to echo the window sticker. REPLACE with the real logo file. The vault door, the deck/countryside view, the glasses, the trail map and the plates are illustrations, not photos.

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
