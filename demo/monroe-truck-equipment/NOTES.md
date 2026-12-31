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

## Walk the floor: the build (Dec 30, 2026)
- One service truck goes together piece by piece as the page scrolls, the shop door opens and the truck drives out. Scrolling back runs it backwards. Everything is a function of one number, 0 to 1: `tools/monroe/showroom/floor.js` (class Floor, bundled into `show/viewer3d.js` by `build.sh`). The page side is in `show/show.js`, styles `.wf` in `show/show.css`.
- The truck is the same model file as the Service body in the 3D viewer (`tools/monroe/service.py`, `glb.py`). `parts.js` shares the pieces between both.
- The hall is an original Blender scene (`tools/monroe/floor.py`), rendered with the door shut plus a daylight layer, packed by `floorpack.py` into `show/floor/` and laid back onto simple 3D copies of its walls and posts. It is not a Monroe facility and the page says so.
- Without WebGL, or with reduced motion, the section shows six still pictures from `show/build/` instead.
- Do not reuse the class name `fl` for a section: the footer links use it, and that clash once made the footer thousands of pixels tall.
- Gallery: 20 photos linked from Monroe and Aebi Schmidt's own websites. Ask Monroe before using them on a real site. Left out: a crane truck photo with Altec markings, and photos with no official source found.
- The trucks are an original model of a generic one ton chassis cab with four bodies, shaped after photographs of ordinary work trucks. No maker's design or badge is copied. `tools/monroe/truck.py` starts it, `cab.py` makes the wheels, frame, engine, cab and front end, `kit.py` the shared latches, hinges and lamps, `service.py` the service body.
- Rebuild: `glb.py OUT base|d|s|p|t` (bakes soft shadow, about 4 minutes each), then `showroom/pack.mjs IN OUT`, copy to `show/m/`, then `showroom/build.sh`. `NAME.glb` is what you see on every device, `NAME-l.glb` is a light stand-in used only for shadows, reflections and tapping.
- Paint, powder coat, rubber, glass and the raised tire lettering are made in code in `showroom/scene.js` (`paints`). No outside picture files.

## Showroom (Dec 30, 2026)
- `index.html` is written by `python3 tools/monroe/showroom/page.py live` from `tools/monroe/showroom/page.html`. `page.py preview` writes the same page to `preview/` for checking first. Edit page.html, not the output.
- Section order: lit sign hero, walk the floor build, four-body accordion, 3D viewer, close-ups, spiral gallery, municipal, company facts, links. Styles `show/show.css`, behaviour `show/show.js`.
- Hero: `show/hero/` pictures come from `tools/monroe/hero.py`; the sign's place in the picture is printed by that script and used in show.css. The dust forms `img/logos/aebi-schmidt-group-color.svg` (read pixel by pixel, never redrawn), then the file itself is shown. Once per visit.
- 3D viewer: `show/viewer3d.js` is bundled by `tools/monroe/showroom/build.sh` from `scene.js` (engine) and `trucks.js` (part names, plain descriptions, how each part moves). Models: `tools/monroe/glb.py` builds real geometry with baked soft shadows from truck.py, `pack.mjs` shrinks them into `show/m/` (base = cab and chassis, shared; d s p t = the body). To add a body: a KIND in truck.py, an entry in trucks.js, a tab in page.html.
- One truck is loaded at a time, nothing is drawn off screen or when nothing moves, and picture sharpness drops by itself on slow devices (class Pace in `smooth.js`) and comes back when things stop. The 3D waits until the hero logo has finished, then loads in short turns (`breathe`, `warm` in `smooth.js`): keep it that way or the page freezes on open. Materials share shader programs through uniforms: a new material should reuse one. Without WebGL, or where the processor would have to draw it alone (no graphics chip), the viewer shows `show/still/` pictures of the same models with the same part list.
- Touch: up and down scrolls the page, sideways turns the truck; "Explore in 3D" / "Full screen" gives free turning and pinch.
- Rules that stay: models and hall are illustrations and say so; no sizes, ratings or prices; gallery, accordion and close-up photos are Monroe's own, hotlinked.
