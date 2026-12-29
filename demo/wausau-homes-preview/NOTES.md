# Wausau Homes: choose a home style (LIVE since Dec 28, 2026, asked for by Owen)

The Studio opens `/demo/home-design-construction/`. That page and `/demo/wausau-homes-preview/` are the same GENERATED page.

- Page: run `python3 tools/homes/page.py`. It reads `demo/home-design-construction/classic.html` (the original page, also the backup) and writes both `index.html` files. Edit `classic.html`, `homes.js`, `homes.css` or `film.js`, never the outputs.
- Roll back: copy `classic.html` over `demo/home-design-construction/index.html`.
- Homes: `cd tools/homes && python3 build.py farm ranch craft family chalet` writes `img/<id>_lot.webp` and `data/<id>.json` from the measured files `<id>.py`.
- Each build ends on the finished photo (`img/<id>_done.webp`). Modern uses the live demo's own film.
- Empty lots for the two-story and chalet are hand assembled by `handlots.py`. Replace them with proper edited photos when available.
- Not made yet: opening front door and interior rooms for the five new homes.
- All home pictures are AI concept images, not completed Wausau Homes projects.
- noindex and unlisted, but not private: anyone with the link can open it, and this repo is public.

## Materials and movement (Dec 28, 2026)
- `tools/homes/textures.py` cuts lumber, OSB and siding grain out of Owen's two reference photos (`tools/homes/ref/`) and generates concrete, shingle and stone roughness. Writes `img/mat_*.webp`.
- `film.js` draws every piece as a solid with lit faces and thickness. `MOVE` at the top sets how each material travels. Siding is new boards in the wall's own colour (`col`, `bd`, `bx` in the data); stones are drawn one by one; windows, roofing and trim are cut from the finished photo.
- After a home is picked the finished house holds, then only the house dissolves (HOLD and FADE in `homes.js`). Scrolling back still takes the build apart.
- Slow devices switch to `film.lite` on their own. If a device cannot run the build at all it shows the finished home (`still()`).
- The Modern film (`demo/home-design-construction/scene.js`) uses the same lumber photo.
