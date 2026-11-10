/* The Game Zone as a room you can look around: every game is an object in it. Hover to see what it is, click and the view pushes in to it. */
(function () {
  "use strict";
  const cv = document.getElementById("room"), tag = document.getElementById("roomTag"); if (!cv) return;
  const g = cv.getContext("2d"), W = 480, H = 270; cv.width = W * 2; cv.height = H * 2; g.scale(2, 2); g.imageSmoothingEnabled = false;
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const C = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const OBJ = [
    { id: "pool", name: "POOL TABLE", sub: "8-ball and snooker, vs the CPU or a friend", x: 166, y: 156, w: 150, h: 78, go: () => window.__openPool && window.__openPool() },
    { id: "air", name: "AIR HOCKEY", sub: "fast puck, first to 7", x: 338, y: 150, w: 108, h: 64, href: "airhockey.html" },
    { id: "darts", name: "DARTS", sub: "301 against the CPU", x: 92, y: 50, w: 58, h: 58, href: "darts.html" },
    { id: "bowl", name: "BOWLING", sub: "ten frames, real pin physics", x: 196, y: 236, w: 152, h: 32, href: "bowling.html" },
    { id: "check", name: "CHECKERS", sub: "against an adaptive CPU", x: 30, y: 184, w: 92, h: 70, href: "checkers.html" },
    { id: "chess", name: "CHESS", sub: "the full game, vs the CPU or a friend", x: 16, y: 110, w: 58, h: 66, href: "chess.html" },
    { id: "showdown", name: "SHOWDOWN", sub: "target range and quick-draw duels", x: 298, y: 64, w: 70, h: 80, href: "showdown.html" },
    { id: "exit", name: "EXIT", sub: "back to the station", x: 424, y: 60, w: 48, h: 94, href: "../index.html#lounge" },
  ];
  let hover = null, going = null, t = 0, last = 0;
  // you: the station astronaut walks in through the door and over to whatever you pick
  const A = { x: 448, y: 158, tx: 400, ty: 236, dir: -1, moving: true, then: null };
  const foot = (o) => ({ x: Math.max(20, Math.min(460, o.x + o.w / 2 + (o.id === "pool" ? -92 : o.id === "air" ? -66 : o.id === "bowl" ? -88 : o.id === "showdown" ? -14 : 0))), y: o.y + o.h < 150 ? 160 : Math.min(262, Math.max(160, o.id === "pool" || o.id === "air" ? o.y + o.h - 14 : o.id === "bowl" ? o.y + 20 : o.y + o.h + 6)) });
  function astronaut() {
    const x = Math.round(A.x), y = Math.round(A.y), st = A.moving ? Math.sin(t * 16) : 0, bob = A.moving ? Math.abs(Math.sin(t * 16)) * 1.5 : Math.sin(t * 2) * 0.6;
    g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(x, y, 9, 2.5, 0, 0, 7); g.fill();
    R(x - 5, y - 8 - bob + Math.max(0, st) * 2, 4, 8 - Math.max(0, st) * 2, "#cfd3da"); R(x + 1, y - 8 - bob + Math.max(0, -st) * 2, 4, 8 - Math.max(0, -st) * 2, "#cfd3da"); R(x - 6, y - 2, 5, 2, "#3a3d5a"); R(x + 1, y - 2, 5, 2, "#3a3d5a");
    R(x - 7, y - 22 - bob, 14, 15, "#f2f2f4"); R(x - 7, y - 10 - bob, 14, 3, "#cfd3da"); R(x - 10, y - 20 - bob + st, 3, 9, "#f2f2f4"); R(x + 7, y - 20 - bob - st, 3, 9, "#f2f2f4"); R(x - 2, y - 17 - bob, 4, 4, "#ff7ad9");
    R(x - 8, y - 35 - bob, 16, 14, "#f2f2f4"); R(x - 6, y - 37 - bob, 12, 2, "#f2f2f4"); R(x - 5 + A.dir * 2, y - 32 - bob, 10, 7, "#16264f"); R(x - 3 + A.dir * 3, y - 31 - bob, 4, 2, "#6fe3ff"); R(x - (A.dir > 0 ? 9 : -7), y - 24 - bob, 2, 8, "#9aa0a8");
  }
  function walk(dt) { const dx = A.tx - A.x, dy = A.ty - A.y, d = Math.hypot(dx, dy); if (d < 1.5) { if (A.moving) { A.moving = false; if (A.then) { const o = A.then; A.then = null; going = { o, t: 0 }; try { window.__loungeSfx && window.__loungeSfx(o.id === "exit" ? 300 : 420); } catch (e) {} } } return; }
    const s = Math.min(d, 190 * dt); A.x += dx / d * s; A.y += dy / d * s; if (Math.abs(dx) > 1) A.dir = dx > 0 ? 1 : -1; A.moving = true; }
  const stars = Array.from({ length: 40 }, () => [Math.random() * 96, Math.random() * 52, Math.random() * 6]);

  function scene() {
    // walls and floor
    R(0, 0, W, 150, "#1a1230"); for (let x = 0; x < W; x += 24) R(x, 0, 1, 150, "#221739"); R(0, 0, W, 6, "#0b0814"); R(0, 144, W, 6, "#0b0814"); R(0, 140, W, 4, "#3a2a66");
    R(0, 150, W, 120, "#24183a"); for (let y = 150; y < H; y += 20) for (let x = (y / 20) % 2 ? 0 : 20; x < W; x += 40) R(x, y, 20, 20, "#2a1d44");
    // window to space
    R(186, 36, 108, 64, "#0b0814"); R(192, 42, 96, 52, "#050312"); for (const s of stars) { const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.8 + s[2])); g.fillStyle = "rgba(255,255,255," + a.toFixed(2) + ")"; g.fillRect(192 + s[0], 42 + s[1], 1, 1); }
    C(262, 62, 9, "#d9a56a"); g.strokeStyle = "#e8d8b0"; g.lineWidth = 1; g.beginPath(); g.ellipse(262, 62, 15, 4, -0.3, 0, 7); g.stroke(); R(239, 42, 2, 52, "#0b0814"); R(192, 67, 96, 2, "#0b0814");
    // neon sign
    const fl = Math.sin(t * 9) > -0.96 ? 1 : 0.35; g.globalAlpha = fl; g.font = '16px "Tiny5", monospace'; g.textAlign = "center"; g.textBaseline = "middle"; g.shadowColor = "#ff7ad9"; g.shadowBlur = 10; g.fillStyle = "#ff7ad9"; g.fillText("GAME ZONE", 240, 21); g.shadowBlur = 0; g.globalAlpha = 1;
    // hanging lamps over the tables
    for (const [x, len] of [[241, 108], [392, 104]]) { R(x, 6, 1, len - 6, "#3a2a66"); R(x - 12, len, 25, 5, "#ffd43b"); R(x - 8, len - 4, 17, 4, "#c9a52b"); const gr = g.createLinearGradient(0, len + 5, 0, len + 70); gr.addColorStop(0, "rgba(255,212,59,.16)"); gr.addColorStop(1, "rgba(255,212,59,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(x - 12, len + 5); g.lineTo(x + 13, len + 5); g.lineTo(x + 62, len + 70); g.lineTo(x - 61, len + 70); g.fill(); }
    // plant and wall lights
    R(160, 122, 12, 20, "#7a4a24"); for (const [dx, dy] of [[-8, -16], [0, -24], [8, -14], [-3, -10], [5, -20]]) C(166 + dx, 122 + dy, 6, "#2ea84a");
    for (const x of [78, 320]) { R(x, 28, 6, 10, "#ffd43b"); g.fillStyle = "rgba(255,212,59,.10)"; g.beginPath(); g.arc(x + 3, 33, 22, 0, 7); g.fill(); }
    // showdown: a little western shooting-gallery booth against the back wall
    g.save(); g.translate(-6, 0);
    g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(339, 146, 40, 4, 0, 0, 7); g.fill();
    R(306, 78, 66, 44, "#2a1a12"); R(304, 76, 4, 68, "#7a4a24"); R(370, 76, 4, 68, "#7a4a24"); R(308, 100, 62, 3, "#c9a26a");
    for (const [i, c] of [[0, "#2ea84a"], [1, "#b5651d"], [2, "#27c7e6"], [3, "#8a4bd6"]]) { R(312 + i * 9, 91, 5, 9, c); R(313.5 + i * 9, 86, 2, 5, c); }
    R(311, 110, 6, 8, "#cfd3da"); R(311, 112, 6, 3, "#d9262c"); R(320, 110, 6, 8, "#cfd3da"); R(320, 112, 6, 3, "#1f5fd0"); R(329, 110, 6, 8, "#cfd3da"); R(329, 112, 6, 3, "#d9262c");
    const sw = Math.sin(t * 2.4) * 4; g.strokeStyle = "#e8d8b0"; g.lineWidth = 1; g.beginPath(); g.moveTo(358, 78); g.lineTo(358 + sw, 88); g.stroke(); C(358 + sw, 92, 6, "#fbf7ee"); C(358 + sw, 92, 4, "#d9262c"); C(358 + sw, 92, 1.5, "#fbf7ee");
    R(304, 122, 70, 22, "#7a4a24"); R(302, 119, 74, 4, "#c9a26a"); for (let x = 316; x < 372; x += 12) R(x, 123, 1, 21, "#5a371f"); g.fillStyle = "#ffd43b"; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 2.6 : 6; g.lineTo(322 + Math.cos(a) * q, 133 + Math.sin(a) * q); } g.fill();
    R(342, 115, 24, 4, "#8a5a2b"); R(347, 107, 14, 9, "#8a5a2b"); R(347, 113, 14, 2, "#ffd43b");
    for (let i = 0; i < 10; i++) { const c = i % 2 ? "#f4ecdf" : "#d9262c"; R(301 + i * 7.6, 64, 7.6, 12, c); C(304.8 + i * 7.6, 76, 3.8, c); } R(301, 62, 76, 3, "#0b0814");
    g.restore();
    // dartboard
    C(121, 79, 26, "#0b0814"); C(121, 79, 23, "#1a8a3a"); C(121, 79, 21, "#efe6cf"); for (let i = 0; i < 20; i += 2) { g.fillStyle = "#1d1d22"; g.beginPath(); g.moveTo(121, 79); g.arc(121, 79, 21, i * Math.PI / 10, (i + 1) * Math.PI / 10); g.fill(); } g.strokeStyle = "#d9262c"; g.lineWidth = 2; g.beginPath(); g.arc(121, 79, 13, 0, 7); g.stroke(); C(121, 79, 4, "#1a8a3a"); C(121, 79, 2, "#d9262c");
    R(130, 70, 9, 2, "#27c7e6"); R(138, 69, 3, 4, "#ffd43b"); R(112, 86, 8, 2, "#ff4f5e"); R(110, 85, 3, 4, "#ffd43b");
    // chess table by the wall
    g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(45, 176, 30, 4, 0, 0, 7); g.fill();
    R(42, 150, 6, 26, "#3a2412"); R(20, 116, 50, 36, "#7a4a24"); R(20, 148, 50, 5, "#5a371f"); for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) R(24 + c * 7, 120 + r * 7, 7, 7, (r + c) % 2 ? "#5b4a8a" : "#e6dcc6");
    for (const [c, r, col] of [[0, 0, "#2a2440"], [2, 0, "#2a2440"], [4, 0, "#2a2440"], [3, 1, "#2a2440"], [1, 3, "#fbf7ee"], [3, 3, "#fbf7ee"], [5, 3, "#fbf7ee"], [2, 2, "#fbf7ee"]]) { R(26 + c * 7, 121 + r * 7, 3, 5, col); R(25 + c * 7, 125 + r * 7, 5, 2, col); }
    C(14, 160, 6, "#63e08b"); R(12, 165, 4, 12, "#17181c"); C(76, 160, 6, "#ffd43b"); R(74, 165, 4, 12, "#17181c");
    // exit door
    R(426, 66, 44, 84, "#0b0814"); R(430, 70, 36, 80, "#2b2e44"); R(430, 70, 36, 3, "#3a3d5a"); R(447, 70, 2, 80, "#0b0814"); R(434, 104, 6, 10, "#6fe3ff"); R(430, 54, 36, 11, "#ff4f5e"); g.fillStyle = "#fff"; g.font = '8px "Silkscreen", monospace'; g.fillText("EXIT", 448, 60);
    // pool table
    g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(241, 236, 82, 9, 0, 0, 7); g.fill();
    R(176, 222, 8, 14, "#3a2412"); R(298, 222, 8, 14, "#3a2412"); R(168, 160, 146, 62, "#7a4a24"); R(168, 216, 146, 8, "#5a371f"); R(174, 166, 134, 46, "#12855a"); R(174, 166, 134, 2, "#0e6b48");
    for (const [x, y] of [[174, 166], [241, 165], [308, 166], [174, 212], [241, 213], [308, 212]]) C(x, y, 3.5, "#0b0814");
    C(200, 189, 3, "#f8f4ea"); const cols = ["#f2c200", "#1d4fd1", "#d9262c", "#5a2c91", "#f07a12", "#121212"]; let k = 0; for (let r = 0; r < 3; r++) for (let i = 0; i <= r; i++) C(268 + r * 6, 189 + (i - r / 2) * 7, 3, cols[k++ % 6]); R(204, 187, 44, 1, "#c9a26a");
    // air hockey
    g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(392, 218, 58, 7, 0, 0, 7); g.fill();
    R(346, 206, 7, 12, "#17181c"); R(431, 206, 7, 12, "#17181c"); R(340, 154, 104, 50, "#1f5fd0"); R(340, 200, 104, 8, "#16264f"); R(345, 159, 94, 40, "#e9f6fb"); R(391, 159, 2, 40, "#ff4f5e"); g.strokeStyle = "#ff4f5e"; g.lineWidth = 1; g.beginPath(); g.arc(392, 179, 9, 0, 7); g.stroke();
    C(356, 179 + Math.sin(t * 2.1) * 8, 5, "#27c7e6"); C(428, 179 + Math.sin(t * 2.6 + 1) * 8, 5, "#ff4f5e"); const pt = (t * 0.6) % 2, px = pt < 1 ? pt : 2 - pt; C(366 + px * 52, 179 + Math.sin(t * 3.3) * 12, 3, "#17181c");
    // bowling lane
    g.save(); g.translate(-126, 11);
    R(322, 226, 152, 32, "#0b0814"); R(326, 230, 144, 24, "#e2b278"); for (let y = 234; y < 254; y += 5) R(326, y, 144, 1, "#c98d52"); R(326, 230, 144, 2, "#17181c"); R(326, 252, 144, 2, "#17181c");
    for (let r = 0; r < 3; r++) for (let i = 0; i <= r; i++) { const x = 446 + r * 6, y = 242 + (i - r / 2) * 6; C(x, y, 2.4, "#fbf7ee"); R(x - 1, y - 1, 2, 1, "#d9262c"); } const bx = 340 + ((t * 26) % 96); C(bx, 242, 5, "#1f3fa8"); C(bx - 1.5, 240.5, 1.5, "#8fb0ff");
    g.restore();
    // checkers table and stools
    g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(76, 252, 44, 6, 0, 0, 7); g.fill();
    R(73, 228, 6, 24, "#3a2412"); C(40, 232, 8, "#ff4f5e"); R(38, 238, 4, 14, "#17181c"); C(112, 232, 8, "#27c7e6"); R(110, 238, 4, 14, "#17181c");
    R(48, 190, 56, 40, "#7a4a24"); R(48, 226, 56, 5, "#5a371f"); for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) R(52 + c * 8, 194 + r * 8, 8, 8, (r + c) % 2 ? "#2a1d4a" : "#d9cfb8");
    for (const [c, r, col] of [[1, 0, "#ff4f5e"], [3, 0, "#ff4f5e"], [2, 1, "#ff4f5e"], [0, 3, "#27c7e6"], [2, 3, "#27c7e6"], [3, 2, "#27c7e6"]]) C(56 + c * 8, 198 + r * 8, 3, col);
  }
  function draw(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts; t += dt;
    if (cv.offsetParent === null && !going) return requestAnimationFrame(draw); // hidden while a game is on
    g.clearRect(0, 0, W, H); scene(); if (!going || going.t < 0.5) { walk(dt); astronaut(); }
    for (const o of OBJ) { // markers so it is obvious what can be clicked
      const on = hover === o || (going && going.o === o), cx = o.x + o.w / 2, by = o.y - 6 + Math.sin(t * 3 + o.x) * 2;
      if (on) { g.strokeStyle = o.id === "exit" ? "#ff4f5e" : o.soon ? "#9f97c2" : "#ffd43b"; g.lineWidth = 2; g.setLineDash([6, 4]); g.lineDashOffset = -t * 14; g.strokeRect(o.x - 3, o.y - 3, o.w + 6, o.h + 6); g.setLineDash([]); }

    }
    for (const o of OBJ) if (o.sign) { o.sign.classList.toggle("on", hover === o || A.then === o); o.sign.style.opacity = going ? 0 : 1; }
    if (going) { going.t += dt; const k = Math.min(1, going.t / 0.75), e = k * k * (3 - 2 * k), o = going.o; cv.style.transformOrigin = ((o.x + o.w / 2) / W * 100) + "% " + ((o.y + o.h / 2) / H * 100) + "%"; cv.style.transform = "scale(" + (1 + e * 4.2) + ")"; cv.style.filter = "brightness(" + (1 - Math.max(0, k - 0.55) / 0.45) + ")";
      if (k >= 1) { const o2 = going.o; going = null; if (o2.href) { location.href = o2.href; return; } cv.style.transform = ""; cv.style.filter = ""; o2.go(); } }
    requestAnimationFrame(draw);
  }
  const at = (e) => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H; return OBJ.find((o) => x >= o.x - 4 && x <= o.x + o.w + 4 && y >= o.y - 12 && y <= o.y + o.h + 4) || null; };
  function label(o) { if (!o) { tag.hidden = true; return; } tag.hidden = false; tag.innerHTML = "<b>" + o.name + "</b><small>" + o.sub + "</small>"; tag.style.left = Math.max(12, Math.min(88, (o.x + o.w / 2) / W * 100)) + "%"; tag.style.top = Math.max(2, (o.y - 14) / H * 100) + "%"; tag.className = "roomTag" + (o.id === "exit" ? " ex" : o.soon ? " soon" : ""); }
  cv.addEventListener("pointermove", (e) => { if (going) return; hover = at(e); cv.style.cursor = hover && !hover.soon ? "pointer" : "default"; label(hover); });
  cv.addEventListener("pointerleave", () => { if (!going) { hover = null; label(null); } });
  function enter(o) { if (!o || going || A.then) return; label(o); if (o.soon) return; hover = o; const f = foot(o); A.tx = f.x; A.ty = f.y; A.then = o; A.moving = true; setTimeout(() => { tag.hidden = true; }, 500); }
  // name plates over every game, like the signs on the main deck
  const wrap = cv.parentElement; for (const o of OBJ) { const s = document.createElement("div"); s.className = "roomSign" + (o.id === "exit" ? " ex" : o.soon ? " soon" : ""); s.textContent = o.name; s.style.left = (o.x + o.w / 2) / W * 100 + "%"; s.style.top = (o.y - 5) / H * 100 + "%"; wrap.appendChild(s); o.sign = s; }
  cv.addEventListener("click", (e) => enter(at(e)));
  addEventListener("keydown", (e) => { if (cv.offsetParent === null || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return; const i = "12345".indexOf(e.key); if (i >= 0) enter(OBJ[i]); });
  window.LOUNGE_ROOM = { enter: (id) => enter(OBJ.find((o) => o.id === id)), objects: OBJ };
  requestAnimationFrame(draw);
})();
