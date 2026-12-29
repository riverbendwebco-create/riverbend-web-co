# Backwater storefront: rack, hat wall and shared parts

Route: `/demo/backwater/` (noindex). The store as first imported is kept in `tools/backwater_source/` and is what the pages are built from: edit words, prices and stock there. Ordering is off: the bag lives in the shopper's browser and never creates an order.

## How it is built
1. `python3 tools/build_backwater_rack.py` reads `tools/backwater_source/` and `media/products/` and writes `catalog.json`, `about.json`, `shape-*.bin` and `g/` (cutouts of clothing).
2. `python3 tools/build_backwater_site.py` reads the same pages and writes all 136 pages in `demo/backwater/`, plus `js/store.js`.
3. `tools/backwater_renders/` makes the still pictures in `img/` from the same 3D parts and real product photos.

Run 1 then 2 after changing a product. Never hand edit an output. `h/` holds finished hat cutouts that were trimmed by hand once; add new hats there.

## Parts
- `js/shell.js` header, search, saved items, bag, announcements. `js/shop.js` filters, grid, product panel. `js/stage.js`, `garment.js`, `room.js`, `physics.js` the rack. `js/hatwall.js` the hat wall. `js/sound.js` optional sounds, off at first.
- `js/three.min.js` is three.js 0.188.0 (MIT) with only the parts used here.
- `site.css` styles every new page.
- `?flat=1` shows what shoppers get when 3D is not available. Without scripts the original product grid still works.

## Assets still needed
- Photos of 2,000 px or more, or print files. The largest today is 900 px, which limits zoom.
- Full length photos for the 9 garments that are cropped too tightly to hang. They show folded in the grid.
- Photos of the Fishing Club dark tee in white.
- Back and side photos for the hats that only have a front.
- A size chart. Dates or sales numbers, if New Arrivals or Best Sellers are wanted.
- Real customer photos or reviews, if the community section should show any.
- A photo of the real Hat Club box. The current picture is an illustration.
- A real name for the product called "baby 1".
