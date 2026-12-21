# Monroe Truck Equipment redesign concept (Riverbend Web Co.)

Independent concept. Not the official Monroe site. noindex. Reached from the Studio entry "Monroe truck equipment".

## Photos (hotlinked, replace or get permission before launch)
Real Monroe photos load from Monroe's public CDNs (monroecom/monroemuni/monroecorp.wpengine.com, commercial/municipal/www.monroetruck.com). The hero and explorer use studio renders on the flat #3E3935 backdrop. If a photo fails to load it hides and a dark fallback shows. Aebi Schmidt brand logos on the Brands band are hotlinked PNGs from aebi-schmidt.com (load not verified).
No AI images are used. No Three.js: no accurate 3D truck asset exists.

## Logos
Local official SVGs in img/logos/: Aebi Schmidt and Monroe (white, color), Aebi Schmidt Group (color, grey).

## Data to confirm with Monroe
- Flint, MI phone: locations page text says 800-978-8785 (looks copied from Louisville); tel link and Aebi Schmidt site say 877-233-2030, used here.
- Aebi Schmidt join year: Monroe says 2022, Aebi Schmidt says December 2021. Timeline uses 2022.
- Locations page says 9 in the heading, 8 in the meta description. No count is hardcoded; map data is data/locations.json (10 entries).
- News dates are month and year from upload paths (approximate).

## Wording I wrote (verify): manufacturing step descriptions, municipal category blurbs, D/S/P/T series descriptions, "4 commercial body series" and "6 municipal product lines" stat labels, location "Upfit center" notes.

## Licenses
Fonts: Big Shoulders Display and Archivo (SIL OFL), self-hosted. Lenis MIT. GSAP, ScrollTrigger and SplitText are under the GreenSock standard license; confirm terms for a paying client.

## No fake inventory, no working forms. All parts, manuals, warranty, registration and inventory links go to Monroe's official systems.

## Photo repeats
Every photo is used once, except the Z-DumpPRO studio render, which is both the hero truck and the D-Series explorer panel (Monroe publishes only that one angle). The municipal scene uses the snowplow photo, so the Snowplows card was removed from the equipment row (its button sits in the scene).

## Pages
Home (hero, statement, commercial explorer, municipal, explore links, resources) plus one page per tab: /capabilities/, /company/ (heritage and brands), /locations/, /careers/, /news/. All share style.css, site.js and motion.js (the scripts skip anything a page does not have). Subpages use a solid header; the intro curtain is home only.
