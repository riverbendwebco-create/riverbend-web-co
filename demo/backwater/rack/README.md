# Backwater storefront: rack, hat wall and shared parts

Route: `/demo/backwater/` (noindex). The store as first imported is kept in `tools/backwater_source/` and is what the pages are built from: edit words, prices and stock there. The bag lives in the shopper's browser; `checkout/` (`js/checkout.js`) takes payment through Square, in test mode until an owner goes live at /store-orders/ (see CLAUDE.md).

## How it is built
1. `python3 tools/build_backwater_rack.py` reads `tools/backwater_source/` and `media/products/` and writes `catalog.json`, `about.json`, `cut/v2/` (garment cutouts), `shape/v3/` (one mesh per garment outline) and `h/v2/` (hat cutouts). Only what is missing is made; delete `cut/v2/made.json`, `shape/v2/shapes.json` or `h/v2/hats.json` to make that part again.
2. `node tools/backwater_renders/render.js` makes the collection pictures in `img/` (and the three earlier hero displays, `hero-1` to `hero-3`, no longer shown).
   `python3 tools/backwater_home.py` cuts the homepage section photos out of the designs in `tools/backwater_home/`.
   `python3 tools/backwater_hero.py` makes the homepage hero from Ray's design in `tools/backwater_hero/source.png`: it takes the painted-in words out (they are real text on the page) and adds sky on top for upright screens. Upright phones and tablets use their own photo, `hero-river-phone-v5.webp`: same hat and dock, with the river, bluffs and sunset behind them enlarged and raised so they sit behind the words; the upright block in `site.css` keeps the hero near 80% of the screen. The gold flag in the label comes from `python3 tools/backwater_flag.py`.
3. `python3 tools/build_backwater_site.py` writes all 136 pages in `demo/backwater/`, plus `js/store.js`.

Never hand edit an output. `media/` holds the original photos and is only read.

## Fixing one photo by hand
- Garments: `tools/backwater_overrides/overrides.json` (openings to clear, areas to keep or drop, hanger width) and `necks.json` (neck openings). Then delete that photo from `made.json` and run step 1.
- Hats: repaint `tools/backwater_overrides/hats/<name>.png` (white is hat), delete that hat from `hats.json`, run step 1.
- Check it: `python3 tools/backwater_check/make.py /tmp/check` makes a page with the original, the cutout and the rendered result of every product and color side by side.
- When a corrected set replaces pictures that are already live, raise VERSION in the tool so browsers fetch the new files.

## Adding a hat
Put its photos in `media/products/` as `<name>-1_2048.jpg` and so on, its outlines (white is hat) in `tools/backwater_overrides/hats/` under the same names, add it to `HATS_NEW` in `tools/backwater_new_hats.py` and `HATS` in `tools/build_backwater_rack.py`, give it a short name in `HATS1` in `js/shop.js`, then run `python3 tools/backwater_new_hats.py` and step 3. Prices come from Ray.

Last step for new photos: from `tools/`, run `python3 backwater_zoom.py <Real-ESRGAN x4 v3 .onnx>`. It makes the double-size `-x.webp` files used for zooming in. A hat without one still opens and zooms on its normal photo.

## Parts
- `js/showroom.js` the homepage showroom with its department tabs.
- `js/shell.js` header, search, saved items, bag, announcements. `js/shop.js` filters, grid, product panel. `js/stage.js`, `garment.js`, `room.js`, `physics.js` the rack. `js/hatwall.js` the hat wall. `js/sound.js` optional sounds, off at first.
- `js/three.min.js` is three.js 0.188.0 (MIT) with only the parts used here.
- `site.css` styles every new page.
- `?flat=1` shows what shoppers get when 3D is not available. Without scripts the original product grid still works.

## Assets still needed
- Photos of 2,000 px or more, or print files. The largest today is 900 px, which limits zoom.
- Full length photos for the garments that are cropped too tightly to hang (North Face men's jacket, crop hoodies, shorts, both sweatpants, baby piece). They show as photos in the grid.
- The tops of both hoodies (SS4500 and 1567), front and back. The photos cut the hood off, so `crown()` in tools/backwater_shapes.py closes it with a low rounded top made from the same cloth.
- Photos of the Show Me Your Rack sweatshirt in White and Grey Heather. The store uses its orange photo for all three.
- Photos of the Fishing Club dark tee in white.
- Back and side photos for the hats that only have a front.
- A size chart. Dates or sales numbers, if New Arrivals or Best Sellers are wanted.
- Real customer photos or reviews, if the community section should show any.
- A photo of the real Hat Club box. The current picture is an illustration.
- A real name for the product called "baby 1".

Hats page: built from Ray's picture (cream page, tabs, grid first, Hat Wall as the other view) in `js/shop.js` (`card`, `HATS1` short names) and the last block of `site.css`. The tan backdrop comes from `python3 tools/backwater_backdrop.py`; every hat is its real cutout on top of it.

Hat Club page: `CLUB` in `tools/build_backwater_site.py` and the `.hclub` block of `site.css`, from Ray's picture (`tools/backwater_home/club.png`). The price comes from the catalog.

Brand Your Gear page (`pages/hats-for-companies`): `GEAR` in `tools/build_backwater_site.py`, `js/gear.js` (prices and discounts at the top) and the `.gear` block of `site.css`, from Ray's picture (`tools/backwater_home/gear.png`).

Our Story page: the words and layout are in `tools/backwater_story_page.py` (Ray's text, Dec 30, 2026, In Loving Memory first); its look is the `.story3` block (matched to the nine pictures in `tools/backwater_story_art/`; photos are cut out by `tools/backwater_story_photos.py`) at the end of `site.css`. No birth year is shown until Ray gives one.

Clothing pages are grid only since Dec 29, 2026, at Ray's request. The 3D rack files are kept but not loaded; `RACK` at the top of `js/shop.js` turns it back on. The hats page keeps its Hat Wall.

Clothing tiles: built from Ray's picture (`tools/backwater_clothes/design.png`) by `tile` in `js/shop.js` (short names and order in `TEES1`) and the `.k-rack` block of `site.css`. `python3 tools/backwater_clothes.py` makes the folded tee pictures in `t/v1/` (the shirt from the picture, each product's own artwork and color from the store photos) and the slate. Run it after adding a tee or a color. Product pages keep the real photos.
