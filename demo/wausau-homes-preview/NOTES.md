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
