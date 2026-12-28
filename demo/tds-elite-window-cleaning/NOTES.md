# T&D's Elite Window Cleaning demo (noindex)
- Pages: index.html, quote/, gallery/, gallery/<slug>/ (built by `python3 build.py` from data/projects.json), privacy not included.
- Add a project: edit data/projects.json, add photos to img/gallery/, run `python3 build.py`. Set "illustrative" to false only for real customer photos.
- Add a service town: data/areas.json (confirmed:true). Only Monroe is confirmed.
- Logo and van photo are real pixels extracted from the owners' Facebook announcement (img/logo*.png, img/van.webp); no vector redraw. Get the original logo file from the owners for production.
- Scene photos are AI-generated concept images (Z-Image Turbo, 2048 px). Hero dirt, droplets and squeegee are drawn live in canvas (js/fx.js), not photos.
- The quote form never sends anything and never shows a fake success message. No prices anywhere.
