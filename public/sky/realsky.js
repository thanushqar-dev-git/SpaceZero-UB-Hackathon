// RealSky: draws the real night sky (stars, constellation lines, planets) for the viewer's place and the
// current time. Used as the living background of the observation deck and of OVERCLOCK.
// Needs astronomy.browser.min.js and sky-data.js loaded first. The place is the one last chosen in the
// star map (saved in this browser), or Buffalo, NY.
(function () {
  "use strict";
  const D = window.SKY_DATA, A = window.Astronomy;
  if (!D || !A) return;
  const DEG = Math.PI / 180;
  const vec = (ra, de) => { ra *= DEG; de *= DEG; return [Math.cos(de) * Math.cos(ra), Math.cos(de) * Math.sin(ra), Math.sin(de)]; };
  const BV = [[-0.4, [150, 175, 255]], [0, [200, 214, 255]], [0.3, [246, 246, 255]], [0.6, [255, 244, 230]], [0.9, [255, 224, 182]], [1.2, [255, 203, 145]], [1.6, [255, 176, 112]], [2.2, [255, 150, 90]]];
  function bvColor(bv) {
    for (let i = 1; i < BV.length; i++) if (bv <= BV[i][0]) { const t = Math.max(0, Math.min(1, (bv - BV[i - 1][0]) / (BV[i][0] - BV[i - 1][0]))); const c = BV[i - 1][1].map((v, k) => Math.round(v + (BV[i][1][k] - v) * t)); return `rgb(${c})`; }
    return "rgb(255,150,90)";
  }
  const STARS = [];
  for (const s of D.S) { if (s[2] > 5.2) break; const v = vec(s[0], s[1]); STARS.push({ v, m: s[2], c: bvColor(s[3]) }); }
  const LINES = [];
  for (const ab in D.LN) for (const seg of D.LN[ab]) { const pts = seg.map(([r, d]) => vec(r, d)); pts.ab = ab; LINES.push(pts); }
  const NAMES = Object.keys(D.CL).filter((ab) => D.CL[ab][4] === 1).map((ab) => ({ name: D.CL[ab][2].toUpperCase(), v: vec(D.CL[ab][0], D.CL[ab][1]) }));
  const PLANETS = ["Moon", "Venus", "Mars", "Jupiter", "Saturn"];
  const PCOL = { Moon: "#f1ede1", Venus: "#fff3d1", Mars: "#ff8f61", Jupiter: "#f3dcb6", Saturn: "#ead59c" };

  function place() {
    try { const p = JSON.parse(localStorage.getItem("overhead.place") || "null"); if (p && isFinite(p.lat) && isFinite(p.lon)) return p; } catch (e) {}
    return { lat: 42.89, lon: -78.88, place: "Buffalo, NY, USA" };
  }
  let cache = { t: 0 };
  function update() {
    const now = Date.now();
    if (cache.rot && now - cache.t < 30000) return cache;
    const p = place(), obs = new A.Observer(p.lat, p.lon, 0), time = A.MakeTime(new Date());
    const rot = A.Rotation_EQJ_HOR(time, obs).rot;
    const planets = PLANETS.map((b) => {
      try { const eq = A.Equator(b, time, obs, true, true), h = A.Horizon(time, obs, eq.ra, eq.dec, "normal"), al = h.altitude * DEG, az = h.azimuth * DEG;
        return { name: b, h: [Math.cos(al) * Math.cos(az), Math.cos(al) * Math.sin(az), Math.sin(al)] }; } catch (e) { return null; }
    }).filter(Boolean);
    cache = { t: now, rot, planets, place: p };
    return cache;
  }
  // equatorial (J2000) unit vector -> horizontal [north, east, up]
  const hor = (r, v) => [r[0][0] * v[0] + r[1][0] * v[1] + r[2][0] * v[2], -(r[0][1] * v[0] + r[1][1] * v[1] + r[2][1] * v[2]), r[0][2] * v[0] + r[1][2] * v[1] + r[2][2] * v[2]];

  // view: {az (deg), alt (deg), fov (deg across the width), pan (deg per second), alpha, pixel, labels, still}
  function draw(ctx, w, h, view, t, dt, dpr = 1) {
    const c = update();
    view.az = (view.az == null ? 180 : view.az) + (view.still ? 0 : dt * (view.pan || 0));
    const az0 = view.az * DEG, alt0 = (view.alt == null ? 45 : view.alt) * DEG, fov = (view.fov || 100) * DEG;
    const ca = Math.cos(alt0), sa = Math.sin(alt0);
    const FN = ca * Math.cos(az0), FE = ca * Math.sin(az0), FU = sa, RN = -Math.sin(az0), RE = Math.cos(az0), UN = -sa * Math.cos(az0), UE = -sa * Math.sin(az0), UU = ca;
    const SC = w / 2 / (2 * Math.tan(fov / 4)), CX = w / 2, CY = h / 2, AL = view.alpha == null ? 1 : view.alpha, ZS = view.starScale || 1;
    const P = (v) => { const den = 1 + v[0] * FN + v[1] * FE + v[2] * FU; if (den < 0.06) return null; const k = (2 / den) * SC; return [CX + k * (v[0] * RN + v[1] * RE), CY - k * (v[0] * UN + v[1] * UE + v[2] * UU)]; };
    const inside = (p, m) => p && p[0] > -m && p[0] < w + m && p[1] > -m && p[1] < h + m;
    // constellation lines
    ctx.save();
    ctx.lineWidth = view.pixel ? 1 : dpr; ctx.lineCap = "round";
    ctx.strokeStyle = `rgba(150,170,255,${(view.pixel ? 0.28 : 0.3) * AL})`;
    ctx.beginPath();
    for (const seg of LINES) {
      if (view.focus && seg.ab === view.focus) continue;
      let prev = null;
      for (const v of seg) { const p = P(hor(c.rot, v)); if (p && prev && Math.abs(p[0] - prev[0]) < w * 0.6) { ctx.moveTo(prev[0], prev[1]); ctx.lineTo(p[0], p[1]); } prev = p; }
    }
    ctx.stroke();
    // one highlighted constellation (the background of a planet in OVERCLOCK)
    if (view.focus) {
      ctx.strokeStyle = `rgba(255,212,59,${0.75 * AL})`; ctx.lineWidth = (view.pixel ? 1 : 2) * dpr; ctx.shadowColor = "rgba(255,212,59,.6)"; ctx.shadowBlur = 8 * dpr;
      ctx.beginPath();
      for (const seg of LINES) {
        if (seg.ab !== view.focus) continue; let prev = null;
        for (const v of seg) { const p = P(hor(c.rot, v)); if (p && prev && Math.abs(p[0] - prev[0]) < w * 0.6) { ctx.moveTo(prev[0], prev[1]); ctx.lineTo(p[0], p[1]); } prev = p; }
      }
      ctx.stroke(); ctx.shadowBlur = 0;
      const cl = D.CL[view.focus];
      if (cl) { const p = P(hor(c.rot, vec(cl[0], cl[1]))); if (p) { ctx.font = Math.round(18 * dpr) + 'px "VT323", monospace'; ctx.textAlign = "center"; ctx.fillStyle = `rgba(255,212,59,${0.8 * AL})`; ctx.fillText(cl[2].toUpperCase(), p[0], p[1] + 34 * dpr); ctx.textAlign = "left"; } }
    }
    // stars
    for (let i = 0; i < STARS.length; i++) {
      const s = STARS[i];
      if (view.pixel && s.m > 4.4) continue;
      const p = P(hor(c.rot, s.v)); if (!inside(p, 6)) continue;
      let a = Math.min(1, 0.22 + (5.3 - s.m) / 3.4 + (ZS - 1) * 0.25) * AL;
      if (!view.still && s.m < 3) a *= 0.86 + 0.14 * Math.sin(t * 2.1 + i * 1.7);
      ctx.globalAlpha = a; ctx.fillStyle = s.c;
      if (view.pixel) { const k = s.m < 1.5 ? 2 : 1; ctx.fillRect(Math.round(p[0]), Math.round(p[1]), k, k); continue; }
      const r = Math.max(0.5, (5.6 - s.m) * 0.4) * dpr * ZS;
      if (s.m < 1.8) { const gl = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 5); gl.addColorStop(0, `rgba(200,212,255,${0.35 * a})`); gl.addColorStop(1, "rgba(200,212,255,0)"); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(p[0], p[1], r * 5, 0, 6.283); ctx.fill(); ctx.fillStyle = s.c; }
      ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // planets and the Moon
    for (const pl of c.planets) {
      const p = P(pl.h); if (!inside(p, 10)) continue;
      ctx.fillStyle = PCOL[pl.name] || "#fff";
      if (view.pixel) { ctx.fillRect(Math.round(p[0]) - 1, Math.round(p[1]) - 1, pl.name === "Moon" ? 3 : 2, pl.name === "Moon" ? 3 : 2); continue; }
      const r = (pl.name === "Moon" ? 5 : 2.6) * dpr * ZS;
      const gl = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 4); gl.addColorStop(0, "rgba(255,230,180,.35)"); gl.addColorStop(1, "rgba(255,230,180,0)");
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(p[0], p[1], r * 4, 0, 6.283); ctx.fill();
      ctx.globalAlpha = AL; ctx.fillStyle = PCOL[pl.name]; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1;
      if (pl.name === "Saturn" && ZS > 1.5) { ctx.strokeStyle = "rgba(234,213,156,.9)"; ctx.lineWidth = 1.4 * dpr; ctx.beginPath(); ctx.ellipse(p[0], p[1], r * 2.3, r * 0.8, -0.35, 0, 6.283); ctx.stroke(); }
      if (view.labels) { ctx.font = Math.round(14 * dpr) + 'px "VT323", monospace'; ctx.fillStyle = `rgba(255,214,150,${0.75 * AL})`; ctx.fillText(pl.name.toUpperCase(), p[0] + r + 5 * dpr, p[1] - r); }
    }
    // constellation names
    if (view.labels) {
      ctx.font = Math.round(13 * dpr) + 'px "VT323", monospace'; ctx.fillStyle = `rgba(160,175,255,${0.42 * AL})`; ctx.textAlign = "center";
      for (const n of NAMES) { const p = P(hor(c.rot, n.v)); if (inside(p, -20)) ctx.fillText(n.name, p[0], p[1]); }
      ctx.textAlign = "left";
    }
    ctx.restore();
  }
  // the brightest planet that is well above the horizon right now (what the telescope aims at)
  function best() {
    const c = update();
    for (const name of ["Jupiter", "Venus", "Saturn", "Mars", "Moon"]) {
      const pl = c.planets.find((q) => q.name === name); if (!pl) continue;
      const alt = Math.asin(pl.h[2]) / DEG; if (alt < 10) continue;
      return { name, alt, az: ((Math.atan2(pl.h[1], pl.h[0]) / DEG) % 360 + 360) % 360 };
    }
    return null;
  }
  // where a constellation is in this sky right now (azimuth/altitude in degrees); it may be below the horizon
  function locate(ab) {
    const cl = D.CL[ab]; if (!cl) return null; const h = hor(update().rot, vec(cl[0], cl[1]));
    return { az: ((Math.atan2(h[1], h[0]) / DEG) % 360 + 360) % 360, alt: Math.asin(Math.max(-1, Math.min(1, h[2]))) / DEG, name: cl[2] };
  }
  window.RealSky = { draw, best, locate, place: () => update().place };
})();
