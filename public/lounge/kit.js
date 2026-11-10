/* Shared kit for the Game Zone's games: header with EXIT, how-to-play screen, sounds, game-over screen and the leaderboard. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const store = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let ac = null, soundOn = store.get("lounge.sound", true);
  function audio() { if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} if (ac && ac.state === "suspended") ac.resume(); }
  function tone(f, v, t, type, f2) { if (!ac || !soundOn) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type || "sine"; o.frequency.setValueAtTime(f, ac.currentTime); if (f2) o.frequency.exponentialRampToValueAtTime(f2, ac.currentTime + t);
    g.gain.setValueAtTime(v, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + t); o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + t + 0.03); }
  function noise(v, t, freq) { if (!ac || !soundOn) return; const n = Math.floor(ac.sampleRate * t), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = "bandpass"; f.frequency.value = freq || 1200; g.gain.value = v; s.connect(f); f.connect(g); g.connect(ac.destination); s.start(); }
  const SFX = { hit: (k) => { tone(700 + Math.random() * 300, 0.12 * (k || 1), 0.05, "triangle"); noise(0.18 * (k || 1), 0.04, 2500); }, wall: (k) => tone(180, 0.14 * (k || 1), 0.08, "sine", 110), good: () => [660, 880].forEach((f, i) => setTimeout(() => tone(f, 0.09, 0.16, "triangle"), i * 90)),
    bad: () => tone(260, 0.12, 0.25, "square", 130), win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.12, i === 3 ? 0.7 : 0.18, "triangle"), i * 130)), tick: () => tone(1200, 0.05, 0.03, "square") };

  /* ---------- leaderboard: shared for everyone when the station has its database switched on, otherwise kept on this device ---------- */
  const GAMES = { airhockey: { dir: "desc", unit: "goal margin" }, darts: { dir: "asc", unit: "darts" }, bowling: { dir: "desc", unit: "pins" }, checkers: { dir: "asc", unit: "moves" }, chess: { dir: "asc", unit: "moves" }, showdown: { dir: "desc", unit: "points" } };
  const myName = () => String(store.get("ssz.name", "") || localStorage.getItem("ssz.name") || "").replace(/^"|"$/g, "").slice(0, 16);
  const sortRows = (game, rows) => rows.sort((a, b) => (GAMES[game].dir === "asc" ? a.score - b.score : b.score - a.score)).slice(0, 10);
  const SCORES = {
    async top(game) { const local = store.get("ssz.scores." + game, []);
      try { const r = await fetch("/api/scores?game=" + game), d = await r.json(); if (d && d.shared && Array.isArray(d.rows)) return { shared: true, rows: sortRows(game, d.rows.map((x) => ({ name: String(x.name), score: +x.score }))) }; } catch (e) {}
      return { shared: false, rows: sortRows(game, local.slice()) }; },
    async submit(game, score) { const name = myName() || "PLAYER", local = store.get("ssz.scores." + game, []); local.push({ name, score, t: Date.now() }); store.set("ssz.scores." + game, sortRows(game, local));
      try { await fetch("/api/scores", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ game, name, score }) }); } catch (e) {} },
    async html(game, mine) { const d = await SCORES.top(game), u = GAMES[game].unit; if (!d.rows.length) return '<p class="kNote">NO SCORES YET. BE THE FIRST.</p>';
      let hit = false; return '<table class="kTop">' + d.rows.map((r, i) => { const me = !hit && mine != null && r.score === mine && r.name === (myName() || "PLAYER"); if (me) hit = true; return "<tr" + (me ? ' class="me"' : "") + "><td>" + (i + 1) + "</td><td>" + esc(r.name) + "</td><td>" + r.score + " " + u + "</td></tr>"; }).join("") + "</table>" +
        '<p class="kNote">' + (d.shared ? "STATION LEADERBOARD: EVERYONE SEES THIS" : "SCORES ON THIS DEVICE (SHARED BOARD NOT SWITCHED ON YET)") + "</p>"; },
  };

  /* ---------- online play: two people in the same party open the same game; the lower party id hosts (seat 0) ---------- */
  let cfg = null, NET = { on: false, seat: -1, opp: null, name: "", waiting: false };
  const MP = () => window.SSZ_MP;
  function netSend(type, data) { if (MP() && cfg) MP().send(cfg.game + ":" + type, data); }
  function netArrive(auto) { if (!cfg || !cfg.onNet) return; if ((!MP() || !MP().inParty()) && auto && (netArrive.n = (netArrive.n || 0) + 1) < 24) return setTimeout(() => netArrive(true), 500); // the party may still be connecting
    if (!MP() || !MP().inParty()) { if (MP()) MP().open(); say2("To play a friend: make or join a party with PLAY WITH FRIENDS, then press ONLINE again."); return; }
    NET.waiting = true; $("kOv").hidden = true; if (cfg.onPause) cfg.onPause(false); say2("Waiting for your friend to open " + cfg.title + "... (they can press the same button, or JOIN on your invite)"); netSend("hi", { n: MP().me().name }); MP().send("invite", cfg.game); }
  setInterval(() => { if (NET.waiting && !NET.on && MP() && MP().inParty()) netSend("hi", { n: MP().me().name }); }, 2500); // keep knocking until the friend's page is ready
  const whoIs = (m) => (m.data && m.data.n) || (m.name && m.name !== "?" ? m.name : ((MP().peers().find((p) => p.id === m.from) || {}).name || "FRIEND"));
  function netBegin(seat, opp, name) { NET = { on: true, seat, opp, name, waiting: false }; $("kOv").hidden = true; SFX.good(); cfg.onNet(seat, name); }
  const say2 = (t) => { const m = $("kMsg"); if (m) m.textContent = t; };
  addEventListener("ssz-mp", (e) => { const m = e.detail; if (!cfg || !m || typeof m.type !== "string") return; if (m.type === "here" && m.data === cfg.game) return netArrive();
    if (!m.type.startsWith(cfg.game + ":")) return; const t = m.type.slice(cfg.game.length + 1), me = MP().me(); if (!me) return;
    if (t === "hi") { if (NET.on) return; if (!NET.waiting) return MP().toast(whoIs(m) + " is waiting to play " + cfg.title + " with you.", { text: "PLAY", fn: netArrive }, 12000); if (me.id < m.from) { netSend("start", { guest: m.from, n: me.name }); netBegin(0, m.from, whoIs(m)); } else netSend("hi", { n: me.name }); }
    else if (t === "start") { if (!NET.on && m.data && m.data.guest === me.id) netBegin(1, m.from, whoIs(m)); }
    else if (!NET.on || m.from !== NET.opp) return;
    else if (t === "quit") { NET.on = false; say2(m.name + " left the game."); if (cfg.onNetEnd) cfg.onNetEnd(); }
    else if (t === "again") { $("kOv").hidden = true; cfg.onNet(NET.seat, NET.name); }
    else if (cfg.onMsg) cfg.onMsg(t, m.data); });
  addEventListener("pagehide", () => { if (NET.on) netSend("quit"); });
  setTimeout(() => { if (/[?&]online=1/.test(location.search)) netArrive(true); }, 900);

  /* ---------- page furniture ---------- */
  function page(c) {
    cfg = c; document.title = c.title + " · Game Zone";
    const h = document.createElement("div"); h.className = "kHead";
    h.innerHTML = '<a class="kExit px" href="index.html" title="Exit to the Game Zone">&#10005; EXIT</a><div class="kTitle">' + esc(c.title) + '</div><div class="kScore" id="kScore"></div><button class="kBtn px" id="kHowBtn">HOW TO PLAY</button><button class="kBtn px" id="kSnd"></button>';
    document.body.appendChild(h);
    const m = document.createElement("div"); m.className = "kMsg"; m.id = "kMsg"; document.body.appendChild(m);
    const ov = document.createElement("div"); ov.className = "kOv"; ov.id = "kOv"; document.body.appendChild(ov);
    const snd = $("kSnd"), paint = () => (snd.textContent = "SOUND: " + (soundOn ? "ON" : "OFF")); paint(); snd.onclick = () => { soundOn = !soundOn; store.set("lounge.sound", soundOn); paint(); };
    $("kHowBtn").onclick = () => intro(true);
    intro(false);
  }
  async function intro(resume) {
    const ov = $("kOv"); ov.hidden = false; if (cfg.onPause) cfg.onPause(true);
    ov.innerHTML = '<div class="kCard px"><h1>' + esc(cfg.title) + "</h1><p>" + esc(cfg.sub || "") + '</p><h2>HOW TO PLAY</h2><ul class="kHow">' + cfg.how.map((l) => "<li>" + esc(l) + "</li>").join("") + "</ul>" +
      (resume ? "" : '<h2>YOUR NAME (FOR THE LEADERBOARD)</h2><input class="kName" id="kName" maxlength="16" placeholder="PLAYER" value="' + esc(myName()) + '">') +
      '<div><button class="kGo px" id="kPlay">' + (resume ? "BACK TO THE GAME" : cfg.onNet ? "PLAY VS CPU" : "PLAY") + "</button>" + (!resume && cfg.onNet ? '<button class="kGo px" id="kOnline" style="background:var(--green)">PLAY A FRIEND ONLINE</button>' : "") + '</div><h2>TOP SCORES</h2><div id="kBoard"><p class="kNote">LOADING...</p></div></div>';
    $("kPlay").onclick = () => { audio(); const n = $("kName"); if (n && n.value.trim()) store.set("ssz.name", n.value.trim().slice(0, 16)); ov.hidden = true; if (cfg.onPause) cfg.onPause(false); if (!resume) { if (NET.on) { netSend("quit"); NET.on = false; } NET.waiting = false; cfg.onStart(); } };
    if ($("kOnline")) $("kOnline").onclick = () => { audio(); const n = $("kName"); if (n && n.value.trim()) store.set("ssz.name", n.value.trim().slice(0, 16)); netArrive(); };
    $("kBoard").innerHTML = await SCORES.html(cfg.game);
  }
  async function over(titleText, text, score, won) {
    const ov = $("kOv"); ov.hidden = false; won ? SFX.win() : SFX.bad(); if (won) confetti();
    ov.innerHTML = '<div class="kCard px"><h1>' + esc(titleText) + "</h1><p>" + esc(text) + '</p><div><button class="kGo px" id="kAgain">PLAY AGAIN</button><a class="kGo alt px" href="index.html" style="text-decoration:none;display:inline-block">ALL GAMES</a></div><h2>TOP SCORES</h2><div id="kBoard"><p class="kNote">LOADING...</p></div></div>';
    $("kAgain").onclick = () => { audio(); ov.hidden = true; if (NET.on) { netSend("again"); cfg.onNet(NET.seat, NET.name); } else cfg.onStart(); };
    if (NET.on) score = null; // only games against the CPU count for the leaderboard
    if (score != null) await SCORES.submit(cfg.game, score);
    try { window.SSZ_MEM && SSZ_MEM.log("lounge", "game", { mode: cfg.title.toLowerCase(), won: !!won, text }, (won ? "won at " : "played ") + cfg.title.toLowerCase() + " in the Game Zone: " + text); } catch (e) {}
    $("kBoard").innerHTML = await SCORES.html(cfg.game, score);
  }
  function confetti() { const box = document.createElement("div"); box.className = "kConf"; const cols = ["#ffd43b", "#ff7ad9", "#6fe3ff", "#63e08b", "#ff4f5e"];
    for (let i = 0; i < 70; i++) { const p = document.createElement("i"); p.style.cssText = "left:" + Math.random() * 100 + "%;background:" + cols[i % 5] + ";animation-delay:" + Math.random() * 0.5 + "s;animation-duration:" + (1.6 + Math.random() * 1.4) + "s;width:" + (6 + Math.random() * 6) + "px;height:" + (6 + Math.random() * 8) + "px"; box.appendChild(p); }
    document.body.appendChild(box); setTimeout(() => box.remove(), 3600); }
  // fit a canvas with a fixed logical size into the stage, sharp on any screen; returns a function mapping pointer events to logical coordinates
  function fitCanvas(cv, W, H) {
    const fit = () => { const st = cv.parentElement.getBoundingClientRect(), k = Math.min(st.width / W, st.height / H), dpr = Math.min(2, window.devicePixelRatio || 1); cv.style.width = W * k + "px"; cv.style.height = H * k + "px"; cv.width = Math.round(W * k * dpr); cv.height = Math.round(H * k * dpr); cv.getContext("2d").setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); };
    fit(); addEventListener("resize", fit);
    return (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
  }
  window.KIT = { net: () => NET, send: netSend, $, store, audio, tone, noise, SFX, SCORES, page, over, fitCanvas, say: (t) => { const m = $("kMsg"); if (m) m.textContent = t; }, score: (t) => { const s = $("kScore"); if (s) s.innerHTML = t; }, paused: () => !$("kOv").hidden, name: myName };
})();
