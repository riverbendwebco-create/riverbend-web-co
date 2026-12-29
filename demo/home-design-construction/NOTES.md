**index.html is GENERATED since Dec 28, 2026. Edit `classic.html`, then run `python3 tools/homes/page.py`. See `demo/wausau-homes-preview/NOTES.md`.**

# Home Design & Construction demo

One scroll film of ONE house: open lot, survey stakes, drawn floor plan with dimensions, 3D wireframe, trench and concrete slab, timber frame, wrapped and glazed, nearly finished, finished at golden hour, front door, hall, living room, kitchen, bedroom. Then Projects, The company, Contact.

- Images (img/m_*.webp) are AI concept renders of a single house. Master image from Pollinations flux.2-klein-4b (seed 4217). Construction stages were generated from the master image as the reference so the roofline, windows and materials match. Foundation and excavation shots used flux.1-kontext-pro edits of the framing shot. Interiors use the master as a reference for materials.
- Labeled "AI concept renders for a website demo" on the film and "Concept render, not a completed client project" in Projects. They are never shown as real client work.
- No company facts invented: no team, awards, reviews, address, phone or email.
- The consultation form is a demo and sends nothing.
- Reduced motion shows the same journey as a plain stack of images (html.flat).
- No video was generated: Higgsfield credits are near zero and spending needs the owner's yes. The film is scroll-scrubbed wipes, zooms and a wall sweep between rooms.
- Studio demos named "Home Design & Construction" open this site (redirect in tools/demo_template.js; ?view=classic shows the old template).

## Opening sequence (scene.js)
- `scene.js` draws the survey, floor plan, dimensions, 3D wireframe, trench, slab and timber framing on a canvas. One camera was fitted to the finished-house photo, so the drawing, the framing photo and the finished photos line up. The lot photo is warped onto the house footprint (img/m_lot.webp).
- The drawing lines follow the land and the camera. The timber framing in the drawing crossfades into the framing render, then weather barrier, near-finished and finished renders wipe up on the same camera.
- The plan, room names and dimensions (40'-11" by 31'-8") are illustrative concept numbers, not a real plan.
- Timeline units: survey .95-2.0, plan 1.7-3.1, wireframe 3.1-6.1, trench and slab 5.2-9.3, framing 7.2-9.5, photo stages 9.8-12.5, door 13.3, interiors 15.2-19.

## Exterior assembly (scene.js, section 7)
- About 520 individual 3D pieces (sheathing panels, stone courses, white oak boards, concrete band, window and door frames, glass, roof fascia boards) each have a final position on the house model, a start point outside the frame, a flight arc, a spin and a staggered start. They are projected with the same fitted camera as the drawing, so they land on the framing photo exactly.
- Piece colors are averaged from the finished render at each piece's final spot, so the assembled house matches the render; the render then fades in under the pieces (t 12.0-12.6).
- Fast pieces get short ghost trails (motion blur on moving pieces only), landed pieces get a contact shadow and a thin joint line, a few stones raise a small dust puff.
- Built with a small canvas 3D projector, not Three.js (no package installs in the build sandbox). Scroll-driven and reversible; t 9.8 to 12.1.

## Front door (door.js)
- The door scene is drawn live on a canvas from the entrance render: the real door panel is cut into 30 strips and rotated about its right-hand hinge in perspective, with a moving shadow. The hall render sits behind it and grows more slowly than the doorway (parallax), so the camera passes between door and frame.
- The wall around the opening is drawn with the opening cut out, so the frame and stone piers leave the screen as the camera walks through. Interior starts dim and warms up. At t 16.3 the hall fills the frame exactly and hands off to the interior rooms.
- Timeline: approach 13.3-14.6, door opens 14.35-15.45, through the doorway 14.7-16.35, hall 16.3, rooms 16.65-20.6. Reversible.

## One background (img/m_frame_b.webp, img/m_house_b.webp)
- The lot render is the only backdrop. The framing and finished-house renders are cut out with a mask built from the fitted house model (walls, floor band, roof slab, chimney, soft ground apron) and pasted onto the lot, so sky, hills, trees and grass never change during the build. Originals stay in img/ for the Projects section and piece colors.

## Timber frame assembly (scene.js, section 6b)
- The framing is now built from individual 3D lumber pieces using the same flying system as the exterior (about 500 pieces: bottom and double top plates, studs, king and cripple studs, headers, sills, interior partition studs, floor joists, beams, rafters, ridge and edge boards). Window and door openings come from the house model. Order overlaps in waves, t 7.0 to 8.4; the old procedural framing drawing was removed so the frame is only built once, then the framing render crossfades under the pieces (8.9-9.5).

## Journey list (#jny)
- Ten steps (walk the land, draw the plan, model the home, pour the foundation, frame, close in, stone/wood/glass, roof and trim, step inside, live in it) shown as a list at the top left. The current step is bright with a one-line explanation, finished steps dim, upcoming steps stay faint. On phones only the current step shows. Times are in JNY in site.js.

## Wausau Homes x eXp Realty branding (Dec 23)
- Added without touching scene.js, door.js or the film timeline. New: brand.js (nav shade on scroll, blueprint title block timing, expertise reveal, inquiry tabs), logo files in img/logos/.
- Where: floating nav (Wausau Homes on a warm plate so the blue stays readable), hero line "Real estate and sales" with white eXp logo, blueprint title block during the plan (hidden on phones), "Two areas of expertise. One vision." split (eXp left on charcoal, Wausau right on stone, owner photo slots left empty), contact tabs (Real estate inquiry / Home design and construction inquiry change fields, mark and button), footer with both logos side by side (never combined).
- LOGO FILES ARE STAND-INS: wausau-color.png was cut from a ChatGPT redraw of a screenshot (not Wausau's official art); eXp black, white and color PNGs were cut from screenshot renders. Replace with the official files (eXp: Canva brand kit via the agent login; Wausau: from the owner) keeping the same file names.
- Nothing invented: no names, ownership, phone, email, address or license. The relationship between the two businesses is pending owner confirmation and the footer says so. The house is labeled an AI concept render, not a Wausau Homes project.
- Before launch: owner approval, eXp brand guidelines and the broker's advertising review, and Wausau Homes brand rules.

## Owners and leadership (Dec 23)
- #people section after the two-areas split: Wausau Homes Monroe (Stonefield Custom Homes, LLC) with Nate Lancaster and Todd Seffrood side by side, then Nate alone under the eXp logo with count-up figures (2,000+ transactions, $400M+ career sales, from his company biography, to be confirmed).
- Photos supplied by the owner (Todd: enhanced portrait of a real photo; Nate: a 1122x1402 photo (replaced the earlier 447px one)). Cropped to matching 4:5, img/people/*.webp. No generated faces.
- Titles and Wausau roles are provisional until the owners confirm. Todd has no history listed on purpose. Business facts, license #100701725 and hours were supplied by the owner from the Wausau Homes studio page and are not re-verified here.
- (608) 214-4435 is Nate's number (also the office number in the Jen Krogman demo data).

## Gallery (replaced the old Projects section)
- Section id stays `projects` (nav label now "Gallery"). Markup in index.html, styles at the end of style.css, behavior in gallery.js (reveals, parallax, full-screen viewer with FLIP open/close, arrows, keys, swipe, thumbnails). Old placeholder grid and dialog removed.
- Eight photos supplied by the owner (second set, replaced the first seven), shown as enhanced images of Wausau Homes gallery examples, in img/gallery/ (wausau-N.webp, -t thumbs). Not attributed to any builder, and not to Nate or Todd. Captions only describe what is visible. No addresses, sizes, dates or prices.
- Higher-resolution originals could not be fetched from this environment (images blocked), and Wausau's page gives no license terms for them. Ask Wausau or Nate for originals and permission before launch.
- Photo 7 looks smoother than the others and may be a rendering. Confirm before launch.
- Call to action below the gallery goes to #contact.
- Gallery is now a slideshow (autoplay about 6s, pause button, arrows, swipe, click a side slide to bring it forward, click the centered slide to open the full-screen viewer). Captions sit under each slide. Autoplay is off with reduced motion and while the viewer is open or the pointer is over it.
- Phone layout condensed (max-width 640px): owners shown side by side with bios behind "About ..." toggles (always open on larger screens, script at the end of brand.js), business details as one-line rows, eXp band photo beside the name, tighter About, contact form and spacing. Page is about 3,400px shorter on a 390px phone.

## Animations off setting (Dec 28, 2026)
- `/demo/motion-ok.js` (loaded in the head) plays the film on Riverbend team devices even when the device has animation effects off, and gives other visitors with that setting a "Play the home being built" button over the still version.
