# Seffrood's Show Pigs demo (private, noindex)

Link: https://riverbendwebco.com/demo/seffroods-show-pigs/  (Studio demos named "Seffrood..." redirect here.)

## Content source
One file: `data/gallery.json` (site settings, collections, entries). Pages, branded graphics and link previews are generated from it by `python3 tools/seffrood/seffrood.py build`. Never hand-edit generated pages (`index.html`, `g/`, `c/`, `gallery/`, `pigs/`, `results/`, `about/`, `contact/`, `media/`).
The homepage "Latest from Seffrood's" reads the manifest in the browser: newest `publishedAt`, unless `site.featuredId` is set.

## Future uploads (Owen, tell Claude in plain words)
- "Add these photos to Past Pigs 2024." -> `seffrood.py add FILES --category past-pig --collection past-pigs-2024 --historical --captured "Posted on Facebook ..."`
- "Add this video to Farm Updates and feature it." -> `add VIDEO --category farm-update --title "..." --feature`
- "Add these three photos as one upcoming pig announcement." -> `add A B C --group --category upcoming-pig --title "..." --description "..."`
- "Move this pig to Sold." -> `seffrood.py move ID --status sold` (the permalink never changes)
- `feature ID`, `unfeature`, `hide ID`, `unhide ID`, `validate`.
Then commit and push; Render deploys. `add` validates formats, skips exact duplicates (SHA-256), keeps the original untouched in `content/originals/`, makes web webp, video MP4 + poster, branded landscape / 4:5 / 1200x630 link graphics, caption templates, the permanent page `g/<id>/` with its own Open Graph tags, and rebuilds everything. Pillow + ffmpeg only, no paid services, no secrets.
Rollback: `git revert` the upload commit (content is never deleted; `hide` removes it from the site).

## Rules kept
- Availability is shown only when an entry has category `available-pig` and status `available`. The 12 2024 pigs are `past-pig`, not for sale. No names, breeds, genetics, prices, ID numbers or awards were invented.
- Facebook sharing uses only the supported share URL. The site cannot prefill a caption or attach media: it copies the caption, offers branded downloads/ZIP, and uses the Web Share API with files where the device supports it.
- Pig photos: the Facebook viewer text at the bottom left was replaced with floor texture cloned from the same photo (animals and the photographer's round watermark untouched; scripts `tools/seffrood/clean_pigs.py`, `clean_results.py`). Originals are in `content/originals/`.

## Verified contact info (from the owner brief, Dec 23, 2026)
John Seffrood, (608) 482-0912, W9301 Coon Creek Rd, Browntown, WI 53522, facebook.com/seffroodsshowpigs. Email is intentionally blank ("coming soon") until the owner sends the address; then add a mailto link in `contact_block()` in `tools/seffrood/seffrood.py` and rebuild.
The contact section uses click-to-call, directions and Facebook. There is no form because no email or backend is connected, so nothing pretends to send.

## To confirm
Real website address (branded graphics use `domainLabel` in the manifest; the demo URL is used until launch), banner wording and show dates for results, and permission to show exhibitors named in the supplied result graphics.

## Cinematic 3D hero (Dec 23, 2026)
- `hero3d.js` (Three.js r160 from `vendor/`, MIT) builds a real 3D show arena: fence rails, trusses, fixtures with light cones, banners, procedural shavings floor, haze. Camera = intro timeline (about 3.5s) plus scroll, ending on the newest published gallery entry hung as a lit board, then the Latest section.
- The logo is the ORIGINAL artwork: `tools/seffrood/trace_logo.py` traces `img/logo.png` into `img/logo-shapes.json`, which is extruded into geometry; the original PNG is the front face, so straight-on it matches the logo. Re-run the trace only if `logo.png` changes.
- Every device gets the entrance (Dec 28, 2026). Live 3D runs only when a real graphics chip keeps up (timed on load); otherwise `framesHero` in `site.js` plays the same scene from pre-drawn frames in `img/hero/` (w = wide, t = tall; i = intro at 20 fps, s = scroll). Re-render those frames if `hero3d.js` changes. The intro clock advances only while frames are shown, so slow loading cannot skip it. Reduced motion gets a lights-up fade with no camera movement plus a "Play the entrance" button. The still hero is only for when neither can load. Test links: `?hero=3d`, `?hero=frames`, `?hero=static`.
- Arena image generation (Higgsfield) was not used: the account had too few credits. Nothing was purchased.

## Show ring panels and lighting (Dec 29, 2026)
- The thick bar on the floor was a pink light strip plus one 37 m rail that ran past the last post. The ring is now built from separate 3 m livestock panels (rounded tube frame, rails cut to the frame, middle upright, feet, hinge pins) and is closed at the far end. A slim light tube sits under each panel and is shorter than the panel. There is no swinging gate in the scene.
- Eight yoke-mounted floodlights hang from two rails and aim at the banners; each spotlight starts at its own lens. Four round lights hang over the ring. Fake light cones are gone. Shadows are drawn once, not every frame.
- Banner art keeps its own black, pink and white (cloth is not tone mapped). Do not raise its light until the pink goes pale.
- After any change to hero3d.js, draw img/hero again (`?hero=3d`, `SFPHero.seek(t,s,w,h)`: i = t from 0 to 3.6 in steps of .05, s = t 3.6 with scroll 0 to 1 in steps of .025; w 1280x720, t 640x1280, webp quality 48) and raise assetV in data/gallery.json, then run `python3 tools/seffrood/seffrood.py build`.

## Spiral and particle logo (Dec 30, 2026)
- **Particle logo** (hero3d.js, `flake`): about 17,000 metal flakes (7,000 on phones) lift out of the shavings and settle on the logo while the visitor walks in, then the original `img/logo.png` takes over exactly on top of them. Each flake's place and color is one real pixel of that file. It plays by itself inside the existing entrance and adds no scrolling. `img/hero/*-i*.webp` were rendered again with it.
- **Championship spiral** (site.js, `spiral`, home page only): every entry with category `show-result` hangs on a spiral rail that turns with the scroll. New results added with the tool join it by themselves. Titles come from data/gallery.json, nothing is typed in. Choosing the photo in front opens the normal viewer (Share, Select, Save, Copy Link) and closing goes back to the same place. Arrows, dots, arrow keys and "See all results" are there so nobody has to scroll through all of it. Less motion setting: the old slideshow.
- `media/web/<id>-full.webp` (`"full": true` in the media entry) is the sharpest version we have of each result photo. Several are only 800 to 1,275 pixels wide: ask the farm for the original files.
