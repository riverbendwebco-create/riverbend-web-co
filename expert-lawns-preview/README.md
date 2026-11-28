# Expert Lawns: premium redesign preview

Standalone preview at `/expert-lawns-preview/` (noindex). It does not touch the live Studio demo
(`/demo/?d=expert-lawns-f567e`, the `elawn()` layout in `tools/demo_template.js`).

## What is here
- `index.html`, `style.css`, `app.js`: the page, weather (National Weather Service), season dock, services, before/after, bid builder (text message), trust section.
- `scene.js`: the 3D scene (three.js r170, vendored in `vendor/`, MIT licence in `vendor/three.LICENSE`). One commercial property with seasonal materials, weather particles, a riding mower and a plow truck. Everything is procedural: no external models or textures.
- `img/*.webp`: stills rendered from the same scene (hero posters, service cards, before/after pairs). They double as the no-WebGL fallback.

## Regenerate the stills
1. Serve the repo root (for example `python -m http.server 8123`).
2. Open `/tools/elp_shot.html?shot=hero-sum&w=1600&h=900`. Shots are defined in that file.
3. Capture with headless Chrome, for example `chrome --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --window-size=1600,900 --virtual-time-budget=30000 --screenshot=out.png "<url>"`, then convert to WebP.

## Before this replaces the live demo
- The "Why" section only restates what public listings say. The owner checklist in the page lists what must be confirmed.
- The before/after images are illustrative renderings, labelled as such. Swap in real project photos when the owner has them.
- Hours, service area, owner name and years in business are intentionally not shown.
