# Monroe Truck Equipment redesign concept (Riverbend Web Co.)

Independent concept. Not the official Monroe site. noindex. Reached from the Studio entry "Monroe truck equipment".

## Photos (hotlinked, replace or get permission before launch)
Real Monroe photos load from Monroe's public CDNs (monroecom/monroemuni/monroecorp.wpengine.com, commercial/municipal/www.monroetruck.com). The hero and explorer use studio renders on the flat #3E3935 backdrop. If a photo fails to load it hides and a dark fallback shows. Aebi Schmidt brand logos on the Brands band are hotlinked PNGs from aebi-schmidt.com (load not verified).
No AI images are used. The home page opens with an original 3D model (see "The build").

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

## The build (Dec 30, 2026)
- `#top` is one connected sequence. 1) A drawing made of text characters: outline, structure, shading. 2) The characters let go and thousands of small squares gather into the finished truck. 3) The scroll takes the truck apart along its own axes, holds it with named parts, and puts it back together. Scrolling up reverses it. 4) `#floor`: a walk through a shop with those trucks in the bays that turns, square by square, into a real Monroe photo.
- Dump, Service, Platform and Tow buttons change the truck at any point in the scroll; one truck turns into the other through the same squares.
- The opening takes about five seconds. Skip, any scroll or a tap on a body ends it. Menu, headline links and phone number never wait for it. Links to a section skip it.
- `rig.js` and `shop.js` are plain 2D canvas and CSS, so every device shows the same thing, with or without a graphics chip. Nothing draws while it is off screen. Phones get smaller pictures and fewer squares.
- The trucks are an original model of a generic medium duty chassis cab with four bodies (`tools/monroe/truck.py`, Blender). The shop is `tools/monroe/shop.py`. `tools/monroe/pack.py` packs the frames, the character drawing and the shop layers into `img/rig/`.
- **They are illustrations, labeled on screen.** Not a Monroe drawing, product or facility. No dimensions, ratings or model names are attached to them. Part descriptions are plain words written here: have Monroe read them (list in `T` at the top of `rig.js`).
- The word MONROE on the model is set in a plain typeface, not the logo artwork.
- Removed from the home page: the logo curtain and the old hero photo (it is still the D-Series photo further down).

## Showroom (Dec 30, 2026)
- `index.html` is written by `python3 tools/monroe/showroom/page.py live` from `tools/monroe/showroom/page.html`. `page.py preview` writes the same page to `preview/` for checking first. Edit page.html, not the output.
- Section order: lit sign hero, shop walk, four-body accordion, 3D viewer, close-ups, spiral gallery, municipal, company facts, links. Styles `show/show.css`, behaviour `show/show.js`.
- Hero: `show/hero/` pictures come from `tools/monroe/hero.py`; the sign's place in the picture is printed by that script and used in show.css. The dust forms `img/logos/aebi-schmidt-group-color.svg` (read pixel by pixel, never redrawn), then the file itself is shown. Once per visit.
- 3D viewer: `show/viewer3d.js` is bundled by `tools/monroe/showroom/build.sh` from `scene.js` (engine) and `trucks.js` (part names, plain descriptions, how each part moves). Models: `tools/monroe/glb.py` builds real geometry with baked soft shadows from truck.py, `pack.mjs` shrinks them into `show/m/` (base = cab and chassis, shared; d s p t = the body). To add a body: a KIND in truck.py, an entry in trucks.js, a tab in page.html.
- One truck is loaded at a time, nothing is drawn off screen or when nothing moves, and picture sharpness drops by itself on slow devices. Without WebGL the viewer shows `show/still/` pictures of the same models with the same part list.
- Touch: up and down scrolls the page, sideways turns the truck; "Explore in 3D" / "Full screen" gives free turning and pinch.
- Rules that stay: models and hall are illustrations and say so; no sizes, ratings or prices; gallery, accordion and close-up photos are Monroe's own, hotlinked.
