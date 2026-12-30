# Everest Nutrition demo (private, noindex)

Link: https://riverbendwebco.com/demo/everest-nutrition/  Staff screen: /demo/everest-nutrition/staff/ (demo code: everest-demo, a demo gate only, not real security).

## What is real and what is not
- VERIFIED from everestnutritionmonroe.com: name, address (1117 16th Ave, Monroe, WI 53566), phone 608-426-6743, email, slogan "Sip Well. Live Well.", about text, drink types, gift baskets, call-in pickup. Facebook: facebook.com/everestnutrition.
- LOGO: the real logo image from their site (600x600), used unchanged, upscaled to 1200 only.
- NOT VERIFIED (left out): hours, owner name/photo, reviews, Instagram/other socials. The about photo on their site shows a person who is not confirmed as the owner, so it is not used.
- MENU: all in menu.js. "Seasonal" = names and flavors from the brief, availability not confirmed. "Sample" = placeholder drinks, not real items. All prices are demo estimates. Sizes and add-ons are sample options. No nutrition, calorie, caffeine, protein or health claims anywhere.
- IMAGES: all 30 drink pictures are AI concept renders, one per drink, same camera angle and lighting, unbranded clear cups. 28 were made with Figma AI image generation (gpt-image-2.5-flare, 1024x1280, uses Figma AI credits) and 2 (Tulip Twist, Reese's) are the mock photos supplied for this project. Z-Image Turbo (Hugging Face) tested first; its free quota ran out. None are photos of real Everest drinks. Replace with real photos once the owner supplies them.

## Ordering (simulated)
store.js keeps orders in this browser (localStorage) and syncs the customer page and staff page with BroadcastChannel. Nothing is sent anywhere. Texts and emails are only shown as "demo" text. Pay at pickup only. The server would re-price every order; here store.js does it from menu.js.
Production plan: Supabase (Postgres + realtime + auth with staff roles + row level security) or Firebase. Needs persistent orders, staff login, menu and availability management, hours and capacity limits, server-side price checks, duplicate-order protection, SMS/email through a provider, and Stripe if online payment is wanted.

## Files
index.html, style.css, site.js (menu, Build Your Drink, cart, tracker), menu.js (all menu data), store.js (simulated backend), staff/index.html (staff screen).
Studio demos named "Everest Nutrition" redirect here (tools/demo_template.js, rebuilt demo/index.html).

## Build Your Drink (round 2)
The old scroll-driven hero is gone. The homepage is hero, featured, menu, builder, seasonal specials, about, reviews placeholder, visit. The builder is a photo composite: the chosen drink picture is the cup; size scales it, flavor shots pour a soft color over the liquid, ice cubes and boba pearls are canvas layers that drop in and settle inside each photo's cup area (`box` in menu.js), collagen gives a sparkle confirmation, and Finish snaps the lid with a reveal card. Prices are itemized and animate. Each cart line stores drink, size, flavor shots, ice, add-ons, quantity, note and price, can be edited from the cart, and shows on the staff screen. Reduced motion skips the animations and every card has a quick Add. Still DEMO only: no real orders, texts or payments.
Reviews, owner name and hours are placeholders until the shop confirms them.

## Staff order flow
Staff see Received, tap "Ready in N min" (5 to 45 in 5s) to give the customer a time, then tap Done. The customer tracker shows Order received, Being made (with the time), Done.

## Marketing page (Studio, three dots > Marketing)
The Studio marketing page for the Everest demo is built by marketing() in tools/demo_template.js (matches the name "Everest Nutrition"): Everest theme (.mk-everest in tools/build_demo.py), Starter deal $169 a month or $200 down then $140 a month (same as Monk's), "The rest of December is free." note, and the paid online ordering add-on hidden because ordering is included with every website plan.

## Liquid (Dec 30, 2026)
- `liquid.js`: one shared renderer (WebGL, with a plain canvas version for devices without a graphics chip). Picking a drink in the builder pours the old drink's color down the picture, it turns into the new color and leaves the new picture. Adding a flavor shot pours inside the cup. Changing category on the menu runs the same liquid down the drinks on screen. Colors come from each drink's `c` in menu.js, so no invented flavors.
- The name, options and price change the moment something is tapped. The liquid is only drawn on top. A new pick stops the running one, so fast taps cannot mix them up (checked on all 30 drinks).
- `buttons.js`: Order ahead, Customize, Next, Add to order and checkout take the last picked drink's color, stretch toward the pointer and ripple from a tap. Bright drinks get dark words, dark drinks get white words. The click is never held back.
- Less motion setting: plain swap, with a button to play it (`/demo/motion-ok.js`).
