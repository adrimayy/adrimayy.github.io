# Sourdough ordering site: test build setup

Everything here is free. Stripe runs in **test mode** only (the backend refuses live keys), so no money moves.

```
sourdough/            → goes in your site repo as /sourdough  (adrianorangel.org/sourdough/)
  index.html          menu (Instagram bio link)
  order.html          ordering page; ?bread=<id> opens one bread (Instagram story/highlight links)
  success.html        after payment
  account.html        optional sign-in: Google or email + password (Firebase Auth)
  admin.html          orders, requests, menu, prices, delivery times, discount codes, settings
  js/app.js           Firebase Auth + backend calls
  js/config.js        ← you fill this in
apps-script/          → pasted into Apps Script (not uploaded to GitHub)
mac-relay/relay.sh    optional iMessage sender
```

## 1. Google Sheet + Apps Script (database and backend)
1. Create a Google Sheet called **Sourdough (test)**.
2. **Extensions → Apps Script**. Delete what's there and paste in `apps-script/Code.gs`.
3. **Project Settings → check "Show appsscript.json"**, then replace that file with `apps-script/appsscript.json`.
4. Choose `setup` in the function menu, click **Run**, and approve the permissions. This creates the tabs, two sample breads, a week of sample delivery times, the code `TEST10`, and a 10-minute cleanup trigger.

## 2. Firebase Auth (free Spark plan, no card)
1. console.firebase.google.com → **Add project** (Analytics not needed).
2. **Build → Authentication → Get started.** Under Sign-in method, turn on **Google** and **Email/Password**.
3. **Authentication → Settings → Authorized domains → Add** `adrianorangel.org`.
4. **Project settings → Your apps → Web (</>)**. Register the app and copy `apiKey`, `authDomain`, `projectId` and `appId` into `js/config.js`.

## 3. Stripe (test mode)
1. Create a free Stripe account. Test mode works without business verification.
2. **Developers → API keys** → copy the **test** secret key (`sk_test_...`).
3. Apple Pay is on by default under **Settings → Payment methods**. Leave it on.

## 4. Script properties
In Apps Script: **Project Settings → Script properties → Add**:

| Property | Value |
|---|---|
| `STRIPE_SECRET_KEY` | your `sk_test_...` key |
| `FIREBASE_API_KEY` | the same `apiKey` as in `js/config.js` |
| `ADMIN_EMAILS` | your Google email (comma-separate several) |
| `RELAY_SECRET` | optional: any long random string, for the Mac relay |

The secret key lives only here, never in the website files.

## 5. Deploy the backend
1. **Deploy → New deployment → Web app.** Set Execute as **Me** and Who has access **Anyone**.
2. Copy the `/exec` URL into `API_URL` in `js/config.js`.
3. After any later code change: **Deploy → Manage deployments → ✏️ → Version: New version → Deploy**. The URL stays the same.

## 6. Publish the pages
Copy the `sourdough/` folder into the root of `adrimayy/adrimayy.github.io` and push. The site is then at `https://adrianorangel.org/sourdough/`. If you use a different address, change `site_url` on the **Settings** tab of the Sheet (Stripe returns buyers there).

## 7. Test it
- Card: `4242 4242 4242 4242`, any future date, any CVC, any ZIP. Declined card: `4000 0000 0000 0002`.
- Apple Pay: open the order page in Safari on your iPhone with a card in Wallet. Test mode never charges it.
- Use an allowed ZIP such as `11937`.
- Admin: sign in on `account.html` with Google using your `ADMIN_EMAILS` address. An **Admin** link appears.
- Instagram links: bio → `https://adrianorangel.org/sourdough/`; story or highlight → `https://adrianorangel.org/sourdough/order.html?bread=country-loaf`. The ID is shown on the admin page.

## 8. Optional: order texts as iMessages
Paid orders add a row to the **TextQueue** tab. To send these from your Mac, put the `/exec` URL and `RELAY_SECRET` into `mac-relay/relay.sh`, then run `while true; do bash relay.sh; sleep 60; done` in Terminal and allow it to control Messages. Texts come from your own number, and only while the Mac is awake.

## How it behaves
- **Prices are set on the server.** The page shows a quote, but the backend recalculates the total from the Sheet, so nobody can edit the price in their browser.
- **Choosing a time holds the slot for about 30 minutes** while the buyer pays. If they back out, close the tab, or let Checkout expire, the cleanup trigger frees the slot. If they paid but closed the tab before the success page, the trigger still marks the order paid and sends the email.
- **The confirmation email** goes from your Gmail through `MailApp`, which allows about 100 recipients a day.
- **Cancel vs Refund (admin).** Cancel frees the time slot but doesn't return money. Refund does both, through Stripe.
- **Deleting a bread** never breaks past orders, because each order stores the bread's name. Delivery times that have orders can only be turned off, not deleted.
- **What's stored where.** Passwords are held by Firebase, never in the Sheet. Card numbers are held by Stripe. The Sheet holds names, phones, emails, addresses and orders. Keep it private: only the script, running as you, can read it.
- **Known limit.** Anyone can hold slots with fake orders for 30 minutes at a time. That's fine for a demo. A real launch would need rate limiting or a CAPTCHA.
