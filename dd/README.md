# D&D Wrecker Roadside

Everything for D&D Wrecker Service (Dubuque, IA and Hazel Green, WI) lives in this folder.

```
dd/
├── index.html        riverbendwebco.com/dd        website link (share preview: img/og-site.jpg)
├── app/index.html    riverbendwebco.com/dd/app    member portal link (img/og-portal.jpg)
├── owner/index.html  riverbendwebco.com/dd/owner  owner portal link (img/og-owner.jpg)
├── data.json         all of D&D's content: services, plans and prices, perks, FAQ,
│                     phone numbers, Facebook, which pictures to use, heroFlyer flag
├── code/
│   ├── site.js       website roadside(), driver view rdDriver(), owner portal rdAdmin(),
│   │                 member portal + sign-up/sign-in rdPortal(), icons
│   └── site.css      all D&D styles (.rd- website, .pt-/.rx-/.dx-/.nx- portal, .ad-/.oc- owner)
└── img/              logos, hero images, truck photos, member card, share previews
```

## How it runs
- The pages open at `/demo/?d=d-and-d-wrecker-roadside-0f84a` plus a view:
  no view = website, `&view=portal` = member portal, `&view=admin` = owner portal,
  `&view=driver` = driver, `&view=portal&screen=join` or `screen=login` = sign-up and sign-in.
- `python3 tools/build_demo.py` inserts `code/site.js` and `code/site.css` into the generated
  `demo/index.html`. Run it after any change here and commit both. Never hand-edit demo/index.html.
- The demo page loads `dd/data.json` for this slug (`DATA_HOME` in tools/demo_template.js),
  which overrides the Studio sheet copy.
- Picture paths in data.json are `/dd/img/<file>`.
- The old links `/dd-app` and `/dd-owner` were already shared, so they stay as copies of
  `app/` and `owner/`.

## Not built yet
The portals are front-end demos: sign-ups and cards are saved only in the visitor's browser.
Going live needs D&D's Square Application ID, Location ID and access token (entered on a settings
page, never in this repo), a backend for member accounts and subscriptions, and his domain
(ddroadside.com).
