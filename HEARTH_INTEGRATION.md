# Custom website integration checklist

Riverbend designs each restaurant's public website. Hearth runs everything behind it: orders, the POS, tax, loyalty, the app, text/email/push marketing, guest data. The site only keeps working with the platform if the items below are in place. **Do this checklist on every new site and every redesign, and run the check in Super admin before launch.**

Super admin, Restaurants, **Website**, "Check this website" reads the live site and marks each item Passed, Fix or Recommended.

## Required (the site is not ready without these)
1. **Hearth script loaded from the restaurant's own Hearth address.**
   `<script src="https://ORDER-HOST/sdk/embed.js" defer></script>` before `</body>`. ORDER-HOST is shown in the Super admin Website panel for that restaurant.
2. **Every Order button uses `data-hearth-order`.** Header, hero, menu page and footer. Never link Order to DoorDash, Toast, Square Online or any third-party ordering page. Orders must land in Hearth or the POS, loyalty and marketing never see them.
3. **HTTPS.** Ordering, push notifications and the app install need it.
4. **Mobile viewport meta tag**, and the design works at 393px wide. Most orders come from phones.

## Recommended (flagged, but a launch can go ahead with a reason)
5. **Live menu.** `<div data-hearth-menu></div>`, or build your own layout with the SDK (`sdk/hearth.js`). Never type prices or items by hand: they go stale the moment the owner changes the menu or marks something sold out.
6. **App and rewards link.** "Get the app" and "Rewards" link to `https://ORDER-HOST/store/`. That page installs the app and runs loyalty sign-in.
7. **Tap-to-call phone number** (`tel:`). If AI phone ordering is on, use the Hearth number.
8. **Restaurant structured data (JSON-LD)** with name, address, hours and the order URL.

## Forms that feed marketing and the inbox
Do not use a third-party form tool or a plain `mailto:`. Put `data-hearth-form` on the `<form>`:
```html
<form data-hearth-form="catering" data-hearth-thanks="Thanks, we will reply today.">
  <input name="name"><input name="email"><input name="phone">
  <input name="date"><input name="guests"><textarea name="message"></textarea>
  <label><input type="checkbox" name="optin"> Text and email me offers</label>
  <button>Send</button>
</form>
```
Kinds: `catering`, `contact`, `reservation`, `job`, `newsletter`. The inquiry lands in the restaurant's Inbox, and the person becomes a guest. **They are only opted in to marketing when the `optin` box is ticked.** Never pre-tick it.

## If the site has a Content-Security-Policy
Allow the restaurant's Hearth address in `script-src`, `connect-src` and `frame-src`, or the Order panel will not load. (Riverbend demos: build with `HEARTH_HOSTS="https://order.restaurant.com"`.)

## Sites that build themselves in the browser
The Super admin check reads the page the server sends, so it cannot see buttons that JavaScript adds later. Open the live site with `?hearth-audit=1` on the end of the address and Hearth shows the same checklist from inside the browser.

## Keeping your own menu layout
Mark each price `<span data-hearth-price="Garlic Naan">$3.00</span>` inside a `data-hearth-item` row. Prices and sold-out state then follow the owner's changes automatically.

## Never do
- Hard-code the Hearth public key into the page (the script finds it itself).
- Copy menu prices into images or PDFs as the only menu.
- Put the Hearth admin or `sk_` secret key anywhere on the public site.
- Change the restaurant's domain without telling the platform owner (the Hearth address, HTTPS certificate and POS sign-in all follow the domain).

## Before launch
- [ ] Run "Check this website" in Super admin: no required items left.
- [ ] Place a real test order from the live site on a phone and confirm it appears in the restaurant's Orders, and on the POS if connected.
- [ ] Submit each form once and confirm it arrives in Inbox.
- [ ] Install the app from the Get the app link on iPhone and Android.
