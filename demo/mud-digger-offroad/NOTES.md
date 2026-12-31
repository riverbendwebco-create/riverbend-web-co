# Mud Digger Off-Road Suspensions, website demo (Riverbend Web Co.)

Demo for the owners to look at. Not the official site (muddiggeroffroad.com). noindex. Reached from the Studio entry whose name starts with "Mud Digger".

## Build it
Pages are GENERATED: `python3 tools/muddigger/site.py`. Edit that file, `css/`, `js/`, never the html. Bump `VER` in site.py when css, js or 3D files change.
- `js/site.js` page behavior, `js/shop.js` store and cart, `js/rooms.js` 3D rooms and the truck builder, `js/options.js` every truck, lift, wheel and fitment rule. A new wheel or lift is a line in options.js.
- 3D engine: `tools/muddigger/web/` (`bash build.sh` writes `s/rig3d.js`). Needs three, esbuild and meshoptimizer in NM.
- 3D truck, parts and wheels: our own Blender models in `rig.py`, `body.py`, `wheels.py`. `export.py` then `pack.mjs` make `s/m/*.glb`. The shop: `shop.py bake`, `shoppack.py`, `shoppack.mjs`.
- Opening film: `hero.py` (Cycles frames) then `film.sh`. Before and after pictures, tire and traction bar: `stills.py`. Mud: `mud.py`.
- Store list: `data.py`, from public product pages saved on Dec 30, 2026.

## The five trucks (upgrade of Dec 31, 2026)
- One file per truck: `s/m/b-ford|ram|chevy|gmc|toyota.glb` (plus a light `-l` copy and a shade picture). Only the one on the floor is loaded, plus the last three. Shapes come from `tools/muddigger/trucks.py` (proportions, wheel openings, pressed lines, hood) and the faces, bumpers and lamps in `body.py`.
- They are our own designs. No badge, no copy of a maker's grille or lamp, no model year is claimed. No free commercially licensed model of the real trucks was found; good ones are paid (CGTrader, TurboSquid, RenderHub). To use bought models later: export them with the same part names (`body__paint`, `grS__`, `grN__`, `bumpS__`, `flare__`, `marks__`, `banner__`, `shaft__`) and drop them in as `b-<truck>.glb`.
- `web/rig.js` TRUCKS holds what the engine must know per truck: file, how far back the rear axle sits, size. `js/options.js` BODY says which truck stands in for which make. `hw` on a lift says which shock hardware each kit level shows.
- Rules for what cannot go together: FITS in options.js (a 40 inch tire needs a taller lift, and does not go on the Toyota).
- Mesh grille, wheel styles and the look of each kit level are concept parts. Wheel, tire and bumper clearance always says the shop confirms it.

## Speed
- The 3D waits until the opening film is over (or someone scrolls on). Programs are built one at a time and both rooms share them (34 instead of 53).
- Everything on a truck that never moves by itself is one part. Shadows, reflections and taps use one light copy with one material.
- Nothing is drawn while nothing moves. `web/pace.js` lowers the picture only when most frames are late, not because of one freeze.
- Measured on a Windows laptop with AMD Radeon 740M, see the table in the pull request. Phones were tested as emulation only.

## The opening
`hero.py` with CLEAN=1 renders the truck alone with depth, `mudfilm.py` throws the mud (clumps, sheets, drops, mist from the four tires), `film.sh` makes the film. `js/mud.js` is the live part: it carries mud from the tires into the logo and washes it off. Without a graphics chip the logo simply fades in.

## What is real
Logo, seven truck photos, crew photo, service photos, history, services, prices, availability, fitment years, address, phone, email. All from muddiggeroffroad.com. Google rating (5.0, 151 reviews) and hours from the Google listing on Dec 30, 2026. Product photos load from the shop's own Wix account.

## What is an illustration
The five 3D trucks (our own designs), the 3D wheel styles, the shop, the opening film, before and after, the traction bar drawing. All labeled on the page where someone could take them for the real thing. The trail and yard backgrounds are free AI pictures (Z-Image Turbo).

## Ask the owners
- Permission to use the photos (several service photos on their site look like supplier photos: King, Hostile, Iron Cross, MagnaFlow, a purple F-150 with Texas plates).
- Hours: Google says 8:30 to 5:30, their product pages say 9:00 to 7:00. The demo shows Google's.
- Which trucks and lifts they want in the builder, and any real before and after photos.

## Needs approval before it can go live
Real checkout (their store is on Wix, so either link to it or move the catalog), quote form delivery (email or CRM), photo uploads, search indexing, reviews feed.
`carry()` in site.js is the one place builder, gallery and store hand a request to the form. `quote()` ends in a demo message where a real send would go.

## Licenses
three.js MIT, meshoptimizer MIT, Anton and Barlow (OFL), Poly Haven textures and light (CC0).
