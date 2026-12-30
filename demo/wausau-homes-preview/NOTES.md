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

## Walking in (rebuilt Dec 30, 2026: six 3D front entrances)
- Section `#walkin` after the film. The finished home stays whole on screen and scrolls away by itself first; only then does the walk start. No automatic zoom, and the finished photo is never enlarged.
- Why it was rebuilt: the first version cut its layers from 1168 px pictures, so a door leaf was only about 150 to 270 px wide and went blurry when it filled the screen.
- `tools/homes/kit.py` (timber, siding, stone laid piece by piece, doors with stiles, rails, glass and hardware, plants) and `tools/homes/entrance.py` (one function per home, matched to its finished photo; the photo wins over any mockup). The rooms come from `inside.py` with photographed materials.
- Doors: farm and ranch have black double doors, craft a single oak door with three lites and a transom, family a black door with one side window, chalet a honey wood door with one window, modern black-framed glass double doors.
- `entrance.py` renders each layer (wall, posts and gable, planters, shrubs, front plants, each door leaf, room, things near the door) from several spots along the walk, each at its own full size. `entrance_pack.py` cuts them to p (upright phones), l (wide screens) and t (tablets), and writes `data/in_<id>.json`.
- `walkin.js` is a small WebGL2 viewer, no library. The pictures are projected onto the real shapes they show, one camera walks through, and every surface uses the closest picture of it. The door leaves are real slabs turning on their hinges. Only the picked home's pictures load.
- Devices: slow ones get a lighter picture while moving and a sharp one at rest. No WebGL2: two stills (`img/in/<id>/still_a|b.webp`). Animations off: the porch with a "Step inside" button.
- To redo one: get the files in `tools/homes/entrance_assets.txt` (Poly Haven, CC0, copies at github.com/zuujis-cc0) into HOME_ASSETS, then `python entrance.py <id> OUT all 100 13`, `python3 entrance_pack.py OUT <id>`, `python3 page.py`. About 40 minutes a home on 2 cores, one at a time (each needs 4 GB of memory). `entrance.py <id> OUT test 36 9` is a 40 second preview.
- All of it is illustrative and labeled on screen. Not a real home, not a floor plan.
