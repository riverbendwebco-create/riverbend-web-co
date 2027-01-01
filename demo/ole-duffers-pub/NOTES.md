# Old Duffer's Pub (Ole Duffer's Pub), Verona, WI
Live at /demo/ole-duffers-pub/. noindex. Built Jan 1, 2027 for Owen. Studio names that start with Ole, Old or Ol' Duffer open it (tools/demo_template.js).

## Change things without touching code
- data/events.json: pub nights. They appear and leave by themselves, Wisconsin time, past midnight included.
- data/gallery.json: photos. Put NAME.webp and a small NAME-s.webp (760 wide) in i/. An entry with no picture shows a saved spot.
- data/menu.json: real drink list. Nothing shows until published is true.
- data/schedule.json: checked team schedules. They show when the live feed is quiet and decide which games the live feed is asked about. Refresh about once a month, and when a TBD time is set.

## Scoreboard
- js/scores.js reads data/schedule.json, then asks FEED (one adapter object in that file) only about games that are on, just ended or start within 30 hours. About once a minute while a game is on and the board is on screen, every 20 minutes otherwise, and the answer is kept in the visitor's browser. Tests: tools/duffers/scores_test.js (needs Playwright and a local server on 8767).
- At launch move the adapter to the server so one answer serves everybody and the key stays private.
- Feed: TheSportsDB with its public free key. Their terms (Dec 14, 2026) allow that key for developing and testing. A paid, launched site needs either their paid plan or another source. BALLDONTLIE's terms allow commercial use and it has a free account tier (needs a key, 5 requests a minute, check which leagues and live data the free tier really covers). CollegeFootballData also allows commercial use with a free key. ESPN's hidden feed is not licensed for this. To switch, replace FEED and keep the new key on the server, never in this folder.
- Free scores can run a few minutes behind. No team logos are used: names and colors only.

## Where the pictures come from
- Owner's own Facebook pictures, sent by Owen: the barrel sign (Feb 16, 2026) and the building (May 16, 2019). The phone's screen text was removed. Ask the owner before launch.
- Evening building: tools/duffers/building.py changes only light and sky on that same photo. Sky: Poly Haven belfast_sunset (CC0).
- Bumper pool table, board frame, pennants, bar top: own Blender models (tools/duffers/pool.py, props.py) with Poly Haven wood (CC0). Table: 12 bumpers, two flank each pocket, eight in a cross, five red and five white balls. Not the pub's own table.
- Drinks, tavern room, blank coaster: Z-Image Turbo on Hugging Face, free quota. Pictures for mood, not their drinks or their room.
- Fonts: Bevan, Kaushan Script, Barlow, Alfa Slab One on the pennants (open licenses).

## Facts and where they stand
- Solid: address, phone, small country tavern, bumper pool, patio, live music in season, no kitchen. Last listed band of 2026: The Dawg Bones, Sep 12, 6 PM (pub's Facebook, read on FoodYas).
- Hours: Google, Yelp and Restaurantji agree. FoodYas differs on Wednesday. Marked as waiting on the owner.
- Ask: Old or Ole (sign says Old, canopy says Ole), cash only or cards, horseshoes still there, real photos of the table, room, bands and Halloween yard, which games they show, permission for photos.
- Not used: customer photos from listings, review quotes, drink brands or prices.

## How it runs
- js/site.js lights, header, coasters, chalkboard. js/reel.js one canvas for glass, drinks, liquid, pool shot and pocket (WebGL2, or plain 2D with no graphics chip; ?gl=0 and ?gl=1 force one). js/gallery.js. js/scores.js. ?now=2027-01-02T12:00 pretends a date for checking the boards.
- Pool pictures: r/w (wide) and r/t (tall), 96 each, loaded when near, about 18 kept in memory.
- Rebuild pictures: building.py, building.py off, cutouts.py, props.py frame|pennants|bar, pool.py wide|tall, then pack.py and pack.py frames.
- ?board=1 shows only the chalkboard and the scoreboard.
