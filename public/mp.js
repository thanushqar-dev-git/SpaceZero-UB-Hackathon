// PARTY: multiplayer for the whole station. One script, loaded in every room.
// A party is a group of friends who share a code. Everyone in the party hears everyone else's messages through a
// realtime channel (Supabase Realtime on the live site; a tiny relay built into server.js when run on a laptop).
// Rooms use it through window.SSZ_MP: send(type, data), and they listen for the "ssz-mp" event.
(function () {
  "use strict";
  if (window.SSZ_MP) return;
  const path = location.pathname;
  const ROOM = /\/garage\//.test(path) ? "garage" : /\/overclock\/versus/.test(path) ? "versus" : /\/overclock\//.test(path) ? "overclock" : /\/lounge\//.test(path) ? "lounge" : /\/sky\//.test(path) ? "sky" : "station";
  const BASE = ROOM === "station" ? "" : "../";
  const ROOM_NAME = { station: "main deck", overclock: "OVERCLOCK", versus: "OVERCLOCK versus", garage: "Garage", lounge: "Game Zone", sky: "star map" };
  const COLORS = ["#6fe3ff", "#ff7ad9", "#ffd43b", "#63e08b", "#ff9a3c", "#b07cff", "#ff4f5e", "#9be7ff"];
  const KEY = "ssz.party", rid = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");
  // The party lives in this TAB (sessionStorage), not the whole browser: two tabs or windows on one computer are two different players.
  // (It used to be shared, so a second tab silently became the same player as the first and nobody ever "joined".)
  let P = null; try { P = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) {} try { localStorage.removeItem(KEY); } catch (e) {}
  let myName = ""; try { myName = localStorage.getItem("ssz.name") || ""; } catch (e) {}
  const save = () => { try { P ? sessionStorage.setItem(KEY, JSON.stringify(P)) : sessionStorage.removeItem(KEY); } catch (e) {} };
  const peers = new Map(); // id -> {id,name,color,room,t,state}
  // you keep one identity on this device, so friends can find you again
  let UID = ""; try { UID = localStorage.getItem("ssz.uid") || ""; if (!UID) { UID = rid(10); localStorage.setItem("ssz.uid", UID); } } catch (e) { UID = rid(10); }
  let friends = {}; try { friends = JSON.parse(localStorage.getItem("ssz.friends")) || {}; } catch (e) {}
  const saveFriends = () => { try { localStorage.setItem("ssz.friends", JSON.stringify(friends)); } catch (e) {} };
  const online = new Map(); let lobby = null; // uid -> {name, t}: friends who have the site open right now
  let cfg = null, tx = null, status = "idle", chat = [];
  try { chat = JSON.parse(sessionStorage.getItem("ssz.party.chat")) || []; } catch (e) {}
  const emit = (name, detail) => dispatchEvent(new CustomEvent(name, { detail }));

  /* ---------- transports ---------- */
  function relayTx(code, onMsg, onUp) {
    let ws, dead = false, timer;
    const open = () => { ws = new WebSocket((location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/mp?room=" + code);
      ws.onopen = () => onUp(true); ws.onmessage = (e) => { try { onMsg(JSON.parse(e.data)); } catch (x) {} };
      ws.onclose = () => { onUp(false); if (!dead) timer = setTimeout(open, 1500); }; };
    open();
    return { send: (m) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); }, close: () => { dead = true; clearTimeout(timer); try { ws.close(); } catch (e) {} } };
  }
  function loadScript(src) { return new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  async function supabaseTx(code, onMsg, onUp) {
    if (!window.supabase) await loadScript("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js");
    const sb = window.__sszSb || (window.__sszSb = window.supabase.createClient(cfg.url, cfg.key, { auth: { persistSession: false }, realtime: { params: { eventsPerSecond: 30 } } }));
    const ch = sb.channel("ssz-party-" + code, { config: { broadcast: { self: false, ack: false } } });
    ch.on("broadcast", { event: "m" }, (e) => onMsg(e.payload)).subscribe((st) => onUp(st === "SUBSCRIBED"));
    return { send: (m) => { ch.send({ type: "broadcast", event: "m", payload: m }); }, close: () => { try { sb.removeChannel(ch); } catch (e) {} } };
  }

  /* ---------- party ---------- */
  function onMsg(m) {
    if (!m || !P || m.f === P.id || typeof m.f !== "string") return;
    if (m.t === "hi") {
      const was = peers.has(m.f); peers.set(m.f, Object.assign(peers.get(m.f) || {}, { id: m.f, name: String(m.n || "?").slice(0, 14), color: m.c, room: m.r, u: typeof m.u === "string" ? m.u.slice(0, 12) : "", t: Date.now() }));
      const pr = peers.get(m.f); if (pr.u && banned.has(pr.u) && P.id[0] === "0") { send("kick", m.f); peers.delete(m.f); return; }
      if (pr.u) for (const [oid, o] of peers) if (oid !== m.f && o.u === pr.u) peers.delete(oid);
      if (pr.u && pr.u !== UID) { const isNew = !friends[pr.u]; friends[pr.u] = { name: pr.name, t: Date.now() }; saveFriends(); if (isNew) lobbyUp(); }
      if (!was) { if (!seen.has(m.f)) toast(pr.name + " joined the party", null); seen.add(m.f); hello(); emit("ssz-mp-peers"); paint(); } else if (panel && !panel.hidden) paintMembers();
      return;
    }
    if (m.t === "bye") { const p = peers.get(m.f); if (p && m.d === "left") { peers.delete(m.f); emit("ssz-mp-peers"); paint(); } else if (p) p.t = Date.now() - 9000; return; } // they may only be changing rooms: give them a few seconds to come back
    if (m.t === "kick") { if (m.d === P.id && m.f[0] === "0") { leave(); toast("The party admin removed you from the party.", null, 6000); } else if (m.f[0] === "0" && peers.delete(m.d)) { emit("ssz-mp-peers"); paint(); } return; }
    const from = peers.get(m.f) || { id: m.f, name: "?" };
    if (m.t === "chat") { addChat(from.name, String(m.d || "").slice(0, 200), from.color); return; }
    if (m.t === "invite") { invite(from, m.d); return; }
    emit("ssz-mp", { type: m.t, data: m.d, from: m.f, name: from.name, color: from.color });
  }
  const send = (t, d) => { if (tx && P) tx.send({ t, d, f: P.id }); };
  const hello = () => { if (tx && P) tx.send({ t: "hi", f: P.id, n: P.name, c: P.color, r: ROOM, u: UID }); };
  const seen = new Set(), banned = new Set();
  /* ---------- friends: a lobby channel shows which of your friends are on the site, and carries party invites to them ---------- */
  function onLobby(m) { if (!m || m.u === UID || typeof m.u !== "string") return;
    if (m.t === "here") { if (friends[m.u]) { const was = online.has(m.u); online.set(m.u, { name: String(m.n || "?").slice(0, 14), t: Date.now() }); friends[m.u].name = online.get(m.u).name; if (!was && panel && !panel.hidden) paint(); } return; }
    if (m.t === "pinv" && m.to === UID && /^[A-Z0-9]{4,5}$/.test(m.code || "")) { beep(); toast(String(m.n || "A friend").slice(0, 14) + " invited you to their party.", { text: "JOIN", fn: () => { if (P) leave(); start(m.code, false); open(true); } }, 30000); } }
  const lobbyHi = () => { if (lobby) lobby.send({ t: "here", u: UID, n: myName || (P && P.name) || "PLAYER" }); };
  async function lobbyUp() { if (lobby || !(P || Object.keys(friends).length)) return; if (!cfg) { try { cfg = await (await fetch(BASE + "api/mp-config")).json(); } catch (e) { cfg = { mode: "off" }; } } if (cfg.mode === "off" || lobby) return;
    try { lobby = { send() {} }; lobby = cfg.mode === "supabase" ? await supabaseTx("LOBBY", onLobby, (ok) => ok && lobbyHi()) : relayTx("LOBBY", onLobby, (ok) => ok && lobbyHi()); } catch (e) { lobby = null; } }
  setInterval(() => { lobbyHi(); const now = Date.now(); let ch = false; for (const [u, o] of online) if (now - o.t > 16000) { online.delete(u); ch = true; } if (ch && panel && !panel.hidden) paint(); }, 6000);
  function beep() { try { const a = beep.a || (beep.a = new (window.AudioContext || window.webkitAudioContext)()); [880, 1175].forEach((f, i) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0.08, a.currentTime + i * 0.12); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + i * 0.12 + 0.2); o.connect(g); g.connect(a.destination); o.start(a.currentTime + i * 0.12); o.stop(a.currentTime + i * 0.12 + 0.22); }); } catch (e) {} }
  async function connect() {
    if (!P) return; status = "connecting"; paint();
    if (!cfg) { try { cfg = await (await fetch(BASE + "api/mp-config")).json(); } catch (e) { cfg = { mode: "off" }; } }
    if (cfg.mode === "off") { status = "off"; paint(); return; }
    const up = (ok) => { status = ok ? "on" : "connecting"; if (ok) hello(); paint(); emit("ssz-mp-status"); };
    try { tx = cfg.mode === "supabase" ? await supabaseTx(P.code, onMsg, up) : relayTx(P.code, onMsg, up); } catch (e) { status = "error"; paint(); }
  }
  function start(code, host) {
    myName = (document.getElementById("mpName") ? document.getElementById("mpName").value : myName).trim().slice(0, 14) || "PLAYER" + Math.floor(Math.random() * 90 + 10);
    try { localStorage.setItem("ssz.name", myName); } catch (e) {}
    try { if (host) localStorage.setItem("ssz.hosted", code); else if (localStorage.getItem("ssz.hosted") === code) host = true; } catch (e) {}
    P = { code, id: (host ? "0" : "1") + rid(7), name: myName, color: COLORS[Math.floor(Math.random() * COLORS.length)] }; save(); connect(); lobbyUp();
    if (!host) setTimeout(() => { if (P && P.code === code && status === "on" && !peers.size) toast("Nobody else is in party " + code + " right now. Check the code with your friend.", null, 7000); }, 7000);
  }
  function leave() { send("bye", "left"); if (tx) tx.close(); tx = null; P = null; save(); peers.clear(); status = "idle"; chat = []; saveChat(); emit("ssz-mp-peers"); paint(); }
  setInterval(() => { if (!P || status !== "on") return; hello(); let gone = false; const now = Date.now(); for (const [id, p] of peers) if (now - p.t > 15000) { peers.delete(id); gone = true; } if (gone) { emit("ssz-mp-peers"); paint(); } }, 2000);
  addEventListener("pagehide", () => send("bye"));

  /* ---------- UI ---------- */
  const css = `
.mpBtn{position:fixed;right:max(14px,env(safe-area-inset-right,0px));bottom:calc(max(14px,env(safe-area-inset-bottom,0px)) + 62px);z-index:8999;display:flex;align-items:center;gap:7px;padding:6px 11px;background:#1c1a33;color:#f1ecdc;font-family:"Tiny5","Courier New",monospace;font-size:15px;letter-spacing:.05em;cursor:pointer;border:3px solid #050410;box-shadow:inset -3px -3px 0 #0006,0 4px 0 #050410;font-synthesis:none}
.mpBtn:hover,.mpBtn:focus-visible{background:#262448;outline:none}
.mpBtn i{width:8px;height:8px;background:#6f6a92}.mpBtn.on i{background:#63e08b;box-shadow:0 0 8px #63e08b}.mpBtn.wait i{background:#ffd43b}
.mpBtn b{font-weight:400;color:#63e08b}
.mpOnStation.mpBtn{}
@media (max-width:1180px){.mpOnStation.mpBtn{bottom:calc(max(14px,env(safe-area-inset-bottom,0px)) + 126px)}}
.mpPanel{position:fixed;right:max(14px,env(safe-area-inset-right,0px));bottom:max(14px,env(safe-area-inset-bottom,0px));z-index:9003;width:min(360px,calc(100vw - 28px));max-height:min(600px,calc(100dvh - 40px));display:flex;flex-direction:column;background:rgba(14,13,30,.97);color:#f1ecdc;border:4px solid #050410;box-shadow:0 0 0 2px #63e08b66,0 6px 0 #050410;font-family:"Tiny5","Courier New",monospace;font-synthesis:none}
.mpPanel[hidden],.mpBtn[hidden]{display:none}
.mpHead{display:flex;align-items:center;gap:8px;padding:8px 12px;background:#1c1a33;border-bottom:3px solid #050410;font-size:17px;letter-spacing:.06em}
.mpHead small{font-family:VT323,monospace;font-size:15px;color:#8f8ab0;margin-left:auto}
.mpX{background:none;border:0;color:#f1ecdc;font:inherit;font-size:22px;cursor:pointer;padding:0 4px}
.mpBody{padding:10px 12px;display:flex;flex-direction:column;gap:8px;overflow-y:auto}
.mpBody p{margin:0;font-family:VT323,monospace;font-size:18px;line-height:1.1;color:#cfcbe6}
.mpBody input{background:#0b0a18;color:#f1ecdc;border:3px solid #050410;padding:7px 9px;font-family:VT323,monospace;font-size:20px;outline:none;min-width:0;width:100%;box-sizing:border-box}
.mpBody input:focus{border-color:#63e08b}
.mpRow{display:flex;gap:8px}
.mpB{flex:1;background:#63e08b;color:#050410;border:3px solid #050410;box-shadow:0 3px 0 #050410;font:inherit;font-size:14px;letter-spacing:.04em;padding:8px 6px;cursor:pointer}
.mpB.alt{background:#262448;color:#f1ecdc}.mpB.red{background:#ff4f5e}.mpB:disabled{opacity:.45;cursor:default}
.mpCode{font-size:34px;letter-spacing:.2em;color:#ffd43b;text-align:center;background:#0b0a18;border:3px solid #050410;padding:4px;user-select:all;-webkit-user-select:all}
.mpAdm{font-style:normal;font-size:9px;color:#ffd43b;border:1px solid #ffd43b;padding:0 4px;margin-left:4px}.mpKick{margin-left:6px;background:none;border:1px solid #ff4f5e;color:#ff4f5e;font:inherit;font-size:9px;padding:1px 5px;cursor:pointer}.mpFr0{font-size:11px!important;color:#6f6a92!important}.mpMem{display:flex;flex-direction:column;gap:3px}
.mpMem div{display:flex;align-items:center;gap:7px;font-family:VT323,monospace;font-size:18px;line-height:1}
.mpMem i{width:10px;height:10px;flex:none}.mpMem small{margin-left:auto;color:#8f8ab0;font-size:15px}
.mpGames{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.mpChat{height:110px;min-height:64px;flex:none;overflow-y:auto;background:#0b0a18;border:3px solid #050410;padding:5px 7px;font-family:VT323,monospace;font-size:17px;line-height:1.1}
.mpChat b{font-weight:400}
.mpToast{position:fixed;left:50%;top:max(110px,env(safe-area-inset-top,0px));transform:translate(-50%,-14px);opacity:0;z-index:9004;display:flex;gap:10px;align-items:center;max-width:min(460px,calc(100vw - 24px));padding:8px 12px;background:rgba(14,13,30,.97);border:3px solid #050410;box-shadow:0 0 0 2px #63e08b,0 5px 0 #050410;color:#f1ecdc;font-family:VT323,monospace;font-size:19px;line-height:1.05;transition:opacity .25s,transform .3s;pointer-events:none}
.mpToast.on{opacity:1;transform:translate(-50%,0);pointer-events:auto}
.mpToast button{flex:none;background:#63e08b;color:#050410;border:3px solid #050410;font-family:"Tiny5",monospace;font-size:14px;padding:5px 9px;cursor:pointer}
body.driving .mpBtn,html.phone.fighting .mpBtn{display:none}
@media (max-width:760px),(max-height:500px){.mpBtn,.mpOnStation.mpBtn{top:calc(42% + 46px);bottom:auto;right:0;padding:5px 6px;border-right:0;font-size:12px}.mpBtn span{display:none}.mpPanel{left:max(6px,env(safe-area-inset-left,0px));right:max(6px,env(safe-area-inset-right,0px));width:auto}}
`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  const btn = document.createElement("button"); btn.className = "mpBtn" + (ROOM === "station" ? " mpOnStation" : ""); btn.id = "mpBtn"; btn.title = "Play with friends: make a party and share the code";
  const panel = document.createElement("section"); panel.className = "mpPanel"; panel.id = "mpPanel"; panel.hidden = true; panel.setAttribute("aria-label", "Party: play with friends");
  document.body.appendChild(btn); document.body.appendChild(panel);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function paint() {
    const n = peers.size + 1;
    btn.className = "mpBtn" + (ROOM === "station" ? " mpOnStation" : "") + (P && status === "on" ? " on" : P ? " wait" : "");
    btn.innerHTML = "<i></i><span>" + (P ? "PARTY " : "PLAY WITH FRIENDS") + "</span>" + (P ? "<b>" + n + "</b>" : "");
    if (panel.hidden) return;
    let h = '<div class="mpHead">PARTY<small>' + (P ? (status === "on" ? "connected" : status === "off" ? "not set up" : "connecting...") : "play with friends") + '</small><button class="mpX" id="mpX" aria-label="Close">&times;</button></div><div class="mpBody">';
    if (status === "off") h += "<p>Online play isn't switched on for this site yet. The site owner needs to add the Supabase keys (SUPABASE_URL and SUPABASE_ANON_KEY).</p>" + (P ? '<button class="mpB red" id="mpLeave">LEAVE PARTY</button>' : "");
    else if (!P) h += '<p>Make a party and send the code to your friends. Then play pool, race or duel from any device.</p><input id="mpName" maxlength="14" placeholder="Your name" value="' + esc(myName) + '"><button class="mpB" id="mpNew">CREATE A PARTY</button><div class="mpRow"><input id="mpCodeIn" maxlength="12" placeholder="CODE" style="text-transform:uppercase;letter-spacing:.2em"><button class="mpB alt" id="mpJoin">JOIN</button></div>';
    else h += '<div class="mpCode" title="Share this code">' + P.code + '</div><div class="mpRow"><button class="mpB alt" id="mpCopy">COPY INVITE LINK</button><button class="mpB red" id="mpLeave" style="flex:0 0 auto">LEAVE</button></div><div class="mpMem" id="mpMem"></div>' +
      '<p>Invite the party to play:</p><div class="mpGames"><button class="mpB" data-g="pool">POOL</button><button class="mpB" data-g="airhockey">AIR HOCKEY</button><button class="mpB" data-g="darts">DARTS</button><button class="mpB" data-g="bowling">BOWLING</button><button class="mpB" data-g="checkers">CHECKERS</button><button class="mpB" data-g="chess">CHESS</button><button class="mpB" data-g="showdown">SHOWDOWN</button><button class="mpB" data-g="race">RACE</button><button class="mpB" data-g="versus">VERSUS DUEL</button><button class="mpB alt" data-g="station">MEET ON DECK</button></div>' +
      '<div class="mpChat" id="mpChat"></div><form class="mpRow" id="mpChatF" autocomplete="off"><input id="mpChatIn" maxlength="200" placeholder="Say something"><button class="mpB" style="flex:0 0 auto">SEND</button></form>';
    if (status !== "off") h += friendsHtml();
    panel.innerHTML = h + "</div>"; wireFriends(); lobbyUp();
    const $ = (id) => document.getElementById(id);
    $("mpX").onclick = () => open(false);
    if ($("mpNew")) $("mpNew").onclick = () => start(rid(4), true);
    if ($("mpJoin")) $("mpJoin").onclick = () => { const c = $("mpCodeIn").value.toUpperCase().replace(/[^A-Z0-9]/g, ""); if (c.length >= 4) start(c, false); else $("mpCodeIn").focus(); };
    if ($("mpLeave")) $("mpLeave").onclick = leave;
    if ($("mpCopy")) $("mpCopy").onclick = () => { const u = location.origin + location.pathname.replace(/(overclock|garage|lounge|sky)\/.*$/, "") + "?party=" + P.code; (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => ($("mpCopy").textContent = "COPIED!"), () => prompt("Copy this link:", u)); };
    panel.querySelectorAll("[data-g]").forEach((b) => (b.onclick = () => { send("invite", b.dataset.g); setTimeout(() => send("invite", b.dataset.g), 200); b.textContent = "INVITING..."; setTimeout(() => go(b.dataset.g), 600); }));
    if ($("mpChatF")) { $("mpChatF").onsubmit = (e) => { e.preventDefault(); const v = $("mpChatIn").value.trim(); if (!v) return; $("mpChatIn").value = ""; send("chat", v); addChat(P.name, v, P.color); }; paintMembers(); paintChat(); }
  }
  function paintMembers() { const el = document.getElementById("mpMem"); if (!el || !P) return;
    el.innerHTML = [{ name: P.name + " (you)", color: P.color, room: ROOM }].concat([...peers.values()]).map((p) => '<div><i style="background:' + esc(p.color || "#888") + '"></i>' + esc(p.name) + ((p.id || P.id)[0] === "0" ? ' <em class="mpAdm">ADMIN</em>' : "") + "<small>" + (ROOM_NAME[p.room] || "") + "</small>" + (p.id && P.id[0] === "0" ? '<button class="mpKick" data-kick="' + esc(p.id) + '" title="Remove from the party">KICK</button>' : "") + "</div>").join("") + (peers.size ? "" : "<div><small style='margin:0'>Waiting for friends to join with the code...</small></div>");
    el.querySelectorAll("[data-kick]").forEach((b) => (b.onclick = () => { const k = peers.get(b.dataset.kick); if (k && k.u) banned.add(k.u); send("kick", b.dataset.kick); peers.delete(b.dataset.kick); paint(); })); }
  function friendsHtml() { const ids = Object.keys(friends).sort((a, b) => (online.has(b) - online.has(a)) || friends[b].t - friends[a].t).slice(0, 12); if (!ids.length) return '<p class="mpFr0">FRIENDS: anyone you party with is saved here, so next time you can invite them in one tap.</p>';
    const inParty = new Set([...peers.values()].map((p) => p.u));
    return '<p style="margin-bottom:2px">Friends</p><div class="mpMem mpFr">' + ids.map((u) => { const on = online.has(u), here = inParty.has(u); return '<div><i style="background:' + (here ? "#63e08b" : on ? "#ffd43b" : "#4a4666") + '"></i>' + esc(friends[u].name) + "<small>" + (here ? "in your party" : on ? "online" : "offline") + "</small>" + (on && !here && P && status === "on" ? '<button class="mpKick" style="color:#63e08b;border-color:#63e08b" data-finv="' + u + '">INVITE</button>' : "") + '<button class="mpKick" data-fdel="' + u + '" title="Remove friend">&times;</button></div>'; }).join("") + "</div>"; }
  function wireFriends() { panel.querySelectorAll("[data-finv]").forEach((b) => (b.onclick = () => { if (lobby && P) { lobby.send({ t: "pinv", u: UID, to: b.dataset.finv, code: P.code, n: P.name }); b.textContent = "SENT"; } })); panel.querySelectorAll("[data-fdel]").forEach((b) => (b.onclick = () => { delete friends[b.dataset.fdel]; saveFriends(); paint(); })); }
  function paintChat() { const el = document.getElementById("mpChat"); if (!el) return; el.innerHTML = chat.map((c) => '<div><b style="color:' + esc(c.c || "#fff") + '">' + esc(c.n) + ":</b> " + esc(c.m) + "</div>").join("") || "<div style='color:#6f6a92'>Party chat</div>"; el.scrollTop = el.scrollHeight; }
  const saveChat = () => { try { sessionStorage.setItem("ssz.party.chat", JSON.stringify(chat.slice(-40))); } catch (e) {} };
  function addChat(n, m, c) { chat.push({ n, m, c }); if (chat.length > 40) chat.shift(); saveChat(); if (panel.hidden) toast(n + ": " + m, null); else paintChat(); }
  const DEST = { showdown: "lounge/showdown.html?online=1", chess: "lounge/chess.html?online=1", airhockey: "lounge/airhockey.html?online=1", darts: "lounge/darts.html?online=1", bowling: "lounge/bowling.html?online=1", checkers: "lounge/checkers.html?online=1", pool: "lounge/index.html?online=1", race: "garage/index.html?online=1", versus: "overclock/versus.html", station: "index.html" };
  const GNAME = { showdown: "have a quick-draw showdown", chess: "play chess", airhockey: "play air hockey", darts: "play darts", bowling: "go bowling", checkers: "play checkers", pool: "play pool", race: "race in the Garage", versus: "duel in OVERCLOCK", station: "meet on the main deck" };
  const PAGE = (path.match(/lounge\/(airhockey|darts|bowling|checkers|chess|showdown)/) || [])[1] || { lounge: "pool", garage: "race", versus: "versus", station: "station" }[ROOM] || "";
  function go(g) { if (g === PAGE) { emit("ssz-mp", { type: "here", data: g }); open(false); return; } location.href = BASE + DEST[g]; }
  let lastInv = ""; function invite(from, g) { if (!DEST[g] || g === PAGE) return; const k = from.id + g; if (k === lastInv && tEl && tEl.classList.contains("on")) return; lastInv = k; beep(); toast(from.name + " wants to " + GNAME[g] + ".", { text: "JOIN", fn: () => go(g) }, 30000); }
  let tEl, tT;
  function toast(text, action, ms) {
    if (!tEl) { tEl = document.createElement("div"); tEl.className = "mpToast"; document.body.appendChild(tEl); }
    tEl.textContent = text; if (action) { const b = document.createElement("button"); b.textContent = action.text; b.onclick = () => { tEl.classList.remove("on"); action.fn(); }; tEl.appendChild(b); }
    tEl.classList.add("on"); clearTimeout(tT); tT = setTimeout(() => tEl.classList.remove("on"), ms || 3500);
  }
  function open(o) { panel.hidden = !o; btn.hidden = o; paint(); }
  btn.onclick = () => open(true);
  for (const ev of ["keydown", "keyup", "keypress"]) panel.addEventListener(ev, (e) => { e.stopPropagation(); if (ev === "keydown" && e.key === "Escape") open(false); });

  window.SSZ_MP = {
    room: ROOM, send, toast, open: () => open(true),
    inParty: () => !!(P && status === "on"), me: () => P && { id: P.id, name: P.name, color: P.color },
    peers: () => [...peers.values()], peersIn: (r) => [...peers.values()].filter((p) => p.room === (r || ROOM)),
    // the host is whoever has the lowest id among the players in this room (the party's creator, if present)
    isHost: () => !!P && ![...peers.values()].some((p) => p.room === ROOM && p.id < P.id),
  };
  // an invite link (?party=CODE) drops you straight into that party
  try { const q = new URLSearchParams(location.search).get("party"); if (q && (!P || P.code !== q.toUpperCase())) { const c = q.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8); if (c.length >= 4) { if (P) leave(); start(c, false); open(true); try { history.replaceState(null, "", location.pathname); } catch (e) {} } } } catch (e) {}
  setTimeout(lobbyUp, 1500);
  paint(); if (P) connect(); else fetch(BASE + "api/mp-config").then((r) => r.json()).then((c) => { cfg = c; if (c.mode === "off") { status = "off"; paint(); } }).catch(() => {});
})();
