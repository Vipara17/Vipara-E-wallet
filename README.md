# Vipara Wallet

A demo e-wallet that runs entirely in the browser. **Demo only: no real banks, SMS or payments.**

## Run it

Open `index.html` in a browser, or serve the project root as a static site. All
page and component markup lives in HTML templates in `index.html`. Modular
JavaScript renders those templates and handles interactions. There is no build
or bundling step.
Google Fonts and runtime-loaded libraries still require a network connection.

- Data is stored in the browser (`localStorage`). New accounts start with a zero wallet balance; only the configured owner account receives a PHP 50,000 opening credit. Add funds to other accounts with Cash In.
- The app first asks for your mobile number. A **registered** number gets a 6-digit one-time code and then the login (MPIN or Fingerprint). A number that was never registered is sent to the **sign-up window**. Because this is a demo, codes are shown on screen in a fake text message or Gmail message. Type them to continue.

## Quick start for reviewers

1. Open `index.html` and enter the **Creator** demo number (`Config.owner.phone` in `js/config.js`). This account is already **Fully Verified**, so every feature is unlocked.
2. Tap **Continue**, type the 6-digit code shown in the on-screen "text message", then create an MPIN. (Any other new number goes through sign-up instead; it starts Non-verified and needs the camera-based verification below before it can send money or cash in/out.)
3. Try the main flows from Home: **Send**, **Receive**, **Cash In**, **Cash Out**, **Scan QR**, **Pay bills**. Money-moving actions show a demo OTP before their confirmation; the code appears on screen. Every completed transaction ends with a receipt, and **Activity** lists them with search, filters and pages.
4. To test person-to-person transfers, sign up a second number in a private window (or after logging out), then send money between the two. A number that has no account yet can still be sent money; it is credited when that person signs up.
5. The repository has no automated test runner. For a smoke check, open `index.html` and exercise the main flows above; the app is intended to work both directly from a local file and from a static host.

## Feature checklist

| Area | Where it is |
|---|---|
| Registration, login, sessions, profile, MPIN recovery | `features/auth.js`, `views/login.js`, `views/account.js` (OTP, MPIN, optional fingerprint, lock/unlock, auto log-out) |
| Wallet dashboard | `views/home.js`: animated boxed Home sections, stacked cards with the available balance and quick actions below, left-aligned menu/profile controls, load ads, and recent activity |
| Send / receive (P2P) | `views/send.js`, `views/receive.js`, `views/scan.js`: recipient name check, transaction OTP for sends and request payments, review dialog, QR, payment requests |
| Cash In / Cash Out | `views/transfer.js`, `controllers/transfer.js`: transaction OTP, review dialog, balance and daily-limit checks, receipt |
| Transaction history and receipts | `views/activity.js`, `core/history.js`, `ui/receipt.js`: search, type and date filters, pages, receipt with balance after |
| Validation and safety | `core/validate.js` (strict amounts), `core/ledger.js` (invariants), `features/transaction-otp.js` (demo transaction confirmation code), `app/events.js` (double-submit guard), `core/security.js` (MPIN lock) |

## Money rules

- Amounts are pesos with at most 2 decimals. Input like `1e3`, `1,000` or `1.005` is rejected, never rounded silently.
- `Ledger` does every calculation in whole centavos, refuses non-positive, non-finite or sub-centavo amounts, and never lets a balance go below zero.
- Each transaction stores its own id, a 13-digit reference number, a timestamp, a status and the balance after it. The ledger maintains the balance and transaction invariants.
- Forms ignore a second submit that arrives right after the first, and the final **Continue / Cash in / Cash out** button of a review dialog works only once.

## Project structure

```
index.html            page shell, page and shared HTML templates, and script order
css/
  tokens.css          colors, fonts, radii (black / violet / red; dark + light themes)
  base.css            reset, typography, small utilities
  layout.css          app shell, sidebar, header
  components.css      cards, forms, buttons, lists, tabs, dialog, toast
  activity.css        Activity search, filters and pager
  cards.css           digital bank cards
  auth.css            login and one-time-code screens
  responsive.css      mobile layout, reduced motion
js/
  config.js           constants and catalogs (banks, billers, rates, navigation)
  core/               framework-free logic: random, format, validate, fx, history,
                      state, dom, cards, store, ledger, security (PIN)
  ui/                 template renderer, icons, and reusable component renderers
  features/           auth (OTP login) and qr (generate / scan)
  views/              one data-binding renderer per screen, each registers into Views
  controllers/        form handlers and click actions per feature
  app/                registry, router, session, general actions, event wiring, main
```

### How it fits together

- **Views** prepare screen data and render the corresponding HTML template with `UI.render`. Login, Home, other screen, and reusable-component templates all live in `index.html`. **Controllers** handle what happens when forms are submitted or buttons are clicked.
- Handlers are found through four small registries (`Views`, `Actions`, `Forms`, `Live`) in `js/app/registry.js`. A single delegated listener per event type (`js/app/events.js`) dispatches to them, so screens can be re-rendered freely.
- **To add a feature:** add the screen's `<template>` to `index.html`, create `views/x.js` to bind data with `UI.render`, create `controllers/x.js` (register `Forms` / `Actions`), add a `NAV` entry in `config.js`, and add the script tags to `index.html`.
- Money only moves through `Ledger`. Outgoing money is checked for balance and daily limit inside `Ledger` itself. Sends, request payments, cash in/out, bills, load purchases, and linked/international transfers require a demo OTP before confirmation. Scan QR itself stays ungated, while any resulting send still requires the transaction OTP. Demo codes appear on screen; no SMS is sent.

## Mobile load and Pay Later (demo)

- The Buy Load screen supports Mobile, Broadband and Non-Telco categories. Mobile networks listed: Globe, TM, GOMO, Cherry, Smart, TNT and DITO.
- Mobile numbers are checked for Philippine 11-digit format. This offline browser demo cannot confirm that a number exists, is active, or currently belongs to the selected network.
- Promo Load presents product-style sample cards by selected carrier with artwork, promo price, optional original price, benefits and validity; choosing a card adds that offer to the review. Artwork and offers are examples only, not a live carrier catalogue, and no real load is purchased.
- Pay Later shows the 3% demo fee and repayment total before confirmation, then includes both on the receipt and records the balance in My Account. It does not connect to a lender, credit bureau or collection service.
- The QR code opens the Vipara Download Center section. No install package is published in this demo.

## Cards

Cards are earned by verifying. A new (Non-verified) account has **no cards**. *Semi-verified* (Student ID) earns the **virtual** Visa card; *Fully Verified* (any other valid ID) earns the virtual card and the **physical debit** card. They are issued the moment the review is approved. A card hides its number and CVV until you press *Show details*, and can be frozen.

## Notes

- Storage key (`alon.v1`) and the PIN salt are kept from earlier versions so existing local data and PINs keep working.
- The PIN hash is a lightweight demo hash. Use a proper server-side scheme in a real product.

## Notes
- One theme only: purple with black and red accents (see `css/tokens.css`).
- Home shows the physical card in front of the virtual card; tap the stack to swap them. Balance and card numbers are masked with asterisks until you choose Show details.
- Login: saved number on top, then a violet/red box with MPIN or Fingerprint, Lock my Account, Help Center and Forgot MPIN?. A new number, forgot MPIN and unlock use a one-time code (shown on screen in this demo).
- MPIN is only asked when logging in. Balance and card details never ask for it.
- Fingerprint login is for mobile phones only; on a computer the app asks for the MPIN instead.
- Address forms use Region → Province → City dropdowns (`js/data/places.js`); the owner profile is saved in `Config.owner`.
- Every payment ends with a white receipt (also reachable from any Activity row).

## Sign-up, verification and tiers
- **Registered numbers** are recorded in `Store.data.registered` (`Store.isRegistered`, `Store.register`). A registered number never goes through sign-up again: number → one-time code → login (MPIN or Fingerprint). There is no account switching without typing the number and code.
- **Sign-up window** (unregistered number): number → choose how to get the code (**OTP code** by text, or **Gmail code** sent to a Gmail address) → your information (same fields as My Account; the name entered is shown in "Hello, …") → MPIN → Home. New users are then asked whether to verify now or later.
- **Verification window** (`js/features/verify.js`, `views/verify.js`), 3 steps: (1) **confirm your number** with a code, (2) **live face check** (hold → turn left → turn right → hold, with a green/blue/red ring), (3) choose a valid ID (`Catalog.ids`), enter its details and add a photo. Name, birth date and age are compared with the account; a mismatch fails at once and uses one of 3 attempts, after which the user must wait 24 hours. A good submission is reviewed for 5 to 10 minutes (use "Demo: skip the wait" while testing). The face match is simulated; nothing is uploaded.
- **Face check needs a real camera.** Phones always qualify; a computer qualifies only if it has a camera (laptops do). With no camera or no permission the check cannot start (no simulation). **The light:** the whole screen turns bright white to light your face (toggle *Light: On/Off*), the phone's torch is used when the camera has one, and if the picture is too dark the check pauses with "Too dark".
- **Levels** (`Config.kyc`): *Non-verified* (new users: Home, Receive, Activity, My Account, Cards page), *Semi-verified* (Student ID: adds Send and mobile load, and the virtual card), *Fully Verified!* (any other valid ID: everything, plus the debit card). Locked screens explain what is needed.
- The owner account (`Config.owner`) is the **Creator** tier and Fully Verified.
- Sending money asks for a transaction OTP, then shows "Is this the right person?" with the recipient's name and number; money moves only after **Continue**.
- **Home cards** move only when you click the stack (2 s): the front card slides down behind while the back card slides up. There is no automatic rotation.
- **Scan QR** uses the camera only: it reads the QR live, or **Take picture** reads one frame. No upload and no pasting.
- **No statement export.** My Account has no export option.
- **Cash In / Cash Out** (menu: *Cash In / Out*, or the Home tiles) needs the Fully Verified level, like the other bank features. Both ask for a transaction OTP, show a review dialog, update the balance once, and end with a receipt. Bank and e-wallet accounts are simulated.
- **Navigation:** use the **Sections** button to open the section list. The circular profile button opens My Account settings. Section pages have a **Back** button that returns to the previous in-app page. Pick a section, tap outside, or press Esc to close the menu.
