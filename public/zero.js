// ZERO: the station's brain. One script, loaded in every room.
// 1. STATION MEMORY: every room writes what you do (fights, builds, races, pool games, places you looked up) to one
//    shared memory on this device. 2. THE CHAT: ZERO reads that memory, knows which room you're in, roasts your
//    question, answers it, and can take you to a room or start a build for you.
(function () {
  "use strict";
  if (window.SSZ_ZERO) return;
  const path = location.pathname;
  const ROOM = /\/garage\//.test(path) ? "garage" : /\/overclock\//.test(path) ? "overclock" : /\/lounge\//.test(path) ? "lounge" : /\/sky\//.test(path) ? "sky" : "station";
  const BASE = ROOM === "station" ? "" : "../";
  const ROOM_NAME = { station: "the main deck", overclock: "OVERCLOCK (the boss fight)", garage: "the Garage", lounge: "the Game Zone (pool and snooker)", sky: "the Observation Deck (star map)" };
  const HREF = { station: "index.html", overclock: "overclock/index.html", garage: "garage/index.html", lounge: "lounge/index.html", sky: "sky/index.html" };

  /* ===================== station memory ===================== */
  const KEY = "ssz.memory.v1";
  const blank = () => ({ visits: 0, first: Date.now(), last: 0, rooms: {}, recent: [] });
  let M; try { M = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { M = blank(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(M)); } catch (e) {} };
  const R = (k) => (M.rooms[k] = M.rooms[k] || {});
  const push = (arr, v, n) => { arr.unshift(v); if (arr.length > n) arr.length = n; };
  if (Date.now() - (M.last || 0) > 30 * 60 * 1000) M.visits++; // a new visit after 30 minutes away
  M.last = Date.now(); R(ROOM).enters = (R(ROOM).enters || 0) + 1; save();
  const MEM = {
    // log(room, type, data, text): count it in that room's stats and keep a short line in the recent history
    log(room, type, data, text) {
      const r = R(room); data = data || {};
      r[type] = (r[type] || 0) + 1;
      const counts = !["chat", "world", "zeroTrip", "enters", "setting"].includes(type);
      if (counts) { r.n = (r.n || 0) + 1; M.n = (M.n || 0) + 1; }
      if (type === "build" && data.name) { r.builds = r.builds || []; push(r.builds, data.name, 8); }
      if (type === "race") { if (data.place === 1) r.raceWins = (r.raceWins || 0) + 1; r.lastRace = data; }
      if (type === "world" && data.world) { r.worlds = r.worlds || []; if (!r.worlds.includes(data.world)) r.worlds.push(data.world); }
      if (type === "fight") { if (data.won) r.wins = (r.wins || 0) + 1; else r.losses = (r.losses || 0) + 1; r.lastFight = data; }
      if (type === "game") { if (data.won) r.wins = (r.wins || 0) + 1; else if (data.won === false) r.losses = (r.losses || 0) + 1; r.lastGame = data; }
      if (type === "place" && data.name) { r.places = r.places || []; push(r.places, data.name, 6); }
      if (type === "question" && data.q) { r.questions = r.questions || []; push(r.questions, data.q.slice(0, 80), 4); }
      if (data.profile) r.profile = data.profile;
      if (text) push(M.recent, { t: Date.now(), room, text: String(text).slice(0, 140) }, 14);
      save();
      if (text && counts) setTimeout(() => { try { learned(room, type, data, text); } catch (e) {} }, 0);
    },
    get: () => M,
    clear() { M = blank(); save(); },
    summary() { // a compact briefing for ZERO
      const L = [], o = M.rooms;
      const ago = (t) => { const s = (Date.now() - t) / 1000; return s < 90 ? "just now" : s < 3600 ? Math.round(s / 60) + " min ago" : s < 86400 ? Math.round(s / 3600) + " h ago" : Math.round(s / 86400) + " days ago"; };
      L.push("Visit number " + M.visits + ". They are in " + ROOM_NAME[ROOM] + " right now.");
      if (o.overclock && o.overclock.fight) { const f = o.overclock, lf = f.lastFight || {}; L.push("OVERCLOCK: " + f.fight + (f.fight === 1 ? " fight, " : " fights, ") + (f.wins || 0) + " won, " + (f.losses || 0) + " lost." + (lf.planet ? " Last: " + (lf.won ? "beat " : "lost to ") + lf.boss + " on " + lf.planet + " (" + lf.diff + ")" + (lf.fav ? ", leaned on " + lf.fav + " " + lf.favPct + "% of the time" : "") + "." : "")); }
      if (o.garage && (o.garage.build || o.garage.drive)) { const g = o.garage, lr = g.lastRace; L.push("Garage: built " + (g.builds || []).join(", ") + "." + (g.drive ? " " + g.drive + (g.drive === 1 ? " test drive" : " test drives") + (g.worlds ? " (worlds: " + g.worlds.join(", ") + ")" : "") + "." : "") + (g.race ? " " + g.race + (g.race === 1 ? " AI race, " : " AI races, ") + (g.raceWins || 0) + " won" + (lr ? ", last finished " + lr.placeText + " in " + lr.time + " on " + lr.world : "") + "." : "")); }
      if (o.lounge && !o.lounge.game && o.lounge.profile) L.push("Lounge: no full game finished yet, but the pool CPU has read them: " + o.lounge.profile + ".");
      if (o.lounge && o.lounge.game) { const l = o.lounge, lg = l.lastGame || {}; L.push("Lounge: " + l.game + (l.game === 1 ? " game" : " games") + " of pool/snooker, " + (l.wins || 0) + " won, " + (l.losses || 0) + " lost." + (lg.mode ? " Last: " + lg.text + "." : "") + (l.profile ? " Their pool read: " + l.profile + "." : "")); }
      if (o.sky && (o.sky.place || o.sky.question)) { const s = o.sky; L.push("Star map: looked at the sky over " + (s.places || []).join(", ") + "." + (s.questions ? " Asked: " + s.questions.map((q) => '"' + q + '"').join(", ") + "." : "")); }
      if (M.recent.length) L.push("Recent: " + M.recent.slice(0, 6).map((e) => e.text + " (" + ago(e.t) + ")").join("; ") + ".");
      return L.join("\n").slice(0, 1800);
    },
  };
  // what ZERO knows, room by room, in plain words (for the BRAIN view and the station card)
  const ROOMS5 = [["overclock", "OVERCLOCK", "#9b6bff"], ["garage", "GARAGE", "#ff9a3c"], ["lounge", "LOUNGE", "#ff7ad9"], ["sky", "STAR MAP", "#6fe3ff"]];
  MEM.facts = function () {
    const o = M.rooms, F = {};
    const oc = o.overclock || {}, lf = oc.lastFight || {};
    F.overclock = oc.fight ? [oc.fight + (oc.fight === 1 ? " fight" : " fights") + " · " + (oc.wins || 0) + " won · " + (oc.losses || 0) + " lost", lf.fav ? "Leans on " + lf.fav + " " + lf.favPct + "% of the time" : "", lf.bossAcc != null ? "The boss read you " + lf.bossAcc + "% right" : "", lf.planet ? "Last: " + (lf.won ? "beat " : "lost to ") + lf.boss + " on " + lf.planet + " (" + lf.diff + ")" : ""].filter(Boolean) : [];
    const g = o.garage || {}, lr = g.lastRace;
    F.garage = g.build || g.drive ? [g.builds && g.builds.length ? "Built: " + g.builds.slice(0, 4).join(", ") : "", g.drive ? g.drive + (g.drive === 1 ? " test drive" : " test drives") + (g.worlds ? " · worlds: " + g.worlds.slice(0, 4).join(", ") : "") : "", g.race ? g.race + (g.race === 1 ? " race" : " races") + " · " + (g.raceWins || 0) + " won" + (lr ? " · last " + lr.placeText + " on " + lr.world : "") : ""].filter(Boolean) : [];
    const l = o.lounge || {};
    F.lounge = l.game || l.profile ? [l.game ? l.game + (l.game === 1 ? " game" : " games") + " · " + (l.wins || 0) + " won · " + (l.losses || 0) + " lost" : "", l.profile ? "Pool read: " + l.profile : ""].filter(Boolean) : [];
    const sk = o.sky || {};
    F.sky = sk.place || sk.question ? [sk.places && sk.places.length ? "Skies: " + sk.places.slice(0, 3).map((p) => String(p).split(",")[0]).join(", ") : "", sk.questions && sk.questions.length ? "Asked: \u201c" + sk.questions[0] + "\u201d" : ""].filter(Boolean) : [];
    return F;
  };
  // memories = everything the rooms have reported (works for memories saved before the counter existed too)
  MEM.count = () => { let n = 0; for (const k in M.rooms) { const r = M.rooms[k]; for (const t of ["fight", "build", "drive", "race", "game", "place", "question", "style", "fix"]) n += r[t] || 0; } return Math.max(n, M.n || 0); };
  const lastMem = () => M.recent.find((e) => !/^ZERO /.test(e.text));
  window.SSZ_MEM = MEM;

  /* ===================== the chat ===================== */
  const css = `
.zLaunch{position:fixed;right:max(14px,env(safe-area-inset-right,0px));bottom:max(14px,env(safe-area-inset-bottom,0px));z-index:9000;display:flex;align-items:center;gap:8px;padding:8px 14px 8px 10px;background:#1c1a33;color:#f1ecdc;font-family:"Tiny5","Courier New",monospace;font-weight:700;font-size:17px;letter-spacing:.04em;cursor:pointer;border:4px solid #050410;box-shadow:inset -4px -4px 0 #0006,inset 4px 4px 0 #ffffff14,0 6px 0 #050410}
.zLaunch:hover,.zLaunch:focus-visible{background:#262448;outline:none;transform:translateY(-2px)}
.zFace{width:28px;height:22px;background:#151327;border:3px solid #ffd43b;position:relative;flex:none}
.zFace i{position:absolute;top:5px;width:5px;height:6px;background:#ffd43b;animation:zBlink 4s infinite}
.zFace i:first-child{left:4px}.zFace i:last-child{right:4px}
.zFace::after{content:"";position:absolute;left:6px;right:6px;bottom:3px;height:2px;background:#ffd43b;transform:skewY(-8deg)}
.zThinking .zFace i{animation:zLook .6s infinite alternate}
@keyframes zLook{from{transform:translateX(-2px)}to{transform:translateX(2px)}}
@keyframes zBlink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
.zPing{width:8px;height:8px;background:#ff4f5e;box-shadow:0 0 8px #ff4f5e;animation:zPing 1.4s infinite}
@keyframes zPing{50%{opacity:.25}}
.zPanel{position:fixed;right:max(14px,env(safe-area-inset-right,0px));bottom:max(14px,env(safe-area-inset-bottom,0px));z-index:9001;width:min(400px,calc(100vw - 28px));height:min(580px,calc(100vh - 90px));display:flex;flex-direction:column;background:rgba(14,13,30,.97);color:#f1ecdc;transform-origin:bottom right;animation:zIn .22s ease-out;border:4px solid #050410;box-shadow:0 6px 0 #050410;font-family:"Tiny5","Courier New",monospace}
.zPanel[hidden],.zLaunch[hidden]{display:none}
@keyframes zIn{from{opacity:0;transform:scale(.9) translateY(10px)}}
.zHead{display:flex;align-items:center;gap:10px;padding:10px 12px;border-bottom:3px solid #050410;background:#1c1a33}
.zHead b{font-size:18px;letter-spacing:.05em}
.zHead small{display:block;font-family:VT323,"Courier New",monospace;font-size:16px;color:#8f8ab0;line-height:1}
.zHead .zTag{margin-left:auto;font-family:VT323,monospace;font-size:15px;color:#050410;background:#6fe3ff;padding:1px 6px}
.zBtnS{background:none;border:0;color:#f1ecdc;font-family:inherit;font-size:22px;line-height:1;cursor:pointer;padding:2px 4px}
.zBtnS:hover{color:#ffd43b}
.zLog{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:10px;scrollbar-width:thin}
.zMsg{max-width:86%;padding:8px 11px;font-family:VT323,"Courier New",monospace;font-size:20px;line-height:1.15;white-space:pre-wrap;word-wrap:break-word;border:3px solid #050410}
.zMsg.zero{align-self:flex-start;background:#201c3d;box-shadow:3px 3px 0 #050410;border-left-color:#ffd43b}
.zMsg.zero::before{content:"ZERO";display:block;font-family:"Tiny5",monospace;font-size:12px;font-weight:700;color:#ffd43b;letter-spacing:.08em;margin-bottom:2px}
.zMsg.you{align-self:flex-end;background:#6fe3ff;color:#050410;box-shadow:3px 3px 0 #050410}
.zMsg.typing{color:#8f8ab0;font-style:italic}.zMsg.typing span{animation:zPing 1s infinite}
.zAct{align-self:flex-start;background:#ffd43b;color:#120f02;border:3px solid #050410;box-shadow:0 3px 0 #050410;font-family:"Tiny5",monospace;font-weight:700;font-size:14px;padding:6px 10px;cursor:pointer}
.zChips{display:flex;flex-wrap:wrap;gap:6px;padding:0 12px 8px}
.zChips button{font-family:VT323,monospace;font-size:16px;background:transparent;color:#8f8ab0;border:2px solid #34315e;padding:1px 8px;cursor:pointer}
.zChips button:hover{color:#f1ecdc;border-color:#ffd43b}
.zForm{display:flex;gap:8px;padding:10px 12px;border-top:3px solid #050410;background:#1c1a33}
.zForm input{flex:1;min-width:0;background:#0b0a18;color:#f1ecdc;border:3px solid #050410;padding:8px 10px;font-family:VT323,monospace;font-size:20px;outline:none}
.zForm input:focus{border-color:#ffd43b}
.zForm button{background:#ffd43b;color:#050410;border:3px solid #050410;font-family:"Tiny5",monospace;font-weight:700;font-size:16px;padding:0 14px;cursor:pointer}
.zForm button:disabled{opacity:.5;cursor:default}
body.driving .zLaunch,body.driving .zPanel{display:none}
@media (max-width:1180px){.zOnStation.zLaunch{bottom:calc(max(14px,env(safe-area-inset-bottom,0px)) + 64px)}}
/* phones: ZERO becomes a small face tab on the right edge, out of the way of every room's controls */
@media (max-width:760px),(max-height:500px){
  .zLaunch,.zOnStation.zLaunch{top:42%;bottom:auto;right:0;padding:5px 6px 5px 5px;gap:0;border-right:0;box-shadow:inset -3px -3px 0 #0006,0 4px 0 #050410;opacity:.92}
  .zLaunch:hover,.zLaunch:focus-visible{transform:none}
  .zLaunch .zTxt,.zLaunch .zPing{display:none}
  .zPanel{left:max(6px,env(safe-area-inset-left,0px));right:max(6px,env(safe-area-inset-right,0px));bottom:max(6px,env(safe-area-inset-bottom,0px));width:auto;height:min(560px,calc(100dvh - 70px))}
  .zMsg{font-size:18px}
}
@media (max-height:500px){.zPanel{height:calc(100dvh - 12px)}.zChips{display:none}.zHead{padding:5px 10px}}
.zLaunch,.zPanel,.zForm button{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
/* memory counter on the button */
.zN{min-width:22px;height:20px;padding:0 5px;display:grid;place-items:center;background:#ff7ad9;color:#050410;font-family:"Tiny5",monospace;font-size:13px;line-height:1;border:2px solid #050410}
.zN[hidden]{display:none}
.zN.bump{animation:zBump .6s}
@keyframes zBump{30%{transform:scale(1.5);background:#ffd43b}}
/* ZERO LEARNED pop-up */
.zLearn{position:fixed;left:50%;top:max(64px,env(safe-area-inset-top,0px));transform:translate(-50%,-14px);opacity:0;z-index:9002;display:flex;gap:10px;align-items:center;max-width:min(470px,calc(100vw - 24px));padding:8px 12px 8px 9px;background:rgba(14,13,30,.96);border:3px solid #050410;box-shadow:0 0 0 2px #ff7ad9,0 0 26px rgba(255,122,217,.45),0 5px 0 #050410;color:#f1ecdc;pointer-events:none;transition:opacity .25s,transform .35s cubic-bezier(.2,1.4,.4,1);font-family:"Tiny5",monospace}
.zLearn.on{opacity:1;transform:translate(-50%,0)}
.zLearn .zFace{animation:zLook .5s 3 alternate}
.zLearn small{display:block;font-size:11px;letter-spacing:.14em;color:#ff7ad9}
.zLearn b{display:block;font-family:VT323,monospace;font-weight:400;font-size:19px;line-height:1.05}
.zLearn em{display:block;font-family:VT323,monospace;font-style:normal;font-size:16px;color:#ffd43b;line-height:1.05}
body.driving .zLearn{top:auto;bottom:max(90px,env(safe-area-inset-bottom,0px))}
/* BRAIN view */
.zBrainBtn{font-family:"Tiny5",monospace;font-weight:700;font-size:12px;letter-spacing:.06em;background:#ff7ad9;color:#050410;border:2px solid #050410;padding:3px 7px;cursor:pointer;margin-left:auto}
.zBrainBtn[aria-pressed="true"]{background:#ffd43b}
.zHead .zTag{margin-left:6px}
.zBrain{flex:1;overflow-y:auto;padding:10px 12px;display:flex;flex-direction:column;gap:8px}
.zBrain[hidden],.zLog[hidden],.zChips[hidden]{display:none}
.zMap{width:100%;height:auto;flex:none;display:block;background:#0b0a18;border:3px solid #050410}
.zMap .lnk{stroke-width:2.5;fill:none}
.zMap .lnk.on{stroke-dasharray:6 6;animation:zFlow 1s linear infinite}
@keyframes zFlow{to{stroke-dashoffset:-12}}
.zMap text{font-family:"Tiny5",monospace;font-weight:700;font-size:9px;letter-spacing:.06em}
.zKnow{display:flex;flex-direction:column;gap:6px;flex:none}
.zKnow div{background:#151327;border:2px solid #050410;border-left:4px solid var(--c);padding:5px 8px}
.zKnow h4{margin:0 0 2px;font-size:12px;letter-spacing:.1em;color:var(--c)}
.zKnow p{margin:0;font-family:VT323,monospace;font-size:17px;line-height:1.05;color:#d9d4f0}
.zKnow p.no{color:#6f6a92}
.zPriv{font-family:VT323,monospace;font-size:15px;color:#8f8ab0;margin:2px 0 0}
/* station card */
.zCard{position:fixed;left:max(14px,env(safe-area-inset-left,0px));top:70px;z-index:7;width:300px;padding:5px 8px 6px;background:rgba(14,13,30,.88);backdrop-filter:blur(6px);border:3px solid #050410;box-shadow:0 0 0 2px #ff7ad966,0 0 22px rgba(255,122,217,.25),0 4px 0 #050410;color:#f1ecdc;cursor:pointer;font-family:"Tiny5",monospace;text-align:left}
.zCard:hover,.zCard:focus-visible{box-shadow:0 0 0 2px #ff7ad9,0 0 30px rgba(255,122,217,.5),0 4px 0 #050410;outline:none}
.zCard .t{display:flex;align-items:center;gap:7px;font-size:12px;letter-spacing:.1em;color:#ff7ad9}
.zCard .t i{width:7px;height:7px;background:#63e08b;box-shadow:0 0 8px #63e08b;animation:zPing 1.6s infinite;flex:none}
.zCard .t span{margin-left:auto;color:#ffd43b}
.zCard .tk{margin:2px 0 4px;font-family:VT323,monospace;font-size:16px;line-height:1.05;color:#d9d4f0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.zCard .rl{display:flex;gap:4px}
.zCard .rl b{flex:1;font-size:8px;letter-spacing:.04em;text-align:center;padding:2px 0;border:2px solid #34315e;color:#6f6a92;font-weight:700}
.zCard .rl b.on{border-color:var(--c);color:#050410;background:var(--c)}
.zCard.flash{animation:zCardF 1.2s}
@keyframes zCardF{20%{box-shadow:0 0 0 3px #ffd43b,0 0 40px rgba(255,212,59,.8),0 4px 0 #050410}}
.scene.zooming ~ .zCard,body.leaving .zCard{opacity:0}
@media (max-width:760px),(max-height:500px){.zCard{display:none}.zLearn{top:max(8px,env(safe-area-inset-top,0px));padding:6px 9px}.zLearn b{font-size:16px}.zLearn em{font-size:14px}.zN{display:none}}
`;
  if (!document.querySelector('link[href*="Tiny5"]')) { const fl = document.createElement("link"); fl.rel = "stylesheet"; fl.href = "https://fonts.googleapis.com/css2?family=Tiny5&family=VT323&display=swap"; document.head.appendChild(fl); }
  const st = document.createElement("style"); st.textContent = css + ".zLaunch,.zPanel,.zLearn,.zCard{font-synthesis:none}"; document.head.appendChild(st);
  const wrap = document.createElement("div");
  wrap.innerHTML = '<button class="zLaunch" id="ssz-zLaunch" aria-controls="ssz-zPanel" aria-expanded="false" title="Ask ZERO, the station brain. It remembers what you do in every room."><span class="zFace" aria-hidden="true"><i></i><i></i></span><span class="zTxt">ASK ZERO</span><span class="zN" id="ssz-zN" title="Memories" hidden>0</span><span class="zPing" aria-hidden="true"></span></button>' +
    '<section class="zPanel" id="ssz-zPanel" aria-label="Chat with ZERO, the station brain" hidden><div class="zHead"><span class="zFace" aria-hidden="true"><i></i><i></i></span><div><b>ZERO</b><small id="ssz-zSub">station brain · remembers everything</small></div><button class="zBrainBtn" id="ssz-zBrainBtn" aria-pressed="false" title="See everything ZERO knows about you">BRAIN</button><span class="zTag">' + ROOM.toUpperCase() + '</span><button class="zBtnS" id="ssz-zForget" title="Wipe ZERO\'s memory of you" aria-label="Wipe memory">&#9851;</button><button class="zBtnS" id="ssz-zClose" aria-label="Close chat">&times;</button></div>' +
    '<div class="zLog" id="ssz-zLog" role="log" aria-live="polite"></div><div class="zBrain" id="ssz-zBrain" hidden></div><div class="zChips" id="ssz-zChips"></div><form class="zForm" id="ssz-zForm" autocomplete="off"><input id="ssz-zIn" maxlength="400" placeholder="Ask anything, or tell me where to take you." aria-label="Message ZERO"><button id="ssz-zSend">SEND</button></form></section>';
  document.body.appendChild(wrap);
  if (ROOM === "station") document.getElementById("ssz-zLaunch").classList.add("zOnStation");
  const $ = (id) => document.getElementById("ssz-" + id), // ZERO's ids carry a prefix so they never clash with a room's own ids (the star map has its own #zIn)
    L = $("zLaunch"), P = $("zPanel"), log = $("zLog"), inp = $("zIn"), send = $("zSend");
  const CKEY = "ssz.zero.chat"; let msgs = []; try { msgs = JSON.parse(sessionStorage.getItem(CKEY)) || []; } catch (e) {}
  const saveChat = () => { try { sessionStorage.setItem(CKEY, JSON.stringify(msgs.slice(-30))); } catch (e) {} };
  const GREET = { station: "Oh great. A visitor. Ask me something, or tell me where you want to go. I remember everything you do on this station, by the way.", overclock: "Back in the arena? I've been watching your fights. Ask me how to beat the boss.", garage: "The Garage. Tell me what to build, or ask how anything here works.", lounge: "The Game Zone. I've seen your pool game. Want tips, or want to be roasted?", sky: "Star map. Ask me what's up there, or tell me a city to look from.", };
  const CHIPS = { station: ["what have I done so far?", "zero-g pool with a friend", "build me a rocket", "how am I doing?"], overclock: ["how do I beat the boss?", "what's my weakness?", "take me to the garage"], garage: ["build a red sports car", "what can I race?", "what have I built?"], lounge: ["turn off the gravity", "snooker vs the CPU", "2 player 8-ball", "how good am I?"], sky: ["what's up tonight?", "show me Tokyo's sky", "take me back to the deck"] }[ROOM];
  const QUIPS = {
    fightL: ["Noted. Filed under 'predictable'.", "I'll remember that one forever.", "Your habits are showing.", "The boss and I compared notes."],
    fightW: ["Fine. I'm impressed. Barely.", "Logged. Don't let it go to your head.", "A win? Writing that down before it changes."],
    build: ["Added to your build history.", "Nice. I'm keeping notes on your taste.", "Saved. I know what you like now."],
    drive: ["Taking it for a spin? I'm watching.", "Logged the test drive."],
    raceW: ["First place. I'll allow it.", "Winner. Remembered."], raceL: ["Not first. Noted.", "I saw that. Everyone saw that."],
    gameW: ["Pool shark detected.", "Win logged. The CPU is taking notes too."], gameL: ["The CPU sends its regards.", "Loss logged. Lovingly."], game: ["Game logged."],
    place: ["Your sky, saved.", "I'll remember where you looked."], question: ["Curious one. Logged."], style: ["The CPU told me everything.", "Your pool style, filed.", "Now I know how you play."],
  };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  function learned(room, type, data, text) {
    const key = type === "fight" ? (data.won ? "fightW" : "fightL") : type === "race" ? (data.place === 1 ? "raceW" : "raceL") : type === "game" ? (data.won ? "gameW" : data.won === false ? "gameL" : "game") : type;
    let t = document.getElementById("ssz-zLearn");
    if (!t) { t = document.createElement("div"); t.id = "ssz-zLearn"; t.className = "zLearn"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.innerHTML = '<span class="zFace" aria-hidden="true"><i></i><i></i></span><div><small>ZERO LEARNED</small><b></b><em></em></div>';
    t.querySelector("b").textContent = "You " + text + "."; t.querySelector("em").textContent = pick(QUIPS[key] || ["Memory saved."]);
    t.classList.remove("on"); void t.offsetWidth; t.classList.add("on"); clearTimeout(learned.t); learned.t = setTimeout(() => t.classList.remove("on"), 4200);
    refresh(true);
  }
  // the button's memory counter and the station card
  function refresh(bump) {
    const n = MEM.count(), z = $("zN"); if (z) { z.hidden = !n; z.textContent = n; if (bump) { z.classList.remove("bump"); void z.offsetWidth; z.classList.add("bump"); } }
    const c = $("zCard"); if (!c) return;
    const F = MEM.facts(), last = lastMem();
    c.querySelector(".t span").textContent = n + (n === 1 ? " memory" : " memories");
    c.querySelector(".tk").textContent = last ? "Latest: you " + last.text : "No memories yet. Go play. I'm watching.";
    c.querySelector(".rl").innerHTML = ROOMS5.map(([k, nm, col]) => '<b style="--c:' + col + '" class="' + (F[k].length ? "on" : "") + '">' + nm + "</b>").join("");
    if (bump) { c.classList.remove("flash"); void c.offsetWidth; c.classList.add("flash"); }
  }
  // BRAIN: a live map of every room wired into ZERO, and what it knows from each
  function brainView() {
    const F = MEM.facts(), n = MEM.count();
    const pos = { overclock: [48, 34], garage: [252, 34], lounge: [48, 122], sky: [252, 122] };
    let svg = '<svg class="zMap" viewBox="0 0 300 162" role="img" aria-label="Map of the rooms that report to ZERO">';
    ROOMS5.forEach(([k, nm, col]) => { const [x, y] = pos[k], on = F[k].length > 0; svg += '<path class="lnk' + (on ? " on" : "") + '" d="M' + x + " " + y + " L150 78" + '" stroke="' + (on ? col : "#2a2745") + '"/>'; });
    ROOMS5.forEach(([k, nm, col]) => { const [x, y] = pos[k], on = F[k].length > 0, r = (M.rooms[k] || {}).n || 0;
      svg += '<rect x="' + (x - 40) + '" y="' + (y - 11) + '" width="80" height="22" fill="' + (on ? col : "#151327") + '" stroke="#050410" stroke-width="3"/><text x="' + x + '" y="' + (y + 3) + '" text-anchor="middle" fill="' + (on ? "#050410" : "#6f6a92") + '">' + nm + (r ? " " + r : "") + "</text>"; });
    svg += '<rect x="122" y="60" width="56" height="36" fill="#151327" stroke="#ffd43b" stroke-width="3"/><rect x="133" y="70" width="6" height="8" fill="#ffd43b"/><rect x="161" y="70" width="6" height="8" fill="#ffd43b"/><rect x="138" y="84" width="24" height="3" fill="#ffd43b"/><text x="150" y="110" text-anchor="middle" fill="#ffd43b">ZERO · ' + n + "</text></svg>";
    const know = ROOMS5.map(([k, nm, col]) => '<div style="--c:' + col + '"><h4>' + nm + "</h4>" + (F[k].length ? F[k].map((l) => "<p></p>").join("") : '<p class="no">Nothing yet. ' + ({ overclock: "Go fight the boss.", garage: "Build something.", lounge: "Play a game of pool.", sky: "Look at a city's sky." }[k]) + "</p>") + "</div>").join("");
    const B = $("zBrain"); B.innerHTML = svg + '<div class="zKnow">' + know + '</div><p class="zPriv">Every room reports to me. It all stays on this device. &#9851; wipes it.</p>';
    // fill the facts as text (they include things the visitor typed)
    const divs = B.querySelectorAll(".zKnow > div");
    ROOMS5.forEach(([k], i) => { const ps = divs[i].querySelectorAll("p:not(.no)"); F[k].forEach((l, j) => { if (ps[j]) ps[j].textContent = l; }); });
  }
  function showBrain(on) {
    $("zBrainBtn").setAttribute("aria-pressed", String(on)); $("zBrain").hidden = !on; log.hidden = on; $("zChips").hidden = on;
    $("zSub").textContent = on ? "everything I know about you" : "station brain · remembers everything";
    if (on) brainView();
  }
  function bubble(role, text) { const d = document.createElement("div"); d.className = "zMsg " + role; d.textContent = text; log.appendChild(d); log.scrollTop = log.scrollHeight; return d; }
  function render() {
    const last = lastMem(), greet = last && Date.now() - last.t < 6 * 3600e3 ? "Welcome back. Last thing I saw: you " + last.text + ". I remember everything. Ask me anything, or tap BRAIN to see what I know." : GREET[ROOM];
    log.innerHTML = ""; if (!msgs.length || msgs[msgs.length - 1].room !== ROOM && msgs.length < 2) msgs.push({ role: "zero", text: greet, room: ROOM });
    msgs.forEach((m) => bubble(m.role, m.text));
    $("zChips").innerHTML = msgs.filter((m) => m.role === "you").length < 2 ? CHIPS.map((c) => '<button type="button">' + c + "</button>").join("") : "";
    $("zChips").querySelectorAll("button").forEach((b) => (b.onclick = () => ask(b.textContent)));
  }
  // actions ZERO can take: go to a room, and in the Garage, build something
  const loungeBits = (a) => a && (a.game || a.opp || a.gravity);
  const loungeText = (a) => [a.game === "snooker" ? "SNOOKER" : a.game === "8ball" ? "8-BALL" : "", a.opp === "2p" ? "2 PLAYERS" : a.opp ? "VS CPU" + (a.opp !== "adaptive" ? " (" + a.opp.toUpperCase() + ")" : "") : "", a.gravity === "off" ? "ZERO-G" : a.gravity === "on" ? "GRAVITY ON" : ""].filter(Boolean).join(" · ");
  function doAction(a) {
    if (!a) return;
    // Lounge settings: apply now if we're in the Game Zone, otherwise save them for the next visit (or carry them there)
    if (loungeBits(a)) {
      const set = { game: a.game, opp: a.opp, gravity: a.gravity };
      if (ROOM === "lounge" && window.SSZ_LOUNGE) { window.SSZ_LOUNGE.apply(set); open(false); return; }
      try { localStorage.setItem("ssz.lounge.next", JSON.stringify(set)); } catch (e) {}
      if (a.go !== "lounge") return;
    }
    if (!HREF[a.go]) return;
    let url = BASE + HREF[a.go];
    if (a.go === "garage" && a.build) url += "?part=" + encodeURIComponent(a.build.slice(0, 120));
    if (a.go === "sky" && a.place) url += "?place=" + encodeURIComponent(a.place.slice(0, 80));
    if (a.go === "lounge" && loungeBits(a)) { const q = new URLSearchParams(); for (const k of ["game", "opp", "gravity"]) if (a[k]) q.set(k, a[k]); url += "?" + q; }
    if (ROOM === "garage" && a.go === "garage" && a.build && window.__garage) { window.__garage.build(a.build); open(false); return; }
    if (ROOM === "sky" && a.go === "sky" && a.place && window.SSZ_SKY) { window.SSZ_SKY.place(a.place); open(false); return; }
    if (a.go === ROOM) return;
    MEM.log("station", "zeroTrip", { to: a.go }, "ZERO took them to " + a.go + (a.build ? " to build " + a.build : a.place ? " to see the sky over " + a.place : ""));
    if (ROOM === "station" && window.SSZ_GO && !a.build && !a.place && !(a.go === "lounge" && loungeBits(a))) { open(false); window.SSZ_GO(a.go); return; }
    document.body.style.transition = "opacity .35s"; document.body.style.opacity = "0"; setTimeout(() => (location.href = url), 380);
  }
  // when the AI is offline, ZERO still understands "take me to the garage" / "build a rocket"
  function loungeIntent(t) {
    t = t.toLowerCase(); const a = {};
    // questions ("how does zero gravity work?", "give me a pool tip") are not commands, unless they ask for a change
    if (/\b(tip|tips|how|what|why|rules?|explain|teach|good|better|best|score|work|works)\b|\?/.test(t) && !/\b(turn|switch|set|make|put|play|start|rack|open|take|let'?s|want|change|load|begin|launch)\b/.test(t)) return null;
    if (/\bzero[\s-]?g\b|(anti|zero|no|without|off)[\s-]*grav|grav\w*\s*(off|down)|turn\s+off\s+(the\s+)?grav|float/.test(t)) a.gravity = "off";
    else if (/grav\w*\s*(on|back)|turn\s+on\s+(the\s+)?grav|normal\s+grav/.test(t)) a.gravity = "on";
    if (/snooker/.test(t)) a.game = "snooker"; else if (/8[\s-]?ball|eight[\s-]?ball|\bpool\b/.test(t)) a.game = "8ball";
    if (/2[\s-]?player|two[\s-]?player|friend|pvp|versus (a |my )?(friend|mate)|each other|2p\b/.test(t)) a.opp = "2p";
    else if (/\b(easy)\b/.test(t) && /cpu|computer|bot|ai\b/.test(t)) a.opp = "easy";
    else if (/\b(pro|hard)\b/.test(t) && /cpu|computer|bot|ai\b/.test(t)) a.opp = "pro";
    else if (/\b(cpu|computer|bot|vs ai|against (the )?ai|solo)\b/.test(t)) a.opp = "adaptive";
    if (!a.gravity && !a.game && !a.opp) return null;
    if ((a.game || a.opp) && ROOM !== "lounge") a.go = "lounge";
    if (a.gravity && !a.game && !a.opp && /\b(take|go|bring|open|play|start)\b/.test(t) && ROOM !== "lounge") a.go = "lounge";
    return a;
  }
  function localIntent(t, offline) {
    const li = loungeIntent(t); if (li) return li;
    if (!offline) return null; t = t.toLowerCase();
    const b = t.match(/\b(?:build|make|design)(?: me)?(?: an?| the)? (.{2,60})/); if (b) return { go: "garage", build: b[1].replace(/[^\w\s-]/g, "").trim() };
    if (!/\b(take|go|bring|open|show|play|send|teleport)\b/.test(t)) return null;
    const pick = [["overclock", /overclock|boss|fight|battle/], ["garage", /garage|car|drive|race/], ["lounge", /lounge|game ?zone|games?\b|pool|snooker|8.?ball|hockey|darts|bowling|checkers/], ["sky", /sky|star|telescope|observ/], ["station", /station|deck|home|back/]].find((p) => p[1].test(t));
    return pick && pick[0] !== ROOM ? { go: pick[0] } : null;
  }
  let busy = false;
  async function ask(text) {
    text = String(text || "").trim(); if (!text || busy) return; busy = true; send.disabled = true; inp.value = ""; L.classList.add("zThinking");
    msgs.push({ role: "you", text, room: ROOM }); saveChat(); bubble("you", text); $("zChips").innerHTML = "";
    const t = bubble("zero typing", ""); t.innerHTML = "thinking<span>...</span>";
    let reply = "", action = null, d0 = {};
    try {
      const ctrl = new AbortController(), to = setTimeout(() => ctrl.abort(), 25000);
      const r = await fetch(BASE + "api/zero-chat", { method: "POST", headers: { "Content-Type": "application/json" }, signal: ctrl.signal,
        body: JSON.stringify({ messages: msgs.map((m) => ({ role: m.role === "zero" ? "zero" : "user", text: m.text })), memory: MEM.summary(), room: ROOM }) });
      clearTimeout(to); const d = await r.json().catch(() => ({})); d0 = d; reply = d.reply || ""; action = d.action || null;
    } catch (e) {}
    if (!action || (action.go === "lounge" && !loungeBits(action))) { const li = localIntent(text, !reply || d0.source === "offline"); if (li) action = Object.assign({}, action || {}, li); }
    if (!reply) reply = "I'd roast you, but my brain is offline. Lucky you. Try again in a bit.";
    t.remove(); msgs.push({ role: "zero", text: reply, room: ROOM }); saveChat(); MEM.log(ROOM, "chat", {}, null);
    const b = bubble("zero", ""); let i = 0;
    const step = () => { i = Math.min(reply.length, i + 3); b.textContent = reply.slice(0, i); log.scrollTop = log.scrollHeight;
      if (i < reply.length) setTimeout(step, 14);
      else { busy = false; send.disabled = false; L.classList.remove("zThinking"); (matchMedia("(pointer: coarse)").matches || inp.focus({ preventScroll: true }));
        // on the star map, sky questions also make the map point at the answer (the map knows where things really are)
        if (ROOM === "sky" && !action && window.SSZ_SKY && /\b(planet|mars|venus|jupiter|saturn|mercury|uranus|neptune|moon|sun|stars?|orion|constellations?|overhead|tonight|sirius|polaris|vega|betelgeuse|milky|big dipper|sky|up there|visible|see)\b/i.test(text)) {
          const go = document.createElement("button"); go.className = "zAct"; go.textContent = "POINTING AT IT ON THE OBSERVATION DECK \u2199"; go.onclick = () => window.SSZ_SKY.ask(text); log.appendChild(go); log.scrollTop = log.scrollHeight;
          setTimeout(() => { try { window.SSZ_SKY.ask(text); } catch (e) {} }, 400);
          setTimeout(() => { if (!P.hidden && document.body.contains(go)) open(false); }, 3200); // step aside so the map's answer shows
        }
        if (action && !HREF[action.go] && loungeBits(action)) { const go = document.createElement("button"); go.className = "zAct"; go.textContent = (ROOM === "lounge" ? "SET IT: " : "SAVED FOR YOUR NEXT GAME: ") + loungeText(action) + (ROOM === "lounge" ? " \u25B6" : " \u2713"); go.onclick = () => doAction(action); log.appendChild(go); log.scrollTop = log.scrollHeight; setTimeout(() => doAction(action), ROOM === "lounge" ? 1200 : 0); }
        if (action && HREF[action.go]) { const go = document.createElement("button"); go.className = "zAct"; go.textContent = action.go === "lounge" && loungeBits(action) ? "TO GAME ZONE: " + loungeText(action) + " \u25B6" : action.build ? "BUILD “" + action.build.toUpperCase().slice(0, 30) + "” ▶" : action.place ? "SHOW ME THE SKY OVER " + action.place.toUpperCase().slice(0, 24) + " ▶" : "TAKE ME TO " + ({ station: "THE DECK", overclock: "OVERCLOCK", garage: "THE GARAGE", lounge: "GAME ZONE", sky: "THE OBSERVATION DECK" }[action.go]) + " ▶"; go.onclick = () => doAction(action); log.appendChild(go); log.scrollTop = log.scrollHeight; setTimeout(() => { if (document.body.contains(go)) doAction(action); }, 1600); } } };
    step();
  }
  function open(o) { P.hidden = !o; L.hidden = o; L.setAttribute("aria-expanded", String(o)); if (o) { render(); setTimeout(() => (matchMedia("(pointer: coarse)").matches || inp.focus({ preventScroll: true })), 60); const ping = L.querySelector(".zPing"); if (ping) ping.remove(); } else L.focus({ preventScroll: true }); }
  L.onclick = () => open(true); $("zClose").onclick = () => open(false);
  $("zBrainBtn").onclick = () => showBrain($("zBrain").hidden);
  $("zForget").onclick = () => { MEM.clear(); msgs = []; saveChat(); showBrain(false); render(); bubble("zero", "Memory wiped. Who are you again?"); refresh(); };
  // the station card: ZERO's brain on the main deck
  if (ROOM === "station") {
    const c = document.createElement("button"); c.className = "zCard"; c.id = "ssz-zCard"; c.type = "button"; c.title = "See everything ZERO knows about you";
    c.innerHTML = '<div class="t"><i></i>ZERO · STATION BRAIN<span></span></div><div class="tk"></div><div class="rl"></div>';
    c.onclick = () => { open(true); showBrain(true); };
    document.body.appendChild(c);
  }
  refresh(false);
  // coming back from a room with new memories: the card lights up
  try { const seen = +sessionStorage.getItem("ssz.zero.seen") || 0; if (ROOM === "station" && MEM.count() > seen && seen) setTimeout(() => refresh(true), 900); sessionStorage.setItem("ssz.zero.seen", MEM.count()); } catch (e) {}
  addEventListener("storage", (e) => { if (e.key === KEY) { try { M = Object.assign(blank(), JSON.parse(e.newValue) || {}); } catch (x) {} refresh(false); } });
  $("zForm").onsubmit = (e) => { e.preventDefault(); ask(inp.value); };
  for (const ev of ["keydown", "keyup", "keypress"]) P.addEventListener(ev, (e) => { e.stopPropagation(); if (ev === "keydown" && e.key === "Escape") open(false); });
  window.SSZ_ZERO = { open: () => open(true), brain: () => { open(true); showBrain(true); }, ask, room: ROOM };
})();
