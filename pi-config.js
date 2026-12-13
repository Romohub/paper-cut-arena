/* PAPER CUT Arena — Pi configuration.
 *
 * Edit these values before deploying. This file is public (served to every
 * browser), so it must NEVER contain the Pi Server API key, a wallet seed,
 * or any other secret. The Server API key belongs only on your backend
 * (see server-example/ and README.md).
 */
window.PAPER_CUT_PI_CONFIG = {
  /* Production (Mainnet) = false. Set to true ONLY for Pi Testnet sandbox
   * testing with a sandbox app registered in the Pi Developer Portal. */
  sandbox: false,

  /* Base URL of YOUR backend that implements:
   *   POST /api/payments/approve    { paymentId, skinId }
   *   POST /api/payments/complete   { paymentId, txid, skinId }
   * Leave as "" to call the same origin that serves this page
   * (e.g. https://your-app.example/api/payments/approve).
   * TODO: replace with your real backend origin if it is hosted separately,
   * e.g. "https://api.your-app.example" (no trailing slash). */
  backendUrl: "",

  /* Cosmetic skins ONLY. These change visuals (frame/filter) and give no
   * gameplay advantage. There is no paid entry, no prize pool, and no
   * gambling in PAPER CUT Arena: the game is always free to play. */
  skins: [
    { id: "golden-crane", name: "Golden Crane", pricePi: 1,
      blurb: "A warm golden frame and glow for your crane." },
    { id: "shadow-ink", name: "Shadow Ink", pricePi: 2,
      blurb: "Deep ink tones and a dark arena frame." },
    { id: "phoenix-aura", name: "Phoenix Aura", pricePi: 3,
      blurb: "A fiery aura around the arena." }
  ]
};
