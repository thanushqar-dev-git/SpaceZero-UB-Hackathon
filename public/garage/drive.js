// TEST DRIVE: take whatever you built in the Garage out into the open.
// Cars, trucks, tanks and rovers drive; motorcycles and bicycles lean into turns; planes, helicopters, drones and
// rockets fly; boats sail on a lake; anything else rides a hover pad. Worlds: desert, forest, plains and the Moon.
// Everything is in millimetres, like the Garage itself.
import * as THREE from "three";

const WS = 1600000; // the world is 1.6 km across
const BIOMES = {
  desert: { name: "DESERT", sky: "#e9b46e", fog: "#e8c28a", ground: ["#a8703c", "#c48d52", "#d9a466"], hemi: ["#fff2d6", "#a0703a"], sun: "#fff1d0", amp: 7000 },
  forest: { name: "FOREST", sky: "#9cc7e8", fog: "#a9c9b0", ground: ["#2f4f24", "#3f6b30", "#5a8a3c"], hemi: ["#dff0ff", "#2b3a1e"], sun: "#fff7e6", amp: 26000 },
  plains: { name: "PLAINS", sky: "#7fb8ea", fog: "#a9cbe6", ground: ["#3f6f25", "#5a8c34", "#7aa548"], hemi: ["#e6f4ff", "#4a5d2a"], sun: "#fffaf0", amp: 9000 },
  moon: { name: "MOON", sky: "#03030a", fog: "#03030a", ground: ["#3e3e44", "#56565d", "#6e6e76"], hemi: ["#9aa0b8", "#222228"], sun: "#ffffff", amp: 9000 },
};
const TUNE = { // top speed (mm/s), acceleration, turn rate
  ground: { vmax: 33000, acc: 9000, turn: 1.6 }, bike: { vmax: 36000, acc: 10000, turn: 1.9 }, roll: { vmax: 16000, acc: 6000, turn: 2.2 },
  hover: { vmax: 26000, acc: 9000, turn: 2.2 }, water: { vmax: 21000, acc: 6000, turn: 1.3 },
  plane: { vmax: 80000, acc: 14000, turn: 0.9 }, heli: { vmax: 38000, acc: 9000, turn: 1.5 }, rocket: { vmax: 30000, acc: 9000, turn: 1.6 },
};
const HINTS = {
  ground: "<b>W S</b> drive · <b>A D</b> steer · <b>SHIFT</b> boost · <b>SPACE</b> jump",
  bike: "<b>W S</b> ride · <b>A D</b> lean · <b>SHIFT</b> boost · <b>SPACE</b> wheelie hop",
  roll: "<b>W S</b> roll · <b>A D</b> steer · <b>SPACE</b> bounce",
  hover: "<b>W S</b> hover · <b>A D</b> turn · <b>SHIFT</b> boost · <b>SPACE</b> jump",
  water: "<b>W S</b> throttle · <b>A D</b> steer · <b>SHIFT</b> boost · stay on the water",
  plane: "<b>W S</b> throttle · <b>A D</b> bank · <b>SPACE</b> climb · <b>C</b> dive · get up to speed to take off",
  heli: "<b>W S</b> forward / back · <b>A D</b> turn · <b>SPACE</b> up · <b>C</b> down",
  rocket: "<b>SPACE</b> thrust · <b>W A S D</b> steer · let go to fall back down",
};
const VERB = { ground: "TEST DRIVE", bike: "TEST RIDE", roll: "TEST ROLL", hover: "HOVER RIDE", water: "TEST SAIL", plane: "TEST FLIGHT", heli: "TEST FLIGHT", rocket: "LAUNCH" };
export const driveVerb = (kind) => VERB[kind] || "TEST DRIVE";

/* ---------- noise for the terrain ---------- */
function hash(x, y, seed) { let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, y, seed) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, seed), b = hash(xi + 1, yi, seed), c = hash(xi, yi + 1, seed), d = hash(xi + 1, yi + 1, seed); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, y, seed, oct = 4) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f, seed + i * 17); f *= 2.03; a *= 0.5; } return s; }
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/* ---------- the rider: a little low-poly person (he or she) who sits on bikes and karts or stands on boards ---------- */
const LOOKS = { skin: ["#f1c9a5", "#c98e5f", "#7a4a2c"], outfit: ["#1f7ae0", "#d8262f", "#2a9d4a", "#f2b600", "#9b6bff"] };
function loadLook() { const d = { g: "he", skin: 1, outfit: 0 }; try { return Object.assign(d, JSON.parse(localStorage.getItem("ssz.rider")) || {}); } catch (e) { return d; } }
function saveLook(l) { try { localStorage.setItem("ssz.rider", JSON.stringify(l)); } catch (e) {} }
const UP = new THREE.Vector3(0, 1, 0);
function makeRider(look, helmet) {
  const g = new THREE.Group(), she = look.g === "she";
  const M = (c, r = 0.75, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, envMapIntensity: 0.4 });
  const skin = M(LOOKS.skin[look.skin % 3]), cloth = M(LOOKS.outfit[look.outfit % 5], 0.8), pants = M("#23262e", 0.85), shoe = M("#f2f2f4", 0.6), hairM = M(she ? "#4a2a18" : "#2b1d14", 0.95);
  const add = (m) => { m.castShadow = true; g.add(m); return m; };
  const limb = (r, mat) => add(new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.88, 1, 10), mat));
  const ball = (r, mat) => add(new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), mat));
  const P = {
    torso: limb(she ? 128 : 145, cloth), hips: ball(she ? 135 : 125, pants), chest: ball(she ? 140 : 155, cloth), neck: limb(42, skin), head: ball(100, skin),
    ua: [limb(48, cloth), limb(48, cloth)], la: [limb(40, skin), limb(40, skin)], el: [ball(46, cloth), ball(46, cloth)], hand: [ball(42, skin), ball(42, skin)],
    th: [limb(66, pants), limb(66, pants)], sh: [limb(54, pants), limb(54, pants)], kn: [ball(62, pants), ball(62, pants)], foot: [add(new THREE.Mesh(new THREE.BoxGeometry(250, 75, 105), shoe)), add(new THREE.Mesh(new THREE.BoxGeometry(250, 75, 105), shoe))],
  };
  const headGrp = new THREE.Group(); g.add(headGrp); P.headGrp = headGrp;
  if (helmet) {
    const hm = new THREE.Mesh(new THREE.SphereGeometry(helmet === "bike" ? 118 : 132, 20, 14, 0, Math.PI * 2, 0, Math.PI * (helmet === "bike" ? 0.55 : 0.72)), M(helmet === "bike" ? LOOKS.outfit[(look.outfit + 2) % 5] : "#f2f2f4", 0.35, 0.2)); hm.castShadow = true; headGrp.add(hm);
    if (helmet === "moto") { const vis = new THREE.Mesh(new THREE.BoxGeometry(60, 80, 190), M("#151a22", 0.1, 0.6)); vis.position.set(115, -10, 0); headGrp.add(vis); const stripe = new THREE.Mesh(new THREE.BoxGeometry(260, 30, 40), cloth); stripe.position.y = 120; headGrp.add(stripe); }
  } else {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(108, 18, 12, 0, Math.PI * 2, 0, Math.PI * (she ? 0.62 : 0.5)), hairM); hair.position.set(-12, 6, 0); headGrp.add(hair);
  }
  if (she) { const tail = new THREE.Mesh(new THREE.CapsuleGeometry(42, 170, 4, 8), hairM); tail.position.set(-120, -40, 0); tail.rotation.z = -0.5; headGrp.add(tail); const tie = new THREE.Mesh(new THREE.TorusGeometry(40, 12, 6, 12), cloth); tie.position.set(-98, 20, 0); tie.rotation.y = Math.PI / 2; tie.rotation.x = -0.4; headGrp.add(tie); }
  return { g, P };
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion();
function placeLimb(mesh, a, b) { _d.subVectors(b, a); const L = _d.length() || 1; mesh.position.copy(a).addScaledVector(_d, 0.5); mesh.scale.set(1, L, 1); mesh.quaternion.setFromUnitVectors(UP, _d.divideScalar(L)); }
function ik(a, b, l1, l2, hint) { // two-bone joint (knee or elbow) bending toward the hint direction
  const d = _a.subVectors(b, a), dist = Math.min(Math.max(d.length(), 1), l1 + l2 - 1), dir = d.clone().normalize();
  const x = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const perp = hint.clone().addScaledVector(dir, -hint.dot(dir)).normalize();
  return a.clone().addScaledVector(dir, x).addScaledVector(perp, h);
}
function poseRider(R, J) { // J: hip, chest, hands[2], feet[2] in vehicle space; knee/elbow hints
  const P = R.P, side = new THREE.Vector3(0, 0, 1), up = J.chest.clone().sub(J.hip).normalize();
  placeLimb(P.torso, J.hip, J.chest); P.hips.position.copy(J.hip); P.chest.position.copy(J.chest).addScaledVector(up, -40);
  const neckTop = J.chest.clone().addScaledVector(up, 150); placeLimb(P.neck, J.chest, neckTop);
  const head = neckTop.clone().addScaledVector(up, 95); P.head.position.copy(head); P.headGrp.position.copy(head); P.headGrp.quaternion.setFromUnitVectors(UP, up);
  for (let i = 0; i < 2; i++) {
    const sg = i ? -1 : 1, sh = J.chest.clone().addScaledVector(side, sg * (J.she ? 170 : 195)).addScaledVector(up, 40), hp = J.hip.clone().addScaledVector(side, sg * 105);
    const el = ik(sh, J.hands[i], 300, 280, J.elbow.clone().addScaledVector(side, sg * 0.8)); placeLimb(P.ua[i], sh, el); placeLimb(P.la[i], el, J.hands[i]); P.el[i].position.copy(el); P.hand[i].position.copy(J.hands[i]);
    const ankle = J.feet[i].clone().add(new THREE.Vector3(-40, 70, 0)), kn = ik(hp, ankle, 450, 440, J.knee.clone().addScaledVector(side, sg * 0.25));
    placeLimb(P.th[i], hp, kn); placeLimb(P.sh[i], kn, ankle); P.kn[i].position.copy(kn); P.foot[i].position.copy(J.feet[i]).add(new THREE.Vector3(30, 38, 0));
  }
}

/* ---------- sounds: each kind of ride gets its own voice ---------- */
function makeSound(kind, tid) {
  let ac; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
  const out = ac.createGain(); out.gain.value = 0.75; out.connect(ac.destination);
  const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const noise = (type, f, q) => { const n = ac.createBufferSource(); n.buffer = nb; n.loop = true; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q || 0.7; const gn = ac.createGain(); gn.gain.value = 0; n.connect(fl); fl.connect(gn); gn.connect(out); n.start(); return { f: fl, g: gn }; };
  const osc = (type, f) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.start(); return o; };
  // an engine: two oscillators through a low-pass, with a pulsing "firing" tremolo
  const engine = (wave, f, cut) => { const o1 = osc(wave, f), o2 = osc(wave, f * 2.01), sub = osc("sine", f / 2), fl = ac.createBiquadFilter(), g = ac.createGain(), am = ac.createGain(), lfo = osc("square", f / 2), depth = ac.createGain();
    fl.type = "lowpass"; fl.frequency.value = cut; am.gain.value = 0.6; depth.gain.value = 0.35; lfo.connect(depth); depth.connect(am.gain); g.gain.value = 0;
    const m2 = ac.createGain(); m2.gain.value = 0.5; o1.connect(fl); o2.connect(m2); m2.connect(fl); sub.connect(fl); fl.connect(am); am.connect(g); g.connect(out); return { o1, o2, sub, lfo, fl, g }; };
  const wind = noise("bandpass", 700, 0.4);
  const S = { ac, out, muted: false, wind };
  const ev = tid === "rover" || tid === "drone";
  if (kind === "ground" && !ev) S.eng = engine("sawtooth", 40, 520);
  if (kind === "bike" && tid !== "bicycle") S.eng = engine("square", 60, 900);
  if (kind === "water") { S.eng = engine("square", 50, 600); S.splash = noise("bandpass", 1300, 0.6); }
  if (kind === "plane") { S.eng = engine("sawtooth", 45, 700); }
  if (kind === "heli") { S.thump = noise("lowpass", 260); S.blade = osc("square", 5); const d = ac.createGain(); d.gain.value = 0.2; S.blade.connect(d); d.connect(S.thump.g.gain); S.whine = ac.createGain(); S.whine.gain.value = 0; const w = osc("sine", 820); w.connect(S.whine); S.whine.connect(out); S.whineO = w; }
  if (kind === "rocket") { S.roar = noise("lowpass", 300, 0.5); S.rumble = ac.createGain(); S.rumble.gain.value = 0; const r = osc("sawtooth", 38); const f2 = ac.createBiquadFilter(); f2.type = "lowpass"; f2.frequency.value = 120; r.connect(f2); f2.connect(S.rumble); S.rumble.connect(out); }
  if (kind === "hover") { S.hum = ac.createGain(); S.hum.gain.value = 0; S.h1 = osc("sine", 110); S.h2 = osc("triangle", 111.5); const vib = osc("sine", 5.5), vd = ac.createGain(); vd.gain.value = 3; vib.connect(vd); vd.connect(S.h1.frequency); vd.connect(S.h2.frequency); S.h1.connect(S.hum); S.h2.connect(S.hum); S.hum.connect(out); }
  if (ev) { S.whine = ac.createGain(); S.whine.gain.value = 0; S.whineO = osc("sine", 300); S.whineO.connect(S.whine); S.whine.connect(out); }
  if (kind === "roll") S.rumbleN = noise("lowpass", 180);
  if (tid === "tank" || tid === "bicycle") S.tick = 0;
  const env = (node, v, t) => { node.gain.cancelScheduledValues(ac.currentTime); node.gain.setValueAtTime(v, ac.currentTime); node.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + t); };
  const blipN = (type, f, v, t, q) => { const n = ac.createBufferSource(); n.buffer = nb; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q || 1; const g = ac.createGain(); n.connect(fl); fl.connect(g); g.connect(out); env(g, v, t); n.start(); n.stop(ac.currentTime + t + 0.05); };
  const tone = (type, f, v, t, f2) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, ac.currentTime); if (f2) o.frequency.exponentialRampToValueAtTime(f2, ac.currentTime + t); o.connect(g); g.connect(out); env(g, v, t); o.start(); o.stop(ac.currentTime + t + 0.05); };
  S.thud = (v) => { tone("sine", 140, 0.25 * v, 0.35, 40); blipN("lowpass", 300, 0.25 * v, 0.25); };
  S.bump = () => { tone("sine", 90, 0.22, 0.25, 45); blipN("lowpass", 500, 0.18, 0.15); };
  S.whoosh = () => blipN("bandpass", 900, 0.15, 0.4, 0.8);
  S.horn = () => {
    if (tid === "bicycle") { tone("sine", 2600, 0.12, 0.6); tone("sine", 3150, 0.08, 0.5); }
    else if (kind === "water") { tone("sawtooth", 110, 0.18, 1.2); tone("sawtooth", 165, 0.1, 1.2); }
    else if (tid === "truck") { tone("sawtooth", 220, 0.16, 0.9); tone("sawtooth", 277, 0.12, 0.9); }
    else if (kind === "hover" || tid === "rocket") tone("square", 1400, 0.1, 0.35, 300);
    else if (kind === "bike") tone("square", 520, 0.12, 0.35);
    else { tone("square", 440, 0.1, 0.45); tone("square", 554, 0.08, 0.45); }
  };
  S.update = (sp, thr, upK, air, onGround, dt, v, vmax) => {
    const t = ac.currentTime, lerp = (p, x) => p.setTargetAtTime(x, t, 0.08);
    lerp(wind.g.gain, Math.min(0.3, sp * sp * 0.25 + (air ? 0.05 : 0))); lerp(wind.f.frequency, 400 + sp * 1600);
    if (S.eng) {
      const gears = kind === "plane" ? 1 : 5, span = 1 / gears, gear = Math.min(gears - 1, Math.floor(sp / span)), frac = (sp - gear * span) / span;
      const idle = kind === "bike" ? 55 : kind === "water" ? 48 : kind === "plane" ? 42 : tid === "tank" ? 26 : tid === "truck" ? 30 : 36;
      const range = kind === "bike" ? 150 : kind === "plane" ? 70 : tid === "tank" ? 34 : 75;
      const f = idle + (gears > 1 ? frac * range + gear * 6 : sp * range) + (thr > 0 ? 6 : 0);
      for (const [o, m] of [[S.eng.o1, 1], [S.eng.o2, 2.01], [S.eng.sub, 0.5]]) lerp(o.frequency, f * m);
      lerp(S.eng.lfo.frequency, kind === "plane" ? 12 + sp * 30 : f / 2); lerp(S.eng.fl.frequency, 350 + sp * 1300 + (thr > 0 ? 250 : 0)); lerp(S.eng.g.gain, (thr !== 0 ? 0.16 : 0.09) * (kind === "plane" ? 1.2 : 1));
    }
    if (S.splash) { lerp(S.splash.g.gain, Math.min(0.28, sp * 0.35)); }
    if (S.thump) { lerp(S.blade.frequency, air || upK ? 6.5 : 4.5); lerp(S.thump.g.gain, air || upK ? 0.3 : 0.2); lerp(S.whine.gain, 0.025); lerp(S.whineO.frequency, 780 + sp * 200); }
    if (S.roar) { lerp(S.roar.g.gain, upK ? 0.55 : 0.03); lerp(S.roar.f.frequency, upK ? 700 : 200); lerp(S.rumble.gain, upK ? 0.25 : 0); }
    if (S.hum) { lerp(S.hum.gain, 0.07 + sp * 0.05); lerp(S.h1.frequency, 105 + sp * 150); lerp(S.h2.frequency, 106.5 + sp * 152); }
    if (S.whine && !S.thump) { lerp(S.whine.gain, 0.02 + sp * 0.05); lerp(S.whineO.frequency, 260 + sp * 1100); }
    if (S.rumbleN) lerp(S.rumbleN.g.gain, Math.min(0.3, sp * 0.4));
    if (S.tick !== undefined && onGround) { S.tick += Math.abs(v) * dt / (tid === "tank" ? 700 : 900); if (S.tick > 1) { S.tick = 0; if (tid === "tank") tone("square", 180 + Math.random() * 40, 0.03, 0.05); else blipN("highpass", 5000, 0.04, 0.03); } }
  };
  S.setMuted = (m) => { S.muted = m; out.gain.setTargetAtTime(m ? 0 : 0.75, ac.currentTime, 0.05); };
  S.close = () => { try { ac.close(); } catch (e) {} };
  return S;
}

export function createDrive({ renderer, source, name, kind, envTexture, onExit, spec }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 60, 1400000);
  scene.environment = envTexture || null;
  const T = TUNE[kind] || TUNE.hover;
  let biome = kind === "water" ? "forest" : "plains", B = BIOMES[biome], craters = [], lakeOn = kind === "water";

  /* ---------- the vehicle: a copy of what's on the bench ---------- */
  const veh = new THREE.Group(), tilt = new THREE.Group(), roller = new THREE.Group(), fit = new THREE.Group(), body = source.clone(true);
  veh.add(tilt); tilt.add(roller); roller.add(fit); fit.add(body);
  body.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material && "emissiveIntensity" in o.material) o.material.emissiveIntensity = 0; } });
  let bb = new THREE.Box3().setFromObject(fit), sz = bb.getSize(new THREE.Vector3());
  // long thin things (a katana, a broom, a skateboard) become a board you stand on
  const dims = [sz.x, sz.y, sz.z], sorted = [...dims].sort((a, b) => b - a), board = kind === "hover" && sorted[0] > sorted[1] * 2.3;
  if (board) { const ax = dims.indexOf(sorted[0]); if (ax === 1) fit.rotation.z = -Math.PI / 2; else if (ax === 2) fit.rotation.y = Math.PI / 2; fit.updateMatrixWorld(true); bb = new THREE.Box3().setFromObject(fit); sz = bb.getSize(new THREE.Vector3()); }
  let scale = 1;
  if (board) scale = 2200 / Math.max(sz.x, 1);
  else if (kind === "hover") scale = 1800 / Math.max(sz.x, sz.y, sz.z, 1);
  else if (kind === "heli" && Math.max(sz.x, sz.z) < 1200) scale = 1200 / Math.max(sz.x, sz.z, 1); // tiny drones get scaled up so you can see them
  fit.scale.setScalar(scale); fit.updateMatrixWorld(true);
  bb = new THREE.Box3().setFromObject(fit); sz = bb.getSize(new THREE.Vector3());
  const ctr = bb.getCenter(new THREE.Vector3());
  fit.position.x -= ctr.x; fit.position.z -= ctr.z; fit.position.y -= bb.min.y;
  if (kind === "roll") { fit.position.y -= sz.y / 2; roller.position.y = sz.y / 2; } // a lone wheel rolls about its middle
  let pad = null, deckY = sz.y;
  if (board) { const glow = new THREE.Mesh(new THREE.CircleGeometry(Math.max(sz.z, 200) * 1.6, 32), new THREE.MeshBasicMaterial({ color: "#6fe3ff", transparent: true, opacity: 0.5 })); glow.rotation.x = Math.PI / 2; glow.position.y = -40; glow.scale.x = 3.2; pad = { userData: { glow } }; roller.add(glow); }
  if (kind === "hover" && !board) { // a glowing hover pad to ride on
    const pr = Math.max(sz.x, sz.z) * 0.5 + 900;
    pad = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(pr, pr * 0.85, 220, 48), new THREE.MeshStandardMaterial({ color: "#1b1934", metalness: 0.8, roughness: 0.3 }));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(pr, 45, 8, 64), new THREE.MeshBasicMaterial({ color: "#6fe3ff" })); ring.rotation.x = Math.PI / 2; ring.position.y = 110;
    const glow = new THREE.Mesh(new THREE.CircleGeometry(pr * 0.9, 48), new THREE.MeshBasicMaterial({ color: "#6fe3ff", transparent: true, opacity: 0.55 })); glow.rotation.x = Math.PI / 2; glow.position.y = -115;
    disc.castShadow = true; pad.add(disc, ring, glow); pad.position.y = -110; roller.add(pad);
    pad.userData.glow = glow; pad.userData.r = pr; deckY = 0;
  }
  const size = Math.max(sz.x, sz.z, sz.y), len = Math.max(sz.x, 400), wid = Math.max(sz.z, 300);
  // spinning bits: wheels roll with speed, rotors and propellers whirl
  const spinners = [];
  veh.updateMatrixWorld(true);
  body.traverse((o) => { if (o.userData && o.userData.spin) { const q = o.getWorldQuaternion(new THREE.Quaternion()), ax = new THREE.Vector3(0, 1, 0).applyQuaternion(q); const r = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).y / 2 || 300; spinners.push({ o, kind: o.userData.spin, sign: Math.sign(ax.z) || 1, r }); } });
  scene.add(veh);
  // the rider
  let riderLook = loadLook(), rider = null, riderSpec = null;
  const riderable = (spec && spec.rider && (kind === "bike" || kind === "ground")) || kind === "hover";
  if (spec && spec.rider) { const r = spec.rider; const map = (a) => body.localToWorld(new THREE.Vector3(a[0], a[1], a[2] || 0)); riderSpec = { pose: r.pose, helmet: r.helmet, seat: map(r.seat), bars: map([r.bars[0], r.bars[1], 0]), barZ: Math.abs(r.bars[2] || 250) * scale, feet: map([r.feet[0], r.feet[1], 0]), footZ: Math.abs(r.feet[2] || 150) * scale, crank: (r.crank || 165) * scale }; }
  else if (kind === "hover") {
    let deck = deckY;
    if (board) { // find the real top surface under each foot
      veh.updateMatrixWorld(true); const rc = new THREE.Raycaster(), hits = [];
      for (const fx of [-230, 0, 230]) { rc.set(new THREE.Vector3(fx, sz.y + 5000, 0), new THREE.Vector3(0, -1, 0)); const h = rc.intersectObject(fit, true)[0]; if (h) hits.push(h.point.y); }
      if (hits.length) deck = hits.reduce((a2, b2) => a2 + b2, 0) / hits.length;
    }
    riderSpec = { pose: "stand", helmet: null, deck, x: board ? 0 : -(Math.max(sz.x, sz.z) / 2 + 380) };
  }
  function buildRider() { if (rider) { roller.remove(rider.g); rider.g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); } rider = riderSpec ? makeRider(riderLook, riderSpec.helmet) : null; if (rider) roller.add(rider.g); }
  function riderPose(t, crankA, steer) {
    if (!rider) return; const R = riderSpec, V = (x, y, z) => new THREE.Vector3(x, y, z), J = { she: riderLook.g === "she" };
    if (R.pose === "stand") {
      const y0 = R.deck, x0 = R.x, bob = Math.sin(t * 2.4) * 25;
      J.hip = V(x0, y0 + 820 + bob, 0); J.chest = V(x0 + 70, y0 + 1300 + bob, steer * 60);
      J.hands = [V(x0 + 380, y0 + 1060 + bob, 560), V(x0 - 340, y0 + 1110 + bob, -540)]; J.feet = [V(x0 + 230, y0, 110), V(x0 - 230, y0, -110)];
      J.knee = V(1, 0.15, 0); J.elbow = V(0, -1, 0);
    } else if (R.pose === "kart") {
      J.hip = R.seat.clone().add(V(0, 80, 0)); J.chest = J.hip.clone().add(V(-150, 450, 0));
      J.hands = [V(R.bars.x, R.bars.y, R.barZ), V(R.bars.x, R.bars.y, -R.barZ)]; J.feet = [V(R.feet.x, R.feet.y, R.footZ), V(R.feet.x, R.feet.y, -R.footZ)];
      J.knee = V(0.3, 1, 0); J.elbow = V(0, -1, 0);
    } else {
      J.hip = R.seat.clone().add(V(0, 95, 0)); const lean = Math.atan2(R.bars.x - J.hip.x, Math.max(200, R.bars.y + 380 - J.hip.y));
      J.chest = J.hip.clone().add(V(Math.sin(lean) * 470, Math.cos(lean) * 470, 0));
      J.hands = [V(R.bars.x, R.bars.y, R.barZ), V(R.bars.x, R.bars.y, -R.barZ)];
      if (R.pose === "pedal") J.feet = [V(R.feet.x + Math.cos(crankA) * R.crank, R.feet.y + Math.sin(crankA) * R.crank, R.footZ), V(R.feet.x - Math.cos(crankA) * R.crank, R.feet.y - Math.sin(crankA) * R.crank, -R.footZ)];
      else J.feet = [V(R.feet.x, R.feet.y, R.footZ), V(R.feet.x, R.feet.y, -R.footZ)];
      J.knee = V(1, 0.6, 0); J.elbow = V(-0.3, -1, 0);
    }
    poseRider(rider, J);
  }
  buildRider();

  /* ---------- lights, sky ---------- */
  const hemi = new THREE.HemisphereLight("#ffffff", "#444444", 1.2); scene.add(hemi);
  const sun = new THREE.DirectionalLight("#ffffff", 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004;
  const sh = Math.max(14000, size * 2.5); Object.assign(sun.shadow.camera, { left: -sh, right: sh, top: sh, bottom: -sh, near: 100, far: 260000 });
  scene.add(sun, sun.target);
  const starGeo = new THREE.BufferGeometry(), sp = new Float32Array(2400 * 3);
  for (let i = 0; i < 2400; i++) { const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = 1100000; sp[i * 3] = r * Math.sqrt(1 - u * u) * Math.cos(a); sp[i * 3 + 1] = Math.abs(r * u); sp[i * 3 + 2] = r * Math.sqrt(1 - u * u) * Math.sin(a); }
  starGeo.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: "#ffffff", size: 2, sizeAttenuation: false, fog: false })); scene.add(stars);
  const earth = new THREE.Group();
  const earthBall = new THREE.Mesh(new THREE.SphereGeometry(60000, 48, 24), new THREE.MeshStandardMaterial({ color: "#2a6fd6", roughness: 0.7, emissive: "#0b2a5a", emissiveIntensity: 0.6, fog: false }));
  const land = new THREE.Mesh(new THREE.IcosahedronGeometry(60600, 2), new THREE.MeshStandardMaterial({ color: "#3d8a46", roughness: 0.9, flatShading: true, transparent: true, opacity: 0.85, fog: false }));
  earth.add(earthBall, land); earth.position.set(-500000, 420000, -700000); scene.add(earth);
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(30000, 24, 12), new THREE.MeshBasicMaterial({ color: "#fff6d8", fog: false })); scene.add(sunBall);

  /* ---------- terrain ---------- */
  let terrain = null, water = null, scenery = [], obstacles = [];
  function H(x, z) {
    const s = 1 / 180000; let h;
    if (biome === "desert") h = (Math.sin(x / 26000 + Math.sin(z / 61000) * 2.2) * 0.5 + 0.5) * B.amp * 0.8 + fbm(x * s, z * s, 3) * B.amp * 0.9;
    else if (biome === "moon") { h = fbm(x * s, z * s, 9) * B.amp; for (const c of craters) { const d = Math.hypot(x - c.x, z - c.z); if (d < c.r * 1.35) h += d < c.r ? -c.d * (1 - (d / c.r) ** 2) : c.d * 0.35 * (1 - Math.abs(d - c.r * 1.15) / (c.r * 0.2)); } }
    else h = fbm(x * s, z * s, biome === "forest" ? 5 : 7) * B.amp + fbm(x * s * 6, z * s * 6, 11, 2) * B.amp * 0.08;
    const d0 = Math.hypot(x, z); h -= (1 - Math.min(1, d0 / 28000)) * (h - H0) * 0.85; // a fairly flat start area
    if (lakeOn) { const t = Math.min(1, d0 / 420000); h = h * t * t - 9000 * (1 - t * t) + (t > 0.98 ? 4000 : 0); }
    return h;
  }
  let H0 = 0;
  function buildWorld() {
    B = BIOMES[biome];
    for (const o of [terrain, water, ...scenery]) if (o) { scene.remove(o); o.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); }); }
    scenery = []; obstacles = [];
    const R = rng(biome.length * 977 + 7);
    craters = biome === "moon" ? Array.from({ length: 70 }, () => ({ x: (R() - 0.5) * WS, z: (R() - 0.5) * WS, r: 8000 + R() * 60000, d: 2500 + R() * 9000 })).filter((c) => Math.hypot(c.x, c.z) > c.r * 1.5 + 20000) : [];
    H0 = 0; const save = lakeOn; lakeOn = false; H0 = (() => { const s = 1 / 180000; return biome === "desert" ? 0.5 * B.amp * 0.8 + fbm(0, 0, 3) * B.amp * 0.9 : biome === "moon" ? fbm(0, 0, 9) * B.amp : fbm(0, 0, biome === "forest" ? 5 : 7) * B.amp; })(); lakeOn = save;
    const N = 220, geo = new THREE.PlaneGeometry(WS, WS, N, N); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c0 = new THREE.Color(B.ground[0]), c1 = new THREE.Color(B.ground[1]), c2 = new THREE.Color(B.ground[2]), tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), h = H(x, z); pos.setY(i, h);
      const n = fbm(x / 40000, z / 40000, 21, 2), hh = (h + B.amp * 0.2) / (B.amp * 1.4);
      tmp.copy(c0).lerp(c1, Math.min(1, Math.max(0, hh + (n - 0.5) * 0.6))).lerp(c2, Math.max(0, (n - 0.62) * 2));
      if (lakeOn && h < 600) tmp.set(B === BIOMES.moon ? "#9a9aa2" : "#d8c48e");
      col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
    terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, flatShading: true, envMapIntensity: 0.12 }));
    terrain.receiveShadow = true; scene.add(terrain);
    if (lakeOn) { water = new THREE.Mesh(new THREE.PlaneGeometry(WS, WS, 1, 1), new THREE.MeshStandardMaterial({ color: biome === "moon" ? "#7fb6d9" : "#2f7fc4", roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.82 })); water.rotation.x = -Math.PI / 2; water.position.y = 0; water.receiveShadow = true; scene.add(water); }
    // scenery: trees, cacti, rocks
    const place = (count, minD, fn) => { let n = 0, guard = 0; while (n < count && guard++ < count * 6) { const x = (R() - 0.5) * WS * 0.96, z = (R() - 0.5) * WS * 0.96; if (Math.hypot(x, z) < minD) continue; const y = H(x, z); if (lakeOn && y < 300) continue; fn(x, y, z, n++); } };
    const inst = (geo2, mat, count) => { mat.envMapIntensity = 0.25; const m = new THREE.InstancedMesh(geo2, mat, count); m.castShadow = true; m.receiveShadow = true; m.count = 0; scene.add(m); scenery.push(m); return m; };
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), C = new THREE.Color();
    const put = (mesh, x, y, z, sx, sy, sz2, ry, color) => { Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry || 0); M.compose(P.set(x, y, z), Q, S.set(sx, sy, sz2)); mesh.setMatrixAt(mesh.count, M); if (color) mesh.setColorAt(mesh.count, C.set(color)); mesh.count++; };
    if (biome === "forest" || biome === "plains") {
      const many = biome === "forest" ? 1100 : 140;
      const trunk = inst(new THREE.CylinderGeometry(180, 280, 3200, 7), new THREE.MeshStandardMaterial({ color: "#5a3d24", roughness: 1, flatShading: true }), many);
      const leaves = inst(biome === "forest" ? new THREE.ConeGeometry(1900, 6400, 7) : new THREE.IcosahedronGeometry(2300, 0), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9, flatShading: true }), many);
      const leaves2 = biome === "forest" ? inst(new THREE.ConeGeometry(1500, 4600, 7), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9, flatShading: true }), many) : null;
      place(many, 14000, (x, y, z) => { const s2 = 0.7 + R() * 0.8, g = ["#2f5d2a", "#3c6e2f", "#28502a", "#4b7a35"][Math.floor(R() * 4)];
        put(trunk, x, y + 1500 * s2, z, s2, s2, s2); put(leaves, x, y + (biome === "forest" ? 5600 : 4800) * s2, z, s2, s2, s2, R() * 6, biome === "plains" ? "#4f8a37" : g);
        if (leaves2) put(leaves2, x, y + 8600 * s2, z, s2, s2, s2, R() * 6, g); obstacles.push({ x, z, r: 450 * s2 }); });
      [trunk, leaves, leaves2].forEach((m) => { if (m) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } });
    }
    if (biome === "desert") {
      const cac = inst(new THREE.CapsuleGeometry(320, 3600, 4, 8), new THREE.MeshStandardMaterial({ color: "#4f7a3a", roughness: 0.9, flatShading: true }), 220);
      const arm = inst(new THREE.CapsuleGeometry(220, 1200, 4, 8), new THREE.MeshStandardMaterial({ color: "#4f7a3a", roughness: 0.9, flatShading: true }), 440);
      place(220, 15000, (x, y, z) => { const s2 = 0.7 + R() * 0.7, ry = R() * 6; put(cac, x, y + 2100 * s2, z, s2, s2, s2, ry);
        const dx = Math.cos(ry) * 560 * s2, dz = -Math.sin(ry) * 560 * s2; put(arm, x + dx, y + 2600 * s2, z + dz, s2, s2, s2); put(arm, x - dx, y + 3200 * s2, z - dz, s2 * 0.8, s2 * 0.8, s2 * 0.8); obstacles.push({ x, z, r: 380 * s2 }); });
      [cac, arm].forEach((m) => (m.instanceMatrix.needsUpdate = true));
    }
    const rockC = { desert: "#a0623a", forest: "#6d6a63", plains: "#8a8780", moon: "#77777e" }[biome];
    const rocks = inst(new THREE.DodecahedronGeometry(900, 0), new THREE.MeshStandardMaterial({ color: rockC, roughness: 1, flatShading: true }), biome === "moon" ? 420 : 200);
    place(biome === "moon" ? 420 : 200, 12000, (x, y, z) => { const s2 = 0.4 + R() * (biome === "moon" ? 2.4 : 1.6); put(rocks, x, y + 200 * s2, z, s2 * (0.8 + R() * 0.5), s2 * (0.5 + R() * 0.5), s2, R() * 6); if (s2 > 1.2) obstacles.push({ x, z, r: 800 * s2 }); });
    rocks.instanceMatrix.needsUpdate = true;
    // sky
    scene.background = new THREE.Color(B.sky); scene.fog = new THREE.Fog(B.fog, biome === "moon" ? 200000 : 40000, biome === "moon" ? 900000 : 520000);
    hemi.color.set(B.hemi[0]); hemi.groundColor.set(B.hemi[1]); hemi.intensity = biome === "moon" ? 0.35 : 0.75; sun.color.set(B.sun); sun.intensity = biome === "moon" ? 2.2 : 1.9;
    stars.visible = earth.visible = biome === "moon"; sunBall.visible = biome !== "moon";
    hud.querySelectorAll("[data-b]").forEach((b) => b.classList.toggle("on", b.dataset.b === biome));
    reset();
  }

  /* ---------- state and controls ---------- */
  const st = { x: 0, z: 0, y: 0, vy: 0, h: 0, v: 0, roll: 0, pitch: 0, air: false, spin: 0, camYaw: 0, camDist: 1, t: 0 };
  function reset() { st.x = 0; st.z = 0; st.h = 0; st.v = 0; st.vy = 0; st.y = groundY(0, 0); st.air = false; camSnap = true; }
  const groundY = (x, z) => (kind === "water" ? 0 : H(x, z));
  const keys = new Set();
  const down = (e) => { if (e.target && e.target.tagName === "INPUT") return; if (e.code === "Escape") { exit(); return; } keys.add(e.code); if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault(); if (e.code === "KeyR") reset(); if (e.code === "KeyH" && snd) snd.horn(); if (e.code === "KeyM" && snd) sndBtn.click(); };
  const up = (e) => keys.delete(e.code);
  addEventListener("keydown", down); addEventListener("keyup", up);
  let drag = null; const cv = renderer.domElement;
  const pd = (e) => { drag = { x: e.clientX, yaw: st.camYaw }; }, pm = (e) => { if (drag) st.camYaw = drag.yaw - (e.clientX - drag.x) * 0.006; }, pu = () => (drag = null);
  const wh = (e) => { st.camDist = Math.min(3, Math.max(0.45, st.camDist * (e.deltaY > 0 ? 1.1 : 0.9))); e.preventDefault(); };
  cv.addEventListener("pointerdown", pd); addEventListener("pointermove", pm); addEventListener("pointerup", pu); cv.addEventListener("wheel", wh, { passive: false });

  /* ---------- HUD ---------- */
  const hud = document.createElement("div"); hud.className = "driveHud";
  hud.innerHTML = '<div class="dTop"><div class="dTitle"><small>' + driveVerb(kind) + '</small><b></b></div><div class="dBiomes">' +
    Object.entries(BIOMES).map(([k, b]) => '<button data-b="' + k + '">' + b.name + "</button>").join("") + '</div><button class="dExit">EXIT <small>ESC</small></button></div>' +
    '<div class="dRider">' + (riderSpec ? '<span>RIDER</span><button data-g="he">HE</button><button data-g="she">SHE</button><button data-look="skin">SKIN</button><button data-look="outfit">OUTFIT</button>' : "") + '<button class="dSnd">SOUND: ON</button><button class="dHorn">HORN (H)</button></div>' +
    '<div class="dHint">' + (HINTS[kind] || HINTS.hover) + " · <b>H</b> horn · <b>R</b> reset · drag to look around</div>" +
    '<div class="dGauge"><b class="dSpd">0</b><small>KM/H</small><span class="dAlt"></span></div>' +
    '<div class="dPad"><button data-k="ArrowLeft">&#9664;</button><div><button data-k="ArrowUp">&#9650;</button><button data-k="ArrowDown">&#9660;</button></div><button data-k="ArrowRight">&#9654;</button><button class="dJump" data-k="Space">' + (kind === "plane" || kind === "heli" ? "UP" : kind === "rocket" ? "THRUST" : "JUMP") + "</button></div>";
  hud.querySelector(".dTitle b").textContent = name || "Your build";
  document.body.appendChild(hud);
  hud.querySelectorAll("[data-b]").forEach((b) => (b.onclick = () => { biome = b.dataset.b; buildWorld(); blip(); }));
  hud.querySelector(".dExit").onclick = () => exit();
  hud.querySelectorAll("[data-k]").forEach((b) => { const k = b.dataset.k; b.onpointerdown = (e) => { e.preventDefault(); keys.add(k); b.setPointerCapture(e.pointerId); }; b.onpointerup = b.onpointercancel = () => keys.delete(k); });
  const spdEl = hud.querySelector(".dSpd"), altEl = hud.querySelector(".dAlt");
  const paintRiderBtns = () => hud.querySelectorAll("[data-g]").forEach((b) => b.classList.toggle("on", b.dataset.g === riderLook.g));
  hud.querySelectorAll("[data-g]").forEach((b) => (b.onclick = () => { riderLook.g = b.dataset.g; saveLook(riderLook); buildRider(); paintRiderBtns(); blip(); }));
  hud.querySelectorAll("[data-look]").forEach((b) => (b.onclick = () => { riderLook[b.dataset.look]++; saveLook(riderLook); buildRider(); blip(); }));
  paintRiderBtns();
  const sndBtn = hud.querySelector(".dSnd"); sndBtn.onclick = () => { if (snd) { snd.setMuted(!snd.muted); sndBtn.textContent = snd.muted ? "SOUND: OFF" : "SOUND: ON"; } };
  hud.querySelector(".dHorn").onclick = () => snd && snd.horn();

  /* ---------- sound ---------- */
  const snd = makeSound(kind, spec && spec.template);
  function blip() { if (snd) snd.whoosh(); }

  /* ---------- the update ---------- */
  let camSnap = true; const camPos = new THREE.Vector3(), look = new THREE.Vector3(), fwd = new THREE.Vector3();
  const air = kind === "plane" || kind === "heli" || kind === "rocket";
  function update(dt) {
    st.t += dt;
    const k = (c) => keys.has(c), thr = (k("KeyW") || k("ArrowUp") ? 1 : 0) - (k("KeyS") || k("ArrowDown") ? 1 : 0), steer = (k("KeyA") || k("ArrowLeft") ? 1 : 0) - (k("KeyD") || k("ArrowRight") ? 1 : 0);
    const boost = k("ShiftLeft") || k("ShiftRight") ? 1.7 : 1, upK = k("Space"), dnK = k("KeyC") || k("ControlLeft");
    const vmax = T.vmax * boost;
    // speed
    if (kind === "rocket") { st.v += (thr * T.acc - st.v * 0.8) * dt; }
    else { if (thr > 0) st.v += T.acc * boost * dt; else if (thr < 0) st.v -= (st.v > 0 ? T.acc * 2.2 : T.acc * 0.6) * dt; st.v -= st.v * (st.air && !air ? 0.05 : 0.35) * dt; }
    st.v = Math.max(-vmax * 0.35, Math.min(vmax, st.v));
    // steering (on the ground you need to be rolling to turn)
    const turnFactor = air || kind === "hover" || kind === "water" ? 1 : Math.max(-1, Math.min(1, st.v / (T.vmax * 0.25)));
    st.h += steer * T.turn * dt * (kind === "rocket" ? 1 : turnFactor);
    fwd.set(Math.cos(st.h), 0, -Math.sin(st.h));
    let nx = st.x + fwd.x * st.v * dt, nz = st.z + fwd.z * st.v * dt;
    // bumping into trees, rocks and the shoreline
    const rad = Math.min(len, wid) * 0.45;
    if (!air || st.y - groundY(nx, nz) < 4000) for (const o of obstacles) { const dx = nx - o.x, dz = nz - o.z, d = Math.hypot(dx, dz), m = o.r + rad; if (d < m) { nx = o.x + (dx / (d || 1)) * m; nz = o.z + (dz / (d || 1)) * m; if (Math.abs(st.v) > 3000 && snd && st.t - (st.lastBump || 0) > 0.4) { snd.bump(); st.lastBump = st.t; } st.v *= 0.5; } }
    if (kind === "water" && H(nx, nz) > -400) { nx = st.x; nz = st.z; st.v *= -0.3; }
    const lim = WS * 0.47; if (Math.abs(nx) > lim || Math.abs(nz) > lim) { nx = Math.max(-lim, Math.min(lim, nx)); nz = Math.max(-lim, Math.min(lim, nz)); st.v *= 0.5; }
    st.x = nx; st.z = nz;
    const gy = groundY(st.x, st.z);
    // vertical motion
    let targetPitch = 0, targetRoll = 0;
    if (kind === "plane") {
      const lift = Math.max(0, Math.min(1, (st.v - 20000) / 15000));
      const climb = (upK ? 1 : 0) - (dnK ? 1 : 0);
      st.vy += ((climb * 14000 * lift) - 9810 * (1 - lift) - st.vy * 1.5) * dt;
      st.y += st.vy * dt; if (st.y <= gy) { st.y = gy; st.vy = Math.max(0, st.vy); }
      st.air = st.y > gy + 50; targetPitch = Math.max(-0.4, Math.min(0.4, st.vy / 25000)); targetRoll = st.air ? -steer * 0.6 : 0;
    } else if (kind === "heli") {
      const climb = (upK ? 1 : 0) - (dnK ? 1 : 0); st.vy += (climb * 9000 - st.vy * 2.2) * dt; st.y += st.vy * dt; if (st.y < gy) { st.y = gy; st.vy = 0; }
      st.air = st.y > gy + 50; targetPitch = st.air ? -st.v / T.vmax * 0.28 : 0; targetRoll = st.air ? -steer * 0.3 : 0;
    } else if (kind === "rocket") {
      st.vy += ((upK ? 22000 : 0) - 9810) * dt; st.vy = Math.max(-40000, Math.min(45000, st.vy)); st.y += st.vy * dt; if (st.y < gy) { st.y = gy; st.vy = 0; }
      st.air = st.y > gy + 50; targetPitch = -thr * 0.15; targetRoll = -steer * 0.15;
    } else if (kind === "water") {
      st.y = Math.sin(st.t * 1.6) * 60 + Math.min(300, Math.abs(st.v) / T.vmax * 300); targetPitch = Math.abs(st.v) / T.vmax * 0.12 + Math.sin(st.t * 1.3) * 0.02; targetRoll = -steer * Math.abs(st.v) / T.vmax * 0.2 + Math.sin(st.t * 1.1) * 0.02;
    } else {
      const hoverH = kind === "hover" ? 700 + Math.sin(st.t * 2.2) * 120 : 0;
      if (upK && !st.air) { st.vy = kind === "roll" ? 5200 : 4200; st.air = true; if (snd) snd.whoosh(); }
      if (st.air) { st.vy -= 9810 * dt; st.y += st.vy * dt; if (st.y <= gy + hoverH) { if (snd) snd.thud(Math.min(1, -st.vy / 6000)); st.y = gy + hoverH; st.air = false; st.vy = 0; } }
      else st.y += (gy + hoverH - st.y) * Math.min(1, dt * 12);
      // follow the slope of the ground
      const fx = fwd.x * len * 0.45, fz = fwd.z * len * 0.45, rx = -fwd.z * wid * 0.45, rz = fwd.x * wid * 0.45;
      if (!st.air && kind !== "hover") { targetPitch = Math.atan2(H(st.x + fx, st.z + fz) - H(st.x - fx, st.z - fz), len * 0.9); targetRoll = -Math.atan2(H(st.x + rx, st.z + rz) - H(st.x - rx, st.z - rz), wid * 0.9); }
      if (kind === "bike") targetRoll += -steer * Math.min(1, Math.abs(st.v) / (T.vmax * 0.4)) * 0.45;
      if (kind === "hover") { targetRoll = -steer * 0.18; targetPitch = -thr * 0.06; }
    }
    st.pitch += (targetPitch - st.pitch) * Math.min(1, dt * 6); st.roll += (targetRoll - st.roll) * Math.min(1, dt * 5);
    veh.position.set(st.x, st.y, st.z); veh.rotation.set(0, st.h, 0); tilt.rotation.set(st.roll, 0, st.pitch, "YZX");
    if (kind === "roll") roller.rotation.z -= st.v / Math.max(100, sz.y / 2) * dt;
    if (pad) pad.userData.glow.material.opacity = 0.4 + Math.sin(st.t * 8) * 0.15 + Math.abs(st.v) / T.vmax * 0.3;
    for (const s of spinners) { if (s.kind === "wheel") s.o.rotateY(-s.sign * st.v / s.r * dt); else s.o.rotateY(dt * (kind === "plane" ? 8 + Math.abs(st.v) / 2000 : kind === "heli" ? (st.air || upK ? 26 : 10) : 6)); }
    // chase camera
    const dist = Math.max(4200, size * 2.1) * st.camDist, ht = Math.max(1300, size * 0.55) * st.camDist;
    const ca = st.h + st.camYaw; camPos.set(st.x - Math.cos(ca) * dist, st.y + ht + sz.y * 0.5, st.z + Math.sin(ca) * dist);
    const gcam = H(camPos.x, camPos.z) + 600; if (camPos.y < gcam) camPos.y = gcam;
    look.set(st.x + fwd.x * size * 0.4, st.y + sz.y * 0.55, st.z + fwd.z * size * 0.4);
    if (camSnap) { camera.position.copy(camPos); camSnap = false; } else camera.position.lerp(camPos, 1 - Math.exp(-dt * 4));
    camera.lookAt(look);
    sun.position.set(st.x + 40000, st.y + 70000, st.z + 25000); sun.target.position.set(st.x, st.y, st.z); sun.target.updateMatrixWorld();
    sunBall.position.set(st.x + 400000, st.y + 700000, st.z + 250000); stars.position.set(st.x, 0, st.z);
    if (water) water.position.set(st.x - (st.x % 1000), 0, st.z - (st.z % 1000));
    spdEl.textContent = Math.round(Math.abs(st.v) * 0.0036);
    altEl.textContent = air ? "ALT " + Math.max(0, Math.round((st.y - gy) / 1000)) + " m" : "";
    st.crank = (st.crank || 0) - st.v / Math.max(300, riderSpec && riderSpec.crank ? riderSpec.crank * 3.2 : 600) * dt; riderPose(st.t, st.crank, steer);
    if (snd) snd.update(Math.abs(st.v) / T.vmax, thr, upK, st.air, !st.air, dt, st.v, T.vmax);
  }
  function resize() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
  let gone = false;
  function exit() {
    if (gone) return; gone = true;
    removeEventListener("keydown", down); removeEventListener("keyup", up); cv.removeEventListener("pointerdown", pd); removeEventListener("pointermove", pm); removeEventListener("pointerup", pu); cv.removeEventListener("wheel", wh);
    hud.remove(); if (snd) snd.close(); if (rider) rider.g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    scene.traverse((o) => { if (o === body || body.getObjectById(o.id)) return; if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); });
    onExit && onExit();
  }
  buildWorld();
  return { scene, camera, update, resize, exit };
}
