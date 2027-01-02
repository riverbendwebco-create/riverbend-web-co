# Old Duffer's Pub (Ole Duffer's Pub), Verona, WI
Live at /demo/ole-duffers-pub/. noindex. Built Jan 1, 2027 for Owen. Studio names like Old Duffer, Ole Duffers, Old Duffies or Duffers Pub open it (tools/demo_template.js).

## Change things without touching code
- data/events.json: pub nights. They appear and leave by themselves, Wisconsin time, past midnight included.
- data/gallery.json: photos. Put NAME.webp and a small NAME-s.webp (about 560 wide) in i/. kind is frame, snap, chip or paper. source and permission are our own record of each picture. An entry with no picture shows a saved spot.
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
- Beer, mixed drink, soda, the plain brown bottle, tavern room, blank coaster: Z-Image Turbo on Hugging Face, free quota. Pictures for mood, not their drinks or their room.
- Busch Light can (Jan 1, 2027): the brewer's own can picture, from a retail display file that Wilsbach Distributors shares with bars and stores (wilsbach.com/asset-library, DD-4k-BuschLight.jpg). Cut out and relit by tools/duffers/busch.py. The label is untouched; only the foot, hidden in the original, is rebuilt from the can's own metal. That library is made for central Pennsylvania accounts, so before launch get the go-ahead from the pub's own distributor (Wisconsin Distributors, Sun Prairie, carries Busch Light) or take the can out.
- Busch Light bottle: NOT done. No picture we may use was found. Needs a straight-on photo of a real bottle (Owen or the pub can take one) or a file from the distributor.
- Wall of memories: see source and permission in data/gallery.json. Drink chips are photos by Ringgy on Numista, CC BY 4.0 (credit must stay). Porch skeleton and mantis are the pub's own Facebook posts, read on FoodYas: ask the owner. Band cards are ours, typed from the bands' and the pub's listings.
- Looked at and not used: Madison Guy's 2014 sign photo on Flickr (all rights reserved, ask Peter Patau), the pub's AI Brewers mascot picture (team mascot), HairLip Dog's artwork, a Comin' In Hot photo taken at another bar. Facebook albums ask for a login.
- Fonts: Bevan, Kaushan Script, Barlow, Alfa Slab One on the pennants (open licenses).

## Facts and where they stand
- Solid: address, phone, small country tavern, bumper pool, patio, live music in season, no kitchen. Last listed band of 2026: The Dawg Bones, Sep 12, 6 PM (pub's Facebook, read on FoodYas).
- Hours: Google, Yelp and Restaurantji agree. FoodYas differs on Wednesday. Marked as waiting on the owner.
- Ask: Old or Ole (sign says Old, canopy says Ole), cash only or cards, horseshoes still there, real photos of the table, room, bands and Halloween yard, which games they show, permission for photos.
- Not used: customer photos from listings, review quotes, prices. The Busch Light can is for the demo look only, not a claim about what they stock.

## How it runs
- js/site.js lights, header, coasters, chalkboard. js/reel.js one canvas for glass, drinks, liquid, pool shot and pocket (WebGL2, or plain 2D with no graphics chip; ?gl=0 and ?gl=1 force one). js/gallery.js. js/scores.js. ?now=2027-01-02T12:00 pretends a date for checking the boards.
- Pool shot: r/w (wide) and r/t (tall). One still table picture, three sheets of ball cut-outs (60 a second, about 4 seconds) and a json that says where each goes. Starts once per visit when the table is in view, pauses off screen, never touches the scroll. Path worked out in pool.py: rolling, slowing, bumper, lip of the pocket, drop.
- Rebuild pictures: building.py, building.py off, cutouts.py, props.py frame|pennants|bar, pool.py wide|tall OUT plate then 0 999, pack_pool.py wide|tall, busch.py, band_cards.js, memories.py, pack.py (old frames option is no longer used).
- ?board=1 shows only the chalkboard and the scoreboard.
