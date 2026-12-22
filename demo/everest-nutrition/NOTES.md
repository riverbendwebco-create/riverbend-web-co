# Everest Nutrition demo (private, noindex)

Link: https://riverbendwebco.com/demo/everest-nutrition/  Staff screen: /demo/everest-nutrition/staff/ (demo code: everest-demo, a demo gate only, not real security).

## What is real and what is not
- VERIFIED from everestnutritionmonroe.com: name, address (1117 16th Ave, Monroe, WI 53566), phone 608-426-6743, email, slogan "Sip Well. Live Well.", about text, drink types, gift baskets, call-in pickup. Facebook: facebook.com/everestnutrition.
- LOGO: the real logo image from their site (600x600), used unchanged, upscaled to 1200 only.
- NOT VERIFIED (left out): hours, owner name/photo, reviews, Instagram/other socials. The about photo on their site shows a person who is not confirmed as the owner, so it is not used.
- MENU: all in menu.js. "Seasonal" = names and flavors from the brief, availability not confirmed. "Sample" = placeholder drinks, not real items. All prices are demo estimates. Sizes and add-ons are sample options. No nutrition, calorie, caffeine, protein or health claims anywhere.
- IMAGES: 6 dirty sodas are AI concept renders (Pollinations flux.2-klein, unbranded cups). All other drinks are drawn live by cup.js (concept). None are photos of Everest drinks. Real photos should replace them once the owner supplies them.

## Ordering (simulated)
store.js keeps orders in this browser (localStorage) and syncs the customer page and staff page with BroadcastChannel. Nothing is sent anywhere. Texts and emails are only shown as "demo" text. Pay at pickup only. The server would re-price every order; here store.js does it from menu.js.
Production plan: Supabase (Postgres + realtime + auth with staff roles + row level security) or Firebase. Needs persistent orders, staff login, menu and availability management, hours and capacity limits, server-side price checks, duplicate-order protection, SMS/email through a provider, and Stripe if online payment is wanted.

## Files
index.html, style.css, site.js (hero film, menu, cart, tracker), cup.js (canvas cup and flying pieces), menu.js (all menu data), store.js (simulated backend), staff/index.html (staff screen).
Studio demos named "Everest Nutrition" redirect here (tools/demo_template.js, rebuilt demo/index.html).
