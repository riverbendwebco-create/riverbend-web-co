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

## To confirm with the family
Town (logo says Browntown, WI; brief said South Wayne), real website address (branded graphics use `domainLabel` in the manifest), Facebook page URL, phone/email/address, which results are Seffrood-bred, permission to show exhibitors, the two customer congratulation posts (Eighter From Decatur, Wisconsin Valley Fair) are NOT published, banner wording and show dates.
