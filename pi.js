/* PAPER CUT Arena — Pi layer.
 *
 * Adds, without touching the game code:
 *   - Pi login (username + payments scopes) via the official Pi SDK
 *   - Daily Challenge toggle (uses the game's own PAPER_CUT.toggleDaily)
 *   - Local leaderboard (localStorage "paperCutArenaScores")
 *   - Share score (navigator.share, clipboard fallback)
 *   - Cosmetic-only skin shop paid in Pi (no paid entry, no prizes,
 *     no gambling — skins change visuals only, never gameplay)
 *
 * Outside Pi Browser (or if the SDK/auth fails) the game still runs fully
 * in guest mode; only the shop is disabled.
 *
 * Payments REQUIRE a backend: Pi will not move funds until your server
 * approves the payment, and the payment is not finished until your server
 * completes it. The callbacks below POST to placeholder endpoints on your
 * backend (see pi-config.js backendUrl and server-example/). The Pi Server
 * API key must live only on that backend — never in this file.
 */
(function () {
  'use strict';

  var config = window.PAPER_CUT_PI_CONFIG || { sandbox: false, backendUrl: '', skins: [] };
  var SCORES_KEY = 'paperCutArenaScores';
  var SKINS_KEY = 'paperCutArenaSkins';

  var piUser = null;        // { uid, username } after Pi.authenticate
  var piReady = false;      // SDK loaded + Pi.init done
  var lastGameState = null; // for leaderboard transition detection

  /* ---------- small helpers ---------- */
  function el(tag, text, className) {
    var node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function loadJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function saveJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode */ }
  }
  function game() { return window.PAPER_CUT || null; }

  /* ---------- panel DOM ---------- */
  var panel = document.getElementById('pi-arena-panel');
  if (!panel) return;

  panel.appendChild(el('h2', 'PAPER CUT Arena'));
  var status = el('p', 'Guest mode — the full game is free to play. Log in with Pi to use your username and the cosmetic shop.', 'status');
  panel.appendChild(status);

  var row = el('div', null, 'row');
  var loginBtn = el('button', 'Log in with Pi');
  var dailyBtn = el('button', 'Daily Challenge: OFF');
  var shareBtn = el('button', 'Share Score');
  row.appendChild(loginBtn);
  row.appendChild(dailyBtn);
  row.appendChild(shareBtn);
  panel.appendChild(row);

  panel.appendChild(el('h3', 'Local Leaderboard'));
  var boardList = el('ol');
  panel.appendChild(boardList);
  panel.appendChild(el('p', 'Scores are stored only on this device (localStorage). They are not a global ranking and carry no prize.', 'note'));

  panel.appendChild(el('h3', 'Cosmetic Shop (Pi)'));
  panel.appendChild(el('p', 'Skins are visual only — no gameplay advantage, no paid entry, no prizes, no gambling.', 'note'));
  var shopBox = el('div', null, 'shop');
  panel.appendChild(shopBox);
  var shopNote = el('p', '', 'note');
  panel.appendChild(shopNote);

  var privacyP = el('p', null, 'note');
  var privacyLink = el('a', 'Privacy Policy');
  privacyLink.href = 'privacy.html';
  privacyP.appendChild(privacyLink);
  panel.appendChild(privacyP);

  function setStatus(text) { status.textContent = text; }

  /* ---------- leaderboard ---------- */
  function renderBoard() {
    var scores = loadJSON(SCORES_KEY, []);
    boardList.textContent = '';
    if (!scores.length) {
      boardList.appendChild(el('li', 'No finished runs yet — become champion or fall trying!'));
      return;
    }
    scores.slice(0, 10).forEach(function (entry) {
      var when = entry.date ? new Date(entry.date).toLocaleDateString() : '';
      boardList.appendChild(el('li',
        entry.name + ' — ' + entry.score + ' pts' +
        (entry.result ? ' (' + entry.result + ')' : '') +
        (when ? ' · ' + when : '')));
    });
  }

  function recordScore(result) {
    var g = game();
    if (!g || typeof g.runScore !== 'function') return;
    var score = g.runScore();
    if (!score || score <= 0) return;
    var scores = loadJSON(SCORES_KEY, []);
    scores.push({
      name: (piUser && piUser.username) ? piUser.username : 'Guest',
      score: score,
      date: new Date().toISOString(),
      result: result
    });
    scores.sort(function (a, b) { return b.score - a.score; });
    saveJSON(SCORES_KEY, scores.slice(0, 50));
    renderBoard();
  }

  /* Poll the game's state; record once when a run ends
   * (transition into 'champion' or 'gameover'). */
  setInterval(function () {
    var g = game();
    if (!g || !g.S) return;
    var state = g.S.state;
    if (state !== lastGameState) {
      if ((state === 'champion' || state === 'gameover') &&
          lastGameState !== null) {
        recordScore(state === 'champion' ? 'Champion' : 'Game over');
      }
      lastGameState = state;
    }
    dailyBtn.textContent = 'Daily Challenge: ' + (g.S.daily ? 'ON' : 'OFF');
  }, 500);

  /* ---------- daily challenge ---------- */
  dailyBtn.addEventListener('click', function () {
    var g = game();
    if (!g || typeof g.toggleDaily !== 'function') {
      setStatus('Daily Challenge is unavailable (game not loaded yet).');
      return;
    }
    if (g.S && g.S.state !== 'title' && g.S.state !== 'champion') {
      setStatus('Daily Challenge can be toggled on the title or champion screen.');
      return;
    }
    var on = g.toggleDaily();
    dailyBtn.textContent = 'Daily Challenge: ' + (on ? 'ON' : 'OFF');
    setStatus(on
      ? 'Daily Challenge ON — today\u2019s seeded tournament. Same seed for everyone today.'
      : 'Daily Challenge OFF — normal tournament.');
  });

  /* ---------- share ---------- */
  shareBtn.addEventListener('click', function () {
    var g = game();
    var text;
    if (g && typeof g.scoreText === 'function') {
      text = g.scoreText();
    } else {
      var scores = loadJSON(SCORES_KEY, []);
      text = scores.length
        ? 'PAPER CUT Arena — my best score: ' + scores[0].score + ' pts. Can you fold better?'
        : 'PAPER CUT Arena — an origami duel game on Pi. Come fold with me!';
    }
    if (navigator.share) {
      navigator.share({ title: 'PAPER CUT Arena', text: text, url: location.href })
        .catch(function () { /* user cancelled */ });
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text + ' ' + location.href).then(
        function () { setStatus('Score copied to clipboard.'); },
        function () { setStatus(text); });
    } else {
      setStatus(text);
    }
  });

  /* ---------- skins / shop ---------- */
  function skinState() {
    return loadJSON(SKINS_KEY, { owned: [], equipped: null });
  }
  function applyEquipped() {
    var state = skinState();
    document.body.className = document.body.className
      .replace(/\bskin-[a-z-]+\b/g, '').trim();
    if (state.equipped && state.owned.indexOf(state.equipped) !== -1) {
      document.body.classList.add('skin-' + state.equipped);
    }
  }

  function renderShop() {
    var state = skinState();
    shopBox.textContent = '';
    (config.skins || []).forEach(function (skin) {
      var card = el('div', null, 'skin');
      card.appendChild(el('strong', skin.name));
      card.appendChild(el('p', skin.blurb, 'note'));
      card.appendChild(el('p', skin.pricePi + ' Pi', 'price'));
      var btn = el('button');
      var owned = state.owned.indexOf(skin.id) !== -1;
      if (owned && state.equipped === skin.id) {
        btn.textContent = 'Equipped';
        btn.disabled = true;
      } else if (owned) {
        btn.textContent = 'Equip';
        btn.addEventListener('click', function () {
          var s = skinState();
          s.equipped = skin.id;
          saveJSON(SKINS_KEY, s);
          applyEquipped();
          renderShop();
        });
      } else {
        btn.textContent = 'Buy for ' + skin.pricePi + ' Pi';
        btn.disabled = !piUser;
        btn.addEventListener('click', function () { buySkin(skin); });
      }
      card.appendChild(btn);
      shopBox.appendChild(card);
    });
    shopNote.textContent = piUser
      ? 'Payments go through Pi. A skin is granted only after the server confirms the completed payment.'
      : 'Shop disabled in guest mode — open this app in Pi Browser and log in with Pi to buy cosmetics. The game itself is fully free.';
  }

  /* ---------- backend calls (TODO: your server) ---------- */
  function postBackend(path, body) {
    /* TODO: implement these endpoints on your backend (see
     * server-example/server.js). They must call the Pi Platform API with
     * your Server API key: POST /v2/payments/{paymentId}/approve and
     * POST /v2/payments/{paymentId}/complete. Never put that key here. */
    return fetch((config.backendUrl || '') + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (res) {
      if (!res.ok) throw new Error('Backend returned ' + res.status + ' for ' + path);
      return res.json().catch(function () { return {}; });
    });
  }

  function onIncompletePaymentFound(payment) {
    /* A previous payment never finished (app closed mid-payment, etc.).
     * Hand it to the backend to complete it so the user is not stuck.
     * TODO: backend must verify the payment on the Pi Platform API before
     * completing/granting anything. */
    if (!payment || !payment.identifier) return;
    var txid = payment.transaction && payment.transaction.txid;
    if (txid) {
      postBackend('/api/payments/complete', {
        paymentId: payment.identifier,
        txid: txid,
        skinId: payment.metadata && payment.metadata.skinId
      }).catch(function () { /* will surface again next login */ });
    }
  }

  function buySkin(skin) {
    if (!piReady || !window.Pi || !piUser) {
      setStatus('Log in with Pi (in Pi Browser) before buying cosmetics.');
      return;
    }
    setStatus('Starting Pi payment for ' + skin.name + '…');
    window.Pi.createPayment({
      amount: skin.pricePi,
      memo: 'PAPER CUT Arena cosmetic: ' + skin.name,
      metadata: { skinId: skin.id }
    }, {
      onReadyForServerApproval: function (paymentId) {
        postBackend('/api/payments/approve', { paymentId: paymentId, skinId: skin.id })
          .catch(function (err) {
            setStatus('Payment approval failed (' + err.message + '). No Pi was taken; the backend must be running to approve payments.');
          });
      },
      onReadyForServerCompletion: function (paymentId, txid) {
        postBackend('/api/payments/complete', { paymentId: paymentId, txid: txid, skinId: skin.id })
          .then(function () {
            var s = skinState();
            if (s.owned.indexOf(skin.id) === -1) s.owned.push(skin.id);
            s.equipped = skin.id;
            saveJSON(SKINS_KEY, s);
            applyEquipped();
            renderShop();
            setStatus(skin.name + ' unlocked and equipped. Thank you!');
          })
          .catch(function (err) {
            setStatus('Payment completion failed (' + err.message + '). Keep your payment ID and contact support; it will also be retried as an incomplete payment on next login.');
          });
      },
      onCancel: function () {
        setStatus('Payment cancelled. No Pi was taken.');
      },
      onError: function (error) {
        setStatus('Payment error: ' + (error && error.message ? error.message : 'unknown error'));
      }
    });
  }

  /* ---------- Pi SDK load + login ---------- */
  function loadSdk() {
    return new Promise(function (resolve, reject) {
      if (window.Pi) { resolve(); return; }
      var script = document.createElement('script');
      script.src = 'https://sdk.minepi.com/pi-sdk.js';
      script.onload = function () { window.Pi ? resolve() : reject(new Error('Pi SDK missing')); };
      script.onerror = function () { reject(new Error('Pi SDK failed to load')); };
      document.head.appendChild(script);
    });
  }

  function guestMode(reason) {
    piUser = null;
    loginBtn.disabled = false;
    loginBtn.textContent = 'Log in with Pi';
    setStatus('Guest mode' + (reason ? ' (' + reason + ')' : '') +
      ' — the full game is free to play. Pi login and the cosmetic shop need Pi Browser.');
    renderShop();
  }

  loginBtn.addEventListener('click', function () {
    loginBtn.disabled = true;
    setStatus('Connecting to Pi…');
    loadSdk()
      .then(function () {
        window.Pi.init({ version: '2.0', sandbox: !!config.sandbox });
        piReady = true;
        return window.Pi.authenticate(['username', 'payments'], onIncompletePaymentFound);
      })
      .then(function (auth) {
        piUser = auth && auth.user ? auth.user : null;
        if (!piUser) throw new Error('no user returned');
        loginBtn.textContent = 'Logged in as ' + piUser.username;
        loginBtn.disabled = true;
        setStatus('Welcome, ' + piUser.username + '! Daily Challenge, leaderboard and the cosmetic shop are ready.');
        renderShop();
      })
      .catch(function (err) {
        guestMode(err && err.message ? err.message : 'Pi unavailable');
      });
  });

  /* Initial paint (guest mode until login succeeds). */
  renderBoard();
  applyEquipped();
  renderShop();
})();
