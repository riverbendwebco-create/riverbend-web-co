# Wausau Homes: choose a home style (LIVE since Dec 28, 2026, asked for by Owen)

The Studio opens `/demo/home-design-construction/`. That page and `/demo/wausau-homes-preview/` are the same GENERATED page.

- Page: run `python3 tools/homes/page.py`. It reads `demo/home-design-construction/classic.html` (the original page, also the backup) and writes both `index.html` files. Edit `classic.html`, `homes.js`, `homes.css` or `film.js`, never the outputs.
- Roll back: copy `classic.html` over `demo/home-design-construction/index.html`.
- Homes: in `tools/homes`, for each id (farm ranch craft family chalet): `python3 build.py <id>`, then `python render.py <id> 01234 1672 56`, then `python render.py <id> export`. Always in that order. About 13 minutes a home on 2 cores.
- `render.py` needs Blender as a Python package, free: `pip install bpy opencv-python-headless "shapely>=2.1"` (Python 3.13). Working pictures go to `$HOME_RENDERS` (default /tmp/work/r).
- Each build ends on the finished photo (`img/<id>_done.webp`). Modern uses the live demo's own film.
- Empty lots for the two-story and chalet are hand assembled by `handlots.py`. Replace them with proper edited photos when available.
- Not made yet: opening front door and interior rooms for the five new homes.
- All home pictures are AI concept images, not completed Wausau Homes projects.
- noindex and unlisted, but not private: anyone with the link can open it, and this repo is public.

## Materials and movement (Dec 28, 2026)
- `tools/homes/textures.py` cuts lumber, OSB and siding grain out of Owen's two reference photos (`tools/homes/ref/`) and generates concrete, shingle and stone roughness. Writes `img/mat_*.webp`.
- `film.js` draws every piece as a solid with lit faces and thickness. `MOVE` at the top sets how each material travels. Siding is new boards in the wall's own colour (`col`, `bd`, `bx` in the data); stones are drawn one by one; windows, roofing and trim are cut from the finished photo.
- After a home is picked the finished house holds, then only the house dissolves (HOLD and FADE in `homes.js`)..
- Slow devices switch to `film.lite` on their own. If a device cannot run the build at all it shows the finished home (`still()`).
- The Modern film (`demo/home-design-construction/scene.js`) uses the same lumber photo.

## Photoreal stages (Dec 29, 2026)
- `render.py` turns the photo measurements into real 3D (walls, studs, headers, trusses, joists, inside walls, sheathing, battens, single stones, slab, graded earth), puts Blender's camera where the photo's camera was, and renders empty land, foundation, frame, sheathing and siding with sunlight, bounced light and shadows on the ground.
- `export` writes `img/<id>_s1..s4.webp` (the stages) and `img/<id>_m1..m4.png` (which piece owns which pixel). `film.js` flies each piece in as a solid, then hands over to its own pixels of the render, so a finished stage is exactly the render. Shade far from any piece deepens slowly over the stage.
- Per home settings in `<id>.py`: `d` = depth of a surface in metres at a picture point, `light` = sun, `paint`, `storey`, `up` = upper floor area, `gables` = trusses behind a gable, `noback`/`noosb`/`nolum` = leave a hidden piece out.
- Windows, roofing and trim are still cut from the finished photo. The old drawn-material path in `film.js` only runs for data without `cells`.
- These are illustrations, not engineered plans.
- Rollback: the version before this is commit 72c4765 on main.

## Entering and leaving the photo (Dec 29, 2026)
- `enter()` in `homes.js`: one copy of the stage is laid over the picked photo and seen through a window the size of its tile; window and scene grow together (GROW), and the house dissolves over the last part (LAP, GONE). Works for all six homes, no library.
- `img/<id>_tall.webp` (from `tools/homes/tall.py`) is the sky and lawn beyond the photo on upright screens.
- The build ends on the whole finished home (TOTAL 13). No zoom to the door. The page then scrolls on. In the Modern film the walk inside is only added by its "Walk inside" button (`walk()` in `site.js`).

## Picker fits one screen (Dec 29, 2026)
- All six homes are always visible with nothing to scroll: three across on wide screens, two across and three down on upright ones. Phones show the photo and name only, so the home is not covered by text. Checked from 320 px phones to ultrawide monitors.

## Photo accordion (Dec 30, 2026)
- Every tile is a window onto a photo that is always the size of the open tile, so opening one shows more of the house and never stretches it. Computers: pointing opens a home, a click picks it. Touch: the first tap opens it, the second tap (or "Build this home") picks it. Keyboard focus opens it too. Upright screens show six strips with one open. Code: "the photo accordion" in `homes.js`.
- The picked photo still grows from exactly where it is into the building stage, for all six homes.

## Walking in (Dec 30, 2026)
- New section `#walkin` after the film. The finished home stays whole on screen and scrolls away by itself first; only then does the walk start. There is still no automatic zoom to the door.
- `walkin.js` is one camera and a stack of pictures by distance: plants, porch posts and beam, planters, the wall with its doorway cut open, the door leaves on their hinges, things near the door inside, the room. Each grows by d / (d - c). Plain CSS transforms, no WebGL. "Interiors" and "Walk inside" both go here.
- Front entries: made with FLUX Kontext (free Hugging Face space) from crops of each home's own finished photo (`tools/homes/ref/door_*.jpg`), so the door, posts and stone match. `tools/homes/entry.py` cuts the layers and fills in what was behind them.
- Rooms: `tools/homes/inside.py`, an original 3D great room dressed five ways (shiplap and black steel, timber beams, Craftsman trim, painted trim, pine and stone), with that home's own lot photo outside the windows. Modern keeps its existing hall picture.
- To redo one: `python inside.py OUT <id>` then `python entry.py SRC OUT <id>` then `page.py`.
- All of it is illustrative and labeled on screen. Not a real home, not a floor plan.
