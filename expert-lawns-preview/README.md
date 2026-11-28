# Expert Lawns: premium redesign preview

Standalone preview at `/expert-lawns-preview/` (noindex). It does not touch the live Studio demo
(`/demo/?d=expert-lawns-f567e`, the `elawn()` layout in `tools/demo_template.js`).

## Approach
Image-driven, not a 3D scene. The earlier procedural three.js landscape was removed.

- `img/photo/hero-{win,spr,sum,fal}.webp`: four AI-generated photographs of one sample commercial property (one generated, three edited from it, so the camera and composition match). `-m` files are the smaller phone versions.
- `hero.js`: raw WebGL, no libraries. Lifts the photo into 2.5D with `img/photo/depth.webp` (hand-built depth map): mouse parallax where near layers (trees, lawn) move more than far layers (building, sky), wind in the foliage and grass, slow sky drift, and a noise dissolve between season photos driven by the month slider. A 2D canvas adds weather particles (snow, rain, falling leaves, dust in the light). If WebGL is missing, the same photo shows with CSS parallax and the particles still run.
- `img/photo/svc-*.webp`: service card photos, cropped from the same generated photos (weed control is its own generated photo).
- `img/photo/cmp-*.webp`: the same view in each season for the draggable comparison.
- `index.html`, `style.css`, `app.js`: page, live National Weather Service dashboard, season dock, services, bid builder (opens the customer's own messaging app), trust section with an owner checklist.

## Honest limits
- All imagery is illustrative and AI-generated. It is not Expert Lawns' work and says so on the page.
- Source plates are 1360x768, upscaled 1.5x for the hero. A 4K regeneration (or real photography) would be sharper on large screens.
- Maintenance before/after pairs (overgrown to mowed, weedy to healthy, snowed-in to plowed) still need their "after" images; the image account ran out of credits. Two "before" photos were generated but are not used yet.
- No cinematic video yet.

## Before this replaces the live demo
Hours, service area, owner name and years in business are intentionally not shown. See the owner checklist on the page.
