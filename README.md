# PAPER CUT Arena — Pi Next app

Origami-duel game for the **Pi Next Hackathon (Production / Mainnet)**.
Deadline: **6 Jan 2027, 07:59 UTC**.

The game itself is a copy of the existing PAPER CUT build; the Pi layer is
separate files so the game code stays untouched:

| File | What it is |
|---|---|
| `index.html` | Copy of the original game + 4 added lines (title, `arena.css` link, panel div, two script tags). Original at `~/workspace/goals/uplifting-game-jam-10-theme-check-and-build-decision/opengame-paper-cut/index.html` is **not modified**. |
| `pi-config.js` | Public config: `sandbox: false` (Mainnet), `backendUrl`, skin prices. No secrets, ever. |
| `pi.js` | Pi SDK load/init, login (`username` + `payments`), Daily Challenge, local leaderboard, share, cosmetic shop. Guest-mode fallback outside Pi Browser. |
| `arena.css` | Panel + cosmetic skin visuals. |
| `privacy.html` | Privacy policy (set a real contact + date before publishing). |
| `server-example/` | **Example** Express backend for payment approve/complete. Not production-ready. |

**Monetization rule (by design):** the game is always free. The only Pi
purchases are cosmetic skins — Golden Crane 1 Pi, Shadow Ink 2 Pi, Phoenix
Aura 3 Pi. No paid entry, no prize pool, no gambling, no gameplay advantage.

---

## 1. Deploy the frontend (public HTTPS)

1. Host this folder on any static HTTPS host (the Pi app must be reachable
   at a public `https://` URL — Pi Browser will not load plain HTTP or
   localhost for a Production app).
2. In `pi-config.js` confirm `sandbox: false` for Production/Mainnet
   (use `true` only with a separate Testnet/sandbox app while testing).
3. Set `backendUrl` in `pi-config.js` to your backend origin, or leave `""`
   if the backend is served from the same origin under `/api/...`.

## 2. Register + verify in the Pi Developer Portal

1. Open Pi Browser → **develop.pi** (Pi Developer Portal) and create the app
   (Production/Mainnet for the hackathon entry; a sandbox app first is
   strongly recommended for payment testing).
2. Set the app's **frontend URL** to your deployed `https://` URL.
3. The portal gives you a **validation key**. Create a file named exactly
   `validation-key.txt` at the **root of your deployed site**
   (so `https://your-app.example/validation-key.txt` loads) containing
   **exactly that key and nothing else** — copy it character-for-character
   from the portal; do not invent or reuse a key from anywhere else.
4. Back in the portal, run **Verify ownership** / domain verification and
   confirm it passes before continuing.
5. Note your app's **Server API key** from the portal — it goes only into
   your backend's environment (next section), never into frontend files,
   never into git.
6. Set up the **app wallet** in the portal (the wallet that receives Pi
   payments) and confirm you control it. Keep its seed phrase offline and
   private; nobody — including this app — will ever ask for it.

## 3. Backend (required for payments — be honest about this)

Pi payments cannot complete from the frontend alone:

1. Frontend calls `Pi.createPayment(...)`.
2. **Your server** approves: `POST https://api.minepi.com/v2/payments/{id}/approve`
   with header `Authorization: Key <Server API key>`.
3. The user confirms in Pi Browser; the transaction is submitted.
4. **Your server** completes: `POST https://api.minepi.com/v2/payments/{id}/complete`
   with `{ "txid": "..." }`.

`server-example/server.js` is a minimal Express implementation of
`POST /api/payments/approve` and `POST /api/payments/complete` (the exact
paths `pi.js` calls), including server-side price/metadata verification.
To try it: `cd server-example && npm install && PI_API_KEY=... npm start`
(Node 18+). Before a real launch add: persistent orders/grants, Pi
access-token verification of the caller, idempotency, logging, rate limits,
and serving owned skins from the backend (today the frontend caches
ownership in `localStorage`, so skins do not follow a user across devices).
Without a running backend the game and login still work, but purchases will
fail at the approval step and no Pi moves — that failure is shown to the
user honestly in the panel.

## 4. Test in Pi Browser

1. Open the deployed URL **inside Pi Browser** (login/payments do not work
   in a regular browser — there you should see guest mode with the shop
   disabled and the full game playable).
2. Tap **Log in with Pi** → approve `username` + `payments` → your username
   appears in the panel.
3. Toggle **Daily Challenge** on the title screen; play a run to champion or
   game over; confirm the score lands on the local leaderboard.
4. Buy the cheapest skin (Golden Crane, 1 Pi) end-to-end on the sandbox app
   first; confirm approve → confirm → complete → skin equipped. Then repeat
   once on Production only if you intend a real Mainnet purchase.
5. Kill the app mid-payment once and reopen: the incomplete payment should
   be handed to the backend via `onIncompletePaymentFound` on next login.
6. Check `privacy.html` loads from the panel link.

## 5. Listing draft (Pi Developer Portal)

- **Name:** PAPER CUT Arena
- **Subtitle:** Origami duels, daily seeds, cosmetic skins
- **Category:** Games
- **Language:** English
- **Description:**

  > PAPER CUT Arena is a turn-based origami duel. Read your rival's
  > telegraph, answer with the perfect counter, and tear your way up a
  > ladder of paper beasts — frog, crab, fox, dragon — to become champion.
  > Fast counters earn PERFECT bonuses, charms reshape each run, and the
  > Daily Challenge gives everyone the same seeded tournament each day.
  > The game is completely free to play. Optional cosmetic skins (Golden
  > Crane, Shadow Ink, Phoenix Aura) can be bought with Pi — they change
  > how your arena looks, never how it plays. No paid entry, no prizes,
  > no gambling: just paper, timing, and nerve.

## 6. Logo / preview assets still needed

- [ ] **App logo: 1024×1024 px** (PNG, origami crane on paper texture,
      readable at small size; no third-party IP).
- [ ] Screenshot 1 — title screen with Daily Challenge ON.
- [ ] Screenshot 2 — mid-duel vs. Ember the Paper Dragon (telegraph visible).
- [ ] Screenshot 3 — champion screen with grade + score.
- [ ] Screenshot 4 — Pi panel: username, leaderboard, cosmetic shop.
- [ ] Screenshot 5 — Golden Crane skin equipped in a duel.
- [ ] (If the portal asks) a wide banner/preview image per its current
      size spec — check the portal at submission time, sizes change.

## 7. Demo video script (< 3 min)

| Time | Shot | Voiceover / caption |
|---|---|---|
| 0:00–0:15 | Title screen in Pi Browser, tap Log in with Pi | "PAPER CUT Arena — an origami duel built for Pi. One tap logs me in with my Pi username." |
| 0:15–0:35 | Toggle Daily Challenge ON, start tournament | "The Daily Challenge seeds the same tournament for everyone, every day." |
| 0:35–1:20 | Duel vs. Pip/Snip: read telegraph, land a PERFECT counter, finisher | "Every rival telegraphs its move. Answer with the counter — fast enough and it's PERFECT." |
| 1:20–1:45 | Between-duels charm pick, then a harder duel (Vex feint) | "Charms reshape each run, and later rivals feint. Paper cuts both ways." |
| 1:45–2:10 | Champion/game-over screen, score lands on local leaderboard, Share Score | "Runs end on the leaderboard, and sharing a score takes one tap." |
| 2:10–2:40 | Shop: buy Golden Crane with Pi, skin equips | "The game is free. Pi buys cosmetics only — Golden Crane, Shadow Ink, Phoenix Aura. No paid entry, no prizes, no gambling." |
| 2:40–2:55 | Duel with golden frame, end card: name + "Play free in Pi Browser" | "PAPER CUT Arena. Fold sharp." |

Keep it under 3:00, record in Pi Browser on a real device, captions on.

## 8. Known blockers / honest gaps

- No backend is deployed yet → purchases cannot complete until
  `server-example/` (hardened) is hosted and `backendUrl` points at it.
- `validation-key.txt` does not exist yet — it can only be created with the
  exact key the Developer Portal issues for the registered app.
- Privacy page contact + date are placeholders (`TODO` in `privacy.html`).
- Leaderboard and skin ownership are device-local (`localStorage`), not
  server-side; there is no global ranking.
- Logo/screenshots/demo video above are a checklist, not yet produced.
