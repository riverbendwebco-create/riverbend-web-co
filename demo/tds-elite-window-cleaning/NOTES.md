# T&D's Elite Window Cleaning demo (noindex)
- Pages: index.html, quote/, gallery/, gallery/<slug>/ (built by `python3 build.py` from data/projects.json), privacy not included.
- Add a project: edit data/projects.json, add photos to img/gallery/, run `python3 build.py`. Set "illustrative" to false only for real customer photos.
- Add a service town: data/areas.json (confirmed:true). Only Monroe is confirmed.
- Logo (img/logo.svg, logo-light.svg, logo-on-white.svg, favicon.svg, PNG renders) is a PROVISIONAL vector reconstruction traced by eye from the owners' Facebook van photo (text converted to paths from Liberation Serif Bold and Liberation Sans Narrow Bold). It is not the owners' artwork; replace with the original file for production. img/van.webp is the cropped van photo; img/van-cut.webp and wheel-*.webp are a GrabCut cutout of that van (rough edges at roof rack).
- Scene photos are AI-generated concept images (Z-Image Turbo, 2048 px). Hero dirt, haze and grime are drawn live in canvas (js/fx.js) with a generated droplet texture (img/water.webp). The squeegee is a generated green-screen photo keyed to img/squeegee.webp; the clean-glass mask follows its rubber edge (TD.SQX). img/drive.webp is the generated driveway behind the van.
- The quote form never sends anything and never shows a fake success message. No prices anywhere.
- Second pass: SVG logo, photo squeegee, droplet-texture hero, driving van with rotating wheel sprites (scroll driven), window-frame transition between residential and commercial (#gpass), editorial ownership section, glowing window hotspots and live count in the quote builder, magnetic buttons.

## Third pass (Dec 27, 2026)
- Scroll shortened: desktop 22.6 to 16.6 screens, phone 22.0 to 14.8. Pinned travel roughly halved (hero 1.5 to .85, pass 2.2 to .7, residential+frame 3.8 to 2.0, commercial 1.8 to .85, van 1.5 to .65).
- Residential is now a real-time 3D house (js/house3d.js, hand-written WebGL, no libraries): front window, around the corner to a side window, around the back to the patio sliding doors, then a pull-back and a dolly through the glass. Three windows. Stylized procedural model, labeled "Illustrative 3D model". Falls back to house.webp when WebGL or motion is off.
- Removed the frame/hole transitions (#gpass and the hero hole-clip). Hero pushes into its window and blooms to an ice scene; walk exits through the glass in white; commercial enters from white and exits with a squeegee wipe; finale glass wipes clear.
- Finale rebuilt: bright interior (interior.webp), headline, two buttons, logo, ownership lines.
- Quote builder uses a code-drawn elevation model with selectable windows (no photos).
- No new photos were generated (free generator quota exhausted). Still needed from the owner: original logo, real photos, service area, hours.

## Fourth pass (Dec 27, 2026): new hero
- Hero is the approved mockup (img/hero-brand.webp, 2x Lanczos upscale of the 1672x941 source; upscaling adds no real detail). Real links sit over the baked buttons on desktop; phones crop to the logo and use live text and buttons below. Condensation clears from the glass on load (about 2.3 s). Hero is no longer pinned.
- Total scroll now 14.0 screens desktop, 13.0 phone (was 22.6 and 22.0).
- The mockup contains a baked-in em dash in the ownership line. Replace the art if that matters.

## Fifth pass (Dec 27, 2026): six sections
Order: hero, van with ownership intro (plays once on view, not pinned), 3D house walk (two windows, 200vh), Residential and Commercial services, "See the Elite Difference" drag-to-clean comparison (canvas, mouse, touch and arrow keys, labeled illustrative), quote and contact (glass clears once on view). Removed the light sections, the "Let the light back in" scene, the commercial window pane, gallery, area and reviews placeholder sections (gallery pages still exist). Total scroll 7.2 screens (was 14.0 before this pass, 22.6 originally).
Photos per section: hero mockup, van drive.webp, procedural 3D house, house.webp and store.webp (services), hero.webp (comparison), interior.webp (contact).

## Sixth pass (Dec 29, 2026): photoreal walk
- The WebGL house (js/house3d.js, removed) is replaced by one Blender scene rendered with Cycles along one continuous camera path: front of the house, window 1, around the corner, side window 2, around the back, patio door 3, pull back. No cuts, no overlays, no fades.
- Source: `tools/tds/house.py` (house, siding, stone, roof, plants, lawn, trees, light, all procedural, no outside assets), `tools/tds/render.py` (camera path, plates, squeegees), `tools/tds/pack.py` (grade, webp, writes the window geometry into js/walk.js). Rendering both sets takes about 3.5 hours on two cores.
- Files: `img/walk/w` (wide) and `img/walk/t` (tall, for upright phones and tablets). m### = moving frames, p1 to p3 with d, s, c = the same window dirty, soapy and clean. `img/walk/q1..q3.webp` = the squeegees.
- `js/walk.js`: at each window the clean plate is shown only where the blade has been. The blade path is worked out in metres on that window and projected with that shot's camera, so blade and clean edge always match, forward or backward. Windows 1 and 3 use straight pulls, window 2 one unbroken path. If a frame has not loaded the nearest one is shown.
- Raise `V` in js/walk.js and the `?v=` numbers in index.html after changing any frame.
- The property is a 3D scene and is labeled that way. Reduced motion gets a still picture.
- Section joins now melt into each other (mask on .walk and .svc). Page length on a laptop is about 6.7 screens after the seventh pass (7.5 before it) with three windows in place of two.

## Seventh pass (Dec 29, 2026): real materials, the driving van, one section fewer
- "See the Elite Difference" is gone (section, script, styles, menu links on every page). Services now runs straight into Contact.
- House: the stone base is now real brick. Every brick is its own piece cut from a photo scan (color, broken edges, depth), laid in running bond that turns the corners, with recessed mortar and a cast stone ledge under the siding. Siding is overlapping boards with real thickness, a rounded lower edge, butt joints and painted-wood detail from a scan. Shrubs are built from photographed boxwood sprigs, serrated leaves and cypress sprays in uneven shapes. The sky is a photo.
- All scans are CC0 (public domain, commercial use allowed) from ambientCG and Poly Haven; the list is at the top of `tools/tds/scans.py`. They were fetched from the CC0 mirrors at github.com/zuujis-cc0. No scan files ship with the site.
- Van: `tools/tds/van.py` puts the owners' own van photo (`img/van.webp`) on a solid 3D body with separate turning wheels (turn = distance / tyre radius), brakes it to a stop with a small nose dip, and casts its real shadow on a street in front of the same house. `tools/tds/van_pack.py` makes `img/van/w.mp4` and `t.mp4` plus start and end stills. It plays once when the section is on screen. If a phone will not autoplay (low power mode) or motion is reduced, the parked van shows instead.

## Eighth pass (Dec 29, 2026): smooth camera, hero below the header, easier reading
- **Why the walk stuttered.** It showed 57 still pictures one after another, so the camera moved in steps; a canvas bigger than the pictures was copied to the screen every frame under a page-high mask and two blurs; pictures were unpacked while scrolling.
- **Now.** `js/glide.js` (WebGL) moves the camera to any point between two pictures using a small depth map (`img/walk/<w|t>/depth.png`) and the real cameras (in `walk.js`, written by `tools/tds/depth_pack.py`): spline for position, quaternion for rotation. All 114 pictures are used. At a picture's own camera the result is that picture. The cleaning at the windows is the same code, timing and plates as before.
- One clock in `js/home.js`; a section draws only when on screen and changed. The camera follows the scroll with a critically damped spring that behaves the same at 60, 90 and 120 Hz. Scroll length unchanged.
- Pictures stay packed in memory (about 7.5 MB per layout), about 20 are held as textures and reused. No graphics chip or no WebGL: the nearest picture is shown on the plain canvas. A device that is slow gets a softer moving picture only if that really speeds it up.
- While the walk is pinned: no mask, no blur over it.
- **Hero.** The clearing-fog opening is gone; the page is black from the first paint. `img/hero-wide.webp` is the approved picture with its edges carried on (`tools/tds/hero_wide.py`), so the whole picture sits below the header at every size. `--hd` in site.css is the header's height, notch included.
- **Reading.** Body text 17 to 24 px, notes 13 to 15 px, shade sits only behind the words and leaves with them. Contrast was measured on the page at 1440, 1366, 834 and 390 wide, at 12 camera positions: everything is 4.5:1 or better.
- **Rebuild:** `render.py <w|t> <out> <part> <parts> frames`, `depth`, then `pack.py`, `depth_pack.py`.
- **Profiling** (Chrome, no graphics chip, 15 s of scripted scrolling; a real phone or laptop is faster): see the pull request. Not tested on a real iPhone, iPad or Safari.

## Same on every device (Dec 29, 2026, Owen's rule)
Every section, animation and menu link must be there on every device. Backups that keep it so: animated picture when a phone blocks video (`img/van/*-drive.webp`), plain-canvas walk without a graphics chip, the camera restarts if the browser drops it, "Reduce Motion" keeps the whole walk and the cleaning but melts between windows, phone menu (`js/nav.js`), full-height walk on phones whose toolbar hides. Check Chrome and WebKit (`webkit2gtk-driver`) at 320 to 1920 wide before merging.

## Cleaning by hand (Dec 29, 2026)
- Scrolling is the squeegee. `LEN` at the top of js/walk.js gives each camera move and each window its share of scrolling, in hundredths of a screen (23, 82, 20, 82, 19, 70, 14 = 310); `.walk` in site.css must be that sum plus 100. The windows got about 2.9 times what they had, the camera moves are unchanged.
- Inside a window the steps are `WET`, `IN`, `ON`, `OFF`, `OUT`: soap, blade arrives, wiping, blade leaves, clear glass. Blade, clean edge and water all come from one number, so any position looks the same forward or backward and nothing plays by itself.
- Smoothing is about a tenth of a second (stiffer at a window than on the way to it). No library.
- Once the glass is soaped the view holds still and the soapy and clean pictures are kept at screen size and copied, which made cleaning faster than before.

## Link preview (Dec 29, 2026)
`og/share.jpg` (1200x630) is the hero picture, cropped from `img/hero-brand.webp`. Its tags use full addresses, and robots.txt lets link-preview bots read this demo; search engines stay blocked.

## Water pass (Dec 29, 2026)
- **Opening** (`js/intro.js`): the finished hero starts behind wet glass and one squeegee wipes it clear in two pulls, about 3.2 seconds, once per visit. The mask is painted along the same path the blade is drawn on, so they cannot drift apart. WebGL bends the art through the drops; without a graphics chip a 2D version follows the same path. Never blocks a tap, ends at once when the visitor scrolls away, and any failure just shows the hero. The canvas is thrown away afterwards.
- **Hero buttons** are real buttons now, laid where the art had painted ones (`tools/tds/hero_nobuttons.py` takes the painted pair out).
- **Parallax**: a prototype with five flat photo layers was compared with the depth camera against the real renders (9 places, 3 frames apart): 14.6 dB against 16.6 dB, so the depth camera stays. New: out of focus plants beside the camera (`PL` in `js/walk.js`, art from `tools/tds/fore.py`), placed on the ground and seen through the same camera. They are never in front of a window that is being cleaned.
- **Glass between windows** (`water()` in `js/walk.js`, `wave()` in `js/glide.js`, bands on the plain canvas): worked out from the scroll alone, so it stops and reverses. The reflection only samples the inside of the next window's glass, so no frame or wall shows up as a small picture.
- **Liquid buttons** (`js/liquid.js`): every `.btn` and the two hero buttons. One SVG per button, made on first touch, no clock while nobody touches one.
- **Less motion setting** (Windows: Animation effects off, iPhone: Reduce Motion): `<html class="calm">`. The opening, the buttons, the van and the window cleaning still play; only the flight around the house becomes a soft change of view. `?motion=full` turns everything on for that browser and is remembered, `?motion=calm` does the opposite.
- **Cleaning speed** (Dec 29, 2026): each window got 30% more scrolling (`LEN` in `js/walk.js`: 82, 82, 70 became 107, 107, 91, and the `.walk` height in site.css is their new sum, 381). The moves between windows kept their distance.
