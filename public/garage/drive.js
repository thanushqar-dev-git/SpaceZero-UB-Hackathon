// TEST DRIVE: take whatever you built in the Garage out into the open.
// Cars, trucks, tanks and rovers drive; motorcycles and bicycles lean into turns; planes, helicopters, drones and
// rockets fly; boats sail on a lake; anything else rides a hover pad. Worlds: desert, forest, plains and the Moon.
// Everything is in millimetres, like the Garage itself.
import * as THREE from "three";

const WS = 1600000; // the world is 1.6 km across
const BIOMES = {
  desert: { g: 1, mu: 0.78, name: "DESERT", sky: "#e9b46e", fog: "#e8c28a", ground: ["#a8703c", "#c48d52", "#d9a466"], hemi: ["#fff2d6", "#a0703a"], sun: "#fff1d0", amp: 7000 },
  forest: { g: 1, mu: 0.86, name: "FOREST", sky: "#9cc7e8", fog: "#a9c9b0", ground: ["#2f4f24", "#3f6b30", "#5a8a3c"], hemi: ["#dff0ff", "#2b3a1e"], sun: "#fff7e6", amp: 26000 },
  plains: { g: 1, mu: 0.95, name: "PLAINS", sky: "#7fb8ea", fog: "#a9cbe6", ground: ["#3f6f25", "#5a8c34", "#7aa548"], hemi: ["#e6f4ff", "#4a5d2a"], sun: "#fffaf0", amp: 9000 },
  moon: { g: 0.165, mu: 0.7, name: "MOON", sky: "#03030a", fog: "#03030a", ground: ["#3e3e44", "#56565d", "#6e6e76"], hemi: ["#9aa0b8", "#222228"], sun: "#ffffff", amp: 9000, space: true },
  mars: { g: 0.38, mu: 0.75, name: "MARS", sky: "#c98458", fog: "#b8724c", ground: ["#6e3018", "#94452a", "#b9603a"], hemi: ["#ffd2b0", "#4a2010"], sun: "#ffe6cc", amp: 11000, space: true },
  europa: { g: 0.134, mu: 0.45, name: "EUROPA", sky: "#04050c", fog: "#04050c", ground: ["#7f9aae", "#adc6d6", "#dcebf4"], hemi: ["#cfe4ff", "#2a3a4a"], sun: "#ffffff", amp: 4500, space: true },
  neon: { g: 0.6, mu: 1.1, name: "NEON ORBIT", sky: "#07031a", fog: "#1a0b36", ground: ["#0a0720", "#110b2c", "#191138"], hemi: ["#b48cff", "#0b0820"], sun: "#ff7ad9", amp: 3000, space: true },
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

/* ---------- sounds: real-ish engines made from firing pulses (no audio files) ----------
   Each engine is a looped buffer of combustion "pops" (4 per turn for a V8, 2 uneven ones for a twin, 1 for a kart),
   played faster as the revs rise and run through gears. Electric things whine, helicopters thump, hover rides hum. */
const ENGINES = {
  car: { pulses: 4, idle: 850, red: 6600, cut: [420, 2600], rough: 0.22, tone: 2.2, vol: 0.3, gears: 5 },
  f1: { pulses: 5, idle: 4200, red: 15000, cut: [1400, 6000], rough: 0.08, tone: 1.6, vol: 0.22, gears: 7 },
  kart: { pulses: 1, idle: 1900, red: 9500, cut: [900, 3600], rough: 0.32, tone: 2.6, vol: 0.24, gears: 1 },
  truck: { pulses: 3, idle: 650, red: 2300, cut: [260, 1100], rough: 0.5, tone: 2.8, vol: 0.34, gears: 8 },
  tank: { pulses: 6, idle: 620, red: 2500, cut: [220, 800], rough: 0.55, tone: 3, vol: 0.36, gears: 4 },
  motorcycle: { pulses: 2, uneven: true, idle: 1100, red: 10500, cut: [700, 4200], rough: 0.28, tone: 2, vol: 0.26, gears: 6 },
  cruiser: { pulses: 2, uneven: true, idle: 800, red: 5200, cut: [380, 1700], rough: 0.35, tone: 2.6, vol: 0.32, gears: 5 },
  plane: { pulses: 2, idle: 950, red: 2700, cut: [380, 1500], rough: 0.3, tone: 2.4, vol: 0.28, gears: 1, prop: true },
  boat: { pulses: 4, idle: 750, red: 5600, cut: [360, 1800], rough: 0.35, tone: 2.4, vol: 0.28, gears: 3 },
};
function makeSound(kind, tid, style) {
  let ac; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
  const sr = ac.sampleRate, master = ac.createGain(), comp = ac.createDynamicsCompressor();
  master.gain.value = 0.62; comp.threshold.value = -20; comp.ratio.value = 4; comp.attack.value = 0.005; master.connect(comp); comp.connect(ac.destination);
  const out = master;
  const nb = ac.createBuffer(1, sr * 2, sr), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const loopNoise = (type, f, q) => { const n = ac.createBufferSource(); n.buffer = nb; n.loop = true; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q || 0.7; const gn = ac.createGain(); gn.gain.value = 0; n.connect(fl); fl.connect(gn); gn.connect(out); n.start(); return { f: fl, g: gn }; };
  const sine = (f, type) => { const o = ac.createOscillator(); o.type = type || "sine"; o.frequency.value = f; const g = ac.createGain(); g.gain.value = 0; o.connect(g); g.connect(out); o.start(); return { o, g }; };
  function pulseBuffer(E) { // one crank turn of combustion pops
    const len = Math.round(sr / 30), b = ac.createBuffer(1, len, sr), d = b.getChannelData(0), per = len / E.pulses;
    for (let k = 0; k < E.pulses; k++) { const st0 = Math.floor((k + (E.uneven && k % 2 ? 0.3 : 0)) * per) % len;
      for (let j = 0; j < per * 0.96; j++) { const env = Math.exp(-j / (per * 0.2)), ph = j / per; d[(st0 + j) % len] += env * (Math.sin(2 * Math.PI * ph * E.tone) * 0.8 + (Math.random() * 2 - 1) * E.rough); } }
    let y = 0, mx = 0; for (let pass = 0; pass < 3; pass++) for (let i = 0; i < len; i++) { y += 0.3 * (d[i] - y); d[i] = y; }
    for (let i = 0; i < len; i++) mx = Math.max(mx, Math.abs(d[i])); for (let i = 0; i < len; i++) d[i] /= mx || 1; return b;
  }
  const S = { ac, out, muted: false, rpm: 0 };
  const wind = loopNoise("lowpass", 400, 0.5);
  const ev = tid === "rover" || tid === "drone";
  let E = null;
  if (!ev) E = tid === "f1" ? ENGINES.f1 : tid === "kart" ? ENGINES.kart : tid === "truck" ? ENGINES.truck : tid === "tank" ? ENGINES.tank : tid === "motorcycle" ? (style === "cruiser" ? ENGINES.cruiser : ENGINES.motorcycle) : kind === "plane" ? ENGINES.plane : kind === "water" ? ENGINES.boat : kind === "ground" ? ENGINES.car : null;
  if (E) {
    const buf = pulseBuffer(E), fl = ac.createBiquadFilter(), g = ac.createGain(), g2 = ac.createGain();
    fl.type = "lowpass"; fl.frequency.value = E.cut[0]; fl.Q.value = 0.9; g.gain.value = 0; g2.gain.value = 0.45;
    const s1 = ac.createBufferSource(), s2 = ac.createBufferSource(); s1.buffer = s2.buffer = buf; s1.loop = s2.loop = true;
    s1.connect(fl); s2.connect(g2); g2.connect(fl); fl.connect(g); g.connect(out); s1.start(); s2.start();
    let prop = null; if (E.prop) { prop = ac.createGain(); prop.gain.value = 1; const lfo = ac.createOscillator(), d2 = ac.createGain(); lfo.frequency.value = 20; d2.gain.value = 0.35; lfo.connect(d2); d2.connect(prop.gain); lfo.start(); g.disconnect(); g.connect(prop); prop.connect(out); S.propLfo = lfo; }
    S.eng = { s1, s2, fl, g }; S.rpm = E.idle;
  }
  if (ev) { S.whine = sine(300); S.tires = loopNoise("bandpass", 900, 0.6); }
  if (kind === "water") S.splash = loopNoise("bandpass", 1100, 0.5);
  if (kind === "heli") {
    const len = Math.round(sr / 20), b = ac.createBuffer(1, len, sr), d = b.getChannelData(0); let y = 0, mx = 0;
    for (let j = 0; j < len; j++) { const env = Math.exp(-j / (len * 0.14)); d[j] = env * (Math.sin(2 * Math.PI * j * 55 / sr) * 0.9 + (Math.random() * 2 - 1) * 0.6); }
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i < len; i++) { y += 0.18 * (d[i] - y); d[i] = y; } for (let i = 0; i < len; i++) mx = Math.max(mx, Math.abs(d[i])); for (let i = 0; i < len; i++) d[i] /= mx;
    const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = b; src.loop = true; g.gain.value = 0; src.connect(g); g.connect(out); src.start(); S.rotor = { src, g }; S.turbine = sine(1650);
  }
  if (kind === "rocket") { S.roar = loopNoise("lowpass", 300, 0.4); S.rumble = sine(42, "triangle"); }
  if (kind === "hover") { S.pad = [sine(110), sine(164.8), sine(220, "triangle")]; S.air = loopNoise("lowpass", 500, 0.5); }
  if (kind === "roll") S.rollN = loopNoise("lowpass", 160, 0.6);
  if (tid === "bicycle") { S.hiss = loopNoise("highpass", 3200, 0.5); S.tick = 0; }
  if (tid === "tank") S.tick = 0;
  if (kind === "ground" || kind === "bike") S.screech = loopNoise("bandpass", 2300, 3);
  const env = (node, v, t, at) => { const t0 = ac.currentTime; node.gain.cancelScheduledValues(t0); node.gain.setValueAtTime(0.0001, t0); node.gain.exponentialRampToValueAtTime(v, t0 + (at || 0.008)); node.gain.exponentialRampToValueAtTime(0.0001, t0 + t); };
  const blipN = (type, f, v, t, q) => { const n = ac.createBufferSource(); n.buffer = nb; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q || 1; const g = ac.createGain(); n.connect(fl); fl.connect(g); g.connect(out); env(g, v, t); n.start(); n.stop(ac.currentTime + t + 0.05); };
  const tone = (type, f, v, t, f2, at) => { const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2400; o.type = type; o.frequency.setValueAtTime(f, ac.currentTime); if (f2) o.frequency.exponentialRampToValueAtTime(f2, ac.currentTime + t); o.connect(lp); lp.connect(g); g.connect(out); env(g, v, t, at); o.start(); o.stop(ac.currentTime + t + 0.05); };
  S.thud = (v) => { tone("sine", 110, 0.3 * v + 0.05, 0.4, 38); blipN("lowpass", 250, 0.22 * v + 0.04, 0.25); };
  S.bump = () => { tone("sine", 85, 0.28, 0.3, 40); blipN("lowpass", 420, 0.2, 0.18); };
  S.whoosh = () => blipN("bandpass", 700, 0.12, 0.45, 0.6);
  S.beep = (go) => tone("triangle", go ? 880 : 440, 0.16, go ? 0.6 : 0.25);
  S.ding = () => { tone("sine", 1318, 0.12, 0.35); setTimeout(() => tone("sine", 1760, 0.1, 0.4), 70); };
  S.fanfare = (win) => { const n = win ? [523, 659, 784, 1046] : [392, 349, 330]; n.forEach((f, i) => setTimeout(() => tone("triangle", f, 0.15, i === n.length - 1 ? 0.9 : 0.22), i * 150)); };
  S.horn = () => {
    if (tid === "bicycle") { tone("sine", 2640, 0.12, 0.7, 0, 0.002); tone("sine", 3960, 0.05, 0.5, 0, 0.002); }
    else if (kind === "water") { tone("sawtooth", 98, 0.2, 1.3, 0, 0.08); tone("sawtooth", 147, 0.12, 1.3, 0, 0.08); }
    else if (tid === "truck" || tid === "tank") { tone("sawtooth", 233, 0.16, 1, 0, 0.03); tone("sawtooth", 294, 0.12, 1, 0, 0.03); }
    else if (kind === "hover" || kind === "rocket" || ev) tone("triangle", 1500, 0.12, 0.4, 380);
    else if (kind === "bike") tone("square", 480, 0.1, 0.4, 0, 0.01);
    else { tone("square", 415, 0.1, 0.5, 0, 0.01); tone("square", 523, 0.08, 0.5, 0, 0.01); }
  };
  S.update = (sp, thr, upK, air, onGround, dt, v, steer) => {
    const t = ac.currentTime, set = (p, x, k) => p.setTargetAtTime(x, t, k || 0.06);
    set(wind.g.gain, Math.min(0.22, sp * sp * 0.16 + (air ? 0.04 : 0))); set(wind.f.frequency, 300 + sp * 1500);
    if (S.eng) {
      let target;
      if (E.gears <= 1 && !E.prop) target = E.idle + (E.red - E.idle) * Math.min(1, sp * 1.05);
      else if (E.prop) target = E.idle + (E.red - E.idle) * (thr > 0 ? 0.92 : 0.35 + sp * 0.45);
      else { const g = Math.min(E.gears - 1, Math.floor(sp * E.gears)), frac = sp * E.gears - g; target = sp < 0.02 ? E.idle : E.idle + (E.red - E.idle) * (0.3 + 0.7 * frac); }
      if (thr > 0 && sp < 0.05) target = E.idle * 1.6; // revving at a standstill
      S.rpm += (target - S.rpm) * Math.min(1, dt * (target > S.rpm ? 6 : 9));
      const rate = S.rpm / 1800, load = thr > 0 ? 1 : thr < 0 ? 0.4 : 0.25;
      set(S.eng.s1.playbackRate, rate, 0.03); set(S.eng.s2.playbackRate, rate * 0.5, 0.03);
      set(S.eng.fl.frequency, E.cut[0] + (E.cut[1] - E.cut[0]) * (0.35 * load + 0.65 * (S.rpm - E.idle) / (E.red - E.idle)));
      set(S.eng.g.gain, E.vol * (0.5 + 0.5 * load));
      if (S.propLfo) set(S.propLfo.frequency, 8 + (S.rpm / E.red) * 28);
    }
    if (S.whine) { set(S.whine.g.gain, 0.012 + sp * 0.03); set(S.whine.o.frequency, 220 + sp * 1300); set(S.tires.g.gain, onGround ? sp * 0.08 : 0); }
    if (S.splash) set(S.splash.g.gain, Math.min(0.22, sp * 0.28));
    if (S.rotor) { const bp = air || upK ? 21 : 15; set(S.rotor.src.playbackRate, bp / 20, 0.3); set(S.rotor.g.gain, 0.32); set(S.turbine.g.gain, 0.008); }
    if (S.roar) { set(S.roar.g.gain, upK ? 0.5 : 0.02, 0.05); set(S.roar.f.frequency, upK ? 900 : 200); set(S.rumble.g.gain, upK ? 0.18 : 0); if (upK && Math.random() < dt * 25) blipN("highpass", 2500, 0.05, 0.03); }
    if (S.pad) { const m = 1 + sp * 0.3; S.pad.forEach((x, i) => { set(x.g.gain, 0.022 + sp * 0.012); set(x.o.frequency, [110, 164.8, 220][i] * m, 0.2); }); set(S.air.g.gain, 0.03 + sp * 0.06); set(S.air.f.frequency, 400 + sp * 900); }
    if (S.rollN) set(S.rollN.g.gain, onGround ? Math.min(0.25, sp * 0.3) : 0);
    if (S.hiss) set(S.hiss.g.gain, onGround ? sp * 0.025 : 0);
    if (S.screech) set(S.screech.g.gain, onGround ? Math.min(0.06, Math.max(0, Math.abs(steer) * sp - 0.45) * 0.25) : 0, 0.04);
    if (S.tick !== undefined && onGround && Math.abs(v) > 300) { S.tick += Math.abs(v) * dt / (tid === "tank" ? 650 : 1100); if (S.tick > 1) { S.tick = 0; if (tid === "tank") blipN("bandpass", 380, 0.05, 0.05, 3); else blipN("highpass", 4500, 0.035, 0.02); } }
  };
  S.setMuted = (m) => { S.muted = m; master.gain.setTargetAtTime(m ? 0 : 0.62, ac.currentTime, 0.05); };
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
  body.traverse((o) => { if (o.userData && o.userData.spinSelf) spinners.push({ o, kind: o.userData.spinSelf, self: true, rate: o.userData.spinRate || 1, sign: 1, r: 300 });
    if (o.userData && o.userData.spin) { const q = o.getWorldQuaternion(new THREE.Quaternion()), ax = new THREE.Vector3(0, 1, 0).applyQuaternion(q); const r = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).y / 2 || 300; spinners.push({ o, kind: o.userData.spin, sign: Math.sign(ax.z) || 1, r }); } });
  const wheeled = kind === "ground" || kind === "bike" || kind === "roll";
  { const wp = new THREE.Vector3(), groups = new Map();
    for (const s of spinners) { if (s.kind !== "wheel") continue; s.o.getWorldPosition(wp); s.wx = wp.x; s.wz = wp.z; s.wy = wp.y;
      const qp = s.o.parent.getWorldQuaternion(new THREE.Quaternion()); s.qw0 = s.o.getWorldQuaternion(new THREE.Quaternion()); s.qpInv = qp.clone().invert(); s.p0 = s.o.position.clone();
      s.up = new THREE.Vector3(0, 1, 0).applyQuaternion(s.qpInv).divideScalar(scale || 1); s.ang = 0;
      const key = Math.round(wp.x / 40) + "," + Math.round(wp.z / 40); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(s); }
    const xs = [...groups.values()].map((g) => g[0].wx), xMid = xs.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : 0, spread = xs.length ? Math.max(...xs) - Math.min(...xs) : 0;
    for (const g of groups.values()) { const r = Math.max(...g.map((s) => s.r)); for (const s of g) { s.r = r; s.front = spread > 200 && s.wx > xMid + spread * 0.15; } } }
  const qSteer = new THREE.Quaternion(), qSpin = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  /* ---------- crashes and damage ----------
     A hard hit knocks real pieces of the build off (they fly, tumble and bounce), bends what is left, costs power and grip,
     and enough damage wrecks it. R (or a few seconds) puts it back together. */
  const WRECK_SPEED = 22200; // mm/s = 80 km/h
  // legs that swing from the hip as a creature walks
  const swingers = body.children.filter((c) => c.userData && c.userData.swing).map((c) => ({ o: c, base: c.position.clone(), hip: new THREE.Vector3(c.userData.swing.hip[0], c.userData.swing.hip[1], 0), ph: c.userData.swing.phase || 0, par: c.parent })), SWZ = new THREE.Vector3(0, 0, 1), swTmp = new THREE.Vector3(); let walkPh = 0;
  const DMG = { hp: 100, wrecked: 0, lostWheels: 0, shake: 0, units: [], debris: [], puffs: [], smokeT: 0 };
  { const byWheel = new Map();
    for (const pc of body.children) { let key = null; pc.traverse((o) => { if (!key && o.userData && o.userData.spin === "wheel") { const wp = o.getWorldPosition(new THREE.Vector3()); key = Math.round(wp.x / 40) + "," + Math.round(wp.z / 40); } });
      const home = { p: pc, pos: pc.position.clone(), quat: pc.quaternion.clone(), parent: pc.parent };
      if (key) { if (!byWheel.has(key)) { const u = { wheel: true, homes: [], off: false }; byWheel.set(key, u); DMG.units.push(u); } byWheel.get(key).homes.push(home); } else DMG.units.push({ wheel: false, homes: [home], off: false }); } }
  const puffGeo = new THREE.SphereGeometry(1, 8, 6), sparkGeo = new THREE.BoxGeometry(1, 1, 1);
  function fling(o, vx, vy, vz, life, own) { DMG.debris.push({ o, v: new THREE.Vector3(vx, vy, vz), w: new THREE.Vector3((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9), life, own }); }
  function sparks(n, power) { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: Math.random() < 0.5 ? "#ffd43b" : "#ff7a2a" })); const k = 40 + Math.random() * 70; m.scale.set(k, k, k); m.position.set(st.x + (Math.random() - 0.5) * len * 0.6, st.y + sz.y * (0.2 + Math.random() * 0.6), st.z + (Math.random() - 0.5) * wid); scene.add(m);
      fling(m, (Math.random() - 0.5) * power, 2500 + Math.random() * power * 0.6, (Math.random() - 0.5) * power, 0.7 + Math.random() * 0.6, true); } }
  function knockOff(u, power) { if (u.off) return; u.off = true; if (u.wheel) DMG.lostWheels++; const a = Math.random() * 6.28, sp = power * (0.25 + Math.random() * 0.35), vx = fwd.x * st.v * 0.5 + Math.cos(a) * sp, vz = fwd.z * st.v * 0.5 + Math.sin(a) * sp, vy = 2500 + Math.random() * power * 0.35;
    for (const h of u.homes) { scene.attach(h.p); fling(h.p, vx, vy, vz, 9, false); } }
  function crash(impact) { // impact speed in mm/s
    if (impact < 2600 || DMG.wrecked) return; if (impact >= WRECK_SPEED) { sparks(26, impact * 0.5); DMG.shake = 1; return wreck(impact); } // hit anything at 80 km/h or more and the build is destroyed outright
    const dmg = (impact - 2000) / 250; DMG.hp -= dmg; DMG.shake = Math.min(1, impact / 14000);
    if (snd) { snd.bump(); if (impact > 7000) snd.thud(Math.min(1, impact / 16000)); } sparks(Math.min(26, 6 + Math.round(dmg / 3)), impact * 0.5);
    const on = DMG.units.filter((u) => !u.off), want = Math.min(Math.floor(dmg / 11), Math.max(0, on.length - Math.ceil(DMG.units.length * 0.3)));
    for (let i = 0; i < want; i++) { const live = DMG.units.filter((u) => !u.off); knockOff(live[Math.floor(Math.random() * live.length)], impact); }
    const bend = Math.min(0.12, dmg / 400); for (const u of DMG.units) if (!u.off) for (const h of u.homes) { h.p.position.x += (Math.random() - 0.5) * bend * 500; h.p.position.y += (Math.random() - 0.5) * bend * 260; h.p.position.z += (Math.random() - 0.5) * bend * 500; h.p.rotation.x += (Math.random() - 0.5) * bend; h.p.rotation.z += (Math.random() - 0.5) * bend; } // crumple
    if (DMG.hp <= 0) wreck(impact); paintDmg(); }
  function wreck(impact) { DMG.hp = 0; DMG.wrecked = st.t || 0.01; const live = DMG.units.filter((u) => !u.off), keep = Math.ceil(DMG.units.length * 0.25); live.sort(() => Math.random() - 0.5).slice(keep).forEach((u) => knockOff(u, Math.max(9000, impact)));
    sparks(40, 14000); for (let i = 0; i < 14; i++) puff(true); st.v *= 0.2; st.vl *= 0.2; if (snd) snd.thud(1); try { flash("WRECKED"); } catch (e) {} try { window.SSZ_MEM && SSZ_MEM.log("garage", "crash", { name }, "wrecked the " + name + " in a crash"); } catch (e) {} }
  function repair() { for (const u of DMG.units) { u.off = false; for (const h of u.homes) { h.parent.add(h.p); h.p.position.copy(h.pos); h.p.quaternion.copy(h.quat); h.p.visible = true; } }
    for (const d of DMG.debris) if (d.own) { scene.remove(d.o); d.o.material.dispose(); } DMG.debris.length = 0; DMG.hp = 100; DMG.wrecked = 0; DMG.lostWheels = 0; paintDmg(); }
  function puff(fire) { const m = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: fire ? "#ff7a2a" : "#3a3a40", transparent: true, opacity: 0.7, depthWrite: false })); const k = sz.y * (0.18 + Math.random() * 0.2); m.scale.set(k, k, k);
    m.position.set(st.x + fwd.x * len * 0.3 + (Math.random() - 0.5) * 400, st.y + sz.y * 0.7, st.z + fwd.z * len * 0.3 + (Math.random() - 0.5) * 400); scene.add(m); DMG.puffs.push({ m, life: 1.6, k }); }
  function damageUpdate(dt, gReal) {
    for (let i = DMG.debris.length - 1; i >= 0; i--) { const d = DMG.debris[i], o = d.o; d.v.y -= gReal * dt; o.position.addScaledVector(d.v, dt); o.rotation.x += d.w.x * dt; o.rotation.y += d.w.y * dt; o.rotation.z += d.w.z * dt;
      const gy = groundY(o.position.x, o.position.z) + (d.own ? 30 : 150); if (o.position.y < gy) { o.position.y = gy; if (d.v.y < -900) { d.v.y *= -0.35; d.v.x *= 0.7; d.v.z *= 0.7; d.w.multiplyScalar(0.6); } else { d.v.set(d.v.x * (1 - 4 * dt), 0, d.v.z * (1 - 4 * dt)); d.w.multiplyScalar(1 - 5 * dt); } }
      d.life -= dt; if (d.life <= 0) { if (d.own) { scene.remove(o); o.material.dispose(); } else o.visible = false; DMG.debris.splice(i, 1); } }
    if (DMG.hp < 50) { DMG.smokeT -= dt; if (DMG.smokeT <= 0) { DMG.smokeT = DMG.hp < 20 ? 0.07 : 0.2; puff(DMG.hp < 20 && Math.random() < 0.5); } }
    for (let i = DMG.puffs.length - 1; i >= 0; i--) { const p = DMG.puffs[i]; p.life -= dt; p.m.position.y += 1400 * dt; const s2 = p.k * (1 + (1.6 - p.life) * 1.3); p.m.scale.set(s2, s2, s2); p.m.material.opacity = Math.max(0, p.life / 1.6) * 0.65; if (p.life <= 0) { scene.remove(p.m); p.m.material.dispose(); DMG.puffs.splice(i, 1); } }
    DMG.shake *= Math.max(0, 1 - 5 * dt); if (DMG.wrecked && st.t - DMG.wrecked > 4) { repair(); try { flash("REPAIRED"); } catch (e) {} } }
  let dmgEl = null; function paintDmg() { if (!dmgEl) return; dmgEl.style.width = Math.max(0, DMG.hp) + "%"; dmgEl.style.background = DMG.hp > 60 ? "#63e08b" : DMG.hp > 30 ? "#ffd43b" : "#ff4f5e"; }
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
  const jupiter = (() => { const c = document.createElement("canvas"); c.width = 16; c.height = 128; const x = c.getContext("2d"); const bands = ["#d9b38c", "#b8875c", "#efd9bc", "#a86b45", "#e6c8a0", "#c48f63", "#f1e0c8", "#9c5f3c"]; for (let i = 0; i < 128; i += 8) { x.fillStyle = bands[(i / 8) % bands.length]; x.fillRect(0, i, 16, 8); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.SphereGeometry(220000, 48, 32), new THREE.MeshStandardMaterial({ map: tx, roughness: 1, emissive: "#3a2410", emissiveIntensity: 0.5, fog: false })); m.rotation.z = 0.2; m.position.set(-450000, 380000, -900000); scene.add(m); return m; })();
  const phobos = new THREE.Mesh(new THREE.DodecahedronGeometry(9000, 1), new THREE.MeshStandardMaterial({ color: "#8a7a6a", roughness: 1, flatShading: true, fog: false })); phobos.position.set(300000, 260000, -600000); scene.add(phobos);

  /* ---------- terrain ---------- */
  let terrain = null, water = null, scenery = [], obstacles = [];
  // the road corridor: a lookup grid (built by buildCorridor) of how strongly the ground is pulled to the road level (w) and that level (t)
  let COR = null, corT = 0;
  function rawH(x, z) {
    const s = 1 / 180000; let h;
    if (biome === "desert") h = (Math.sin(x / 26000 + Math.sin(z / 61000) * 2.2) * 0.5 + 0.5) * B.amp * 0.8 + fbm(x * s, z * s, 3) * B.amp * 0.9;
    else if (biome === "moon" || biome === "mars") h = biome === "mars" ? (Math.sin(x / 34000 + Math.sin(z / 70000) * 2) * 0.5 + 0.5) * B.amp * 0.35 + fbm(x * s, z * s, 13) * B.amp : fbm(x * s, z * s, 9) * B.amp;
    else if (biome === "europa") h = fbm(x * s, z * s, 17) * B.amp + (1 - Math.abs(fbm(x * s * 3, z * s * 3, 19, 3) * 2 - 1)) * B.amp * 0.7;
    else if (biome === "neon") h = Math.sin(x / 70000) * Math.cos(z / 90000) * B.amp + fbm(x * s, z * s, 23, 2) * B.amp * 0.5;
    else h = fbm(x * s, z * s, biome === "forest" ? 5 : 7) * B.amp + fbm(x * s * 6, z * s * 6, 11, 2) * B.amp * 0.08;
    for (const c of craters) { const d = Math.hypot(x - c.x, z - c.z); if (d < c.r * 1.35) h += d < c.r ? -c.d * (1 - (d / c.r) ** 2) : c.d * 0.35 * (1 - Math.abs(d - c.r * 1.15) / (c.r * 0.2)); }
    return h;
  }
  function baseH(x, z) {
    let h = rawH(x, z);
    const d0 = Math.hypot(x, z); h -= (1 - Math.min(1, d0 / 28000)) * (h - H0) * 0.85; // a fairly flat start area
    if (lakeOn) { const t = Math.min(1, d0 / 420000); h = h * t * t - 9000 * (1 - t * t) + (t > 0.98 ? 4000 : 0); }
    return h;
  }
  // corridor weight at a point (1 on the road and its verges, fading to 0 on natural ground); also leaves the road level in corT
  function corW(x, z) {
    const c = COR; if (!c) return 0;
    const gx = (x - c.x0) / c.g, gz = (z - c.z0) / c.g; if (!(gx >= 0 && gz >= 0 && gx < c.nx - 1 && gz < c.nz - 1)) return 0;
    const i = gx | 0, j = gz | 0, k = j * c.nx + i, k2 = k + c.nx, W = c.w, w00 = W[k], w10 = W[k + 1], w01 = W[k2], w11 = W[k2 + 1]; if (w00 + w10 + w01 + w11 === 0) return 0;
    const fx = gx - i, fz = gz - j, T2 = c.t; corT = (T2[k] * (1 - fx) + T2[k + 1] * fx) * (1 - fz) + (T2[k2] * (1 - fx) + T2[k2 + 1] * fx) * fz;
    return (w00 * (1 - fx) + w10 * fx) * (1 - fz) + (w01 * (1 - fx) + w11 * fx) * fz;
  }
  // the ground height everything uses: natural terrain, flattened to the road level inside the corridor
  function H(x, z) { const w = corW(x, z); if (w > 0.99999) return corT; const h = baseH(x, z); return w > 0 ? h + (corT - h) * w : h; }
  let H0 = 0;
  function buildWorld() {
    B = BIOMES[biome];
    for (const o of [terrain, water, ...scenery]) if (o) { scene.remove(o); o.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); }); }
    scenery = []; obstacles = [];
    const R = rng(biome.length * 977 + 7);
    craters = biome === "moon" || biome === "mars" ? Array.from({ length: biome === "moon" ? 70 : 30 }, () => ({ x: (R() - 0.5) * WS, z: (R() - 0.5) * WS, r: (biome === "moon" ? 8000 : 20000) + R() * 60000, d: 2500 + R() * 9000 })).filter((c) => Math.hypot(c.x, c.z) > c.r * 1.5 + 20000) : [];
    H0 = rawH(0, 0); COR = null;
    buildTrack();
    const N = 240, geo = new THREE.PlaneGeometry(WS, WS, N, N); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c0 = new THREE.Color(B.ground[0]), c1 = new THREE.Color(B.ground[1]), c2 = new THREE.Color(B.ground[2]), tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), h = H(x, z); pos.setY(i, h - COR_SINK * corW(x, z));
      const n = fbm(x / 40000, z / 40000, 21, 2), hh = (h + B.amp * 0.2) / (B.amp * 1.4);
      tmp.copy(c0).lerp(c1, Math.min(1, Math.max(0, hh + (n - 0.5) * 0.6))).lerp(c2, Math.max(0, (n - 0.62) * 2));
      if (lakeOn && h < 600) tmp.set(B === BIOMES.moon ? "#9a9aa2" : "#d8c48e");
      col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
    terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, flatShading: true, envMapIntensity: 0.12 }));
    terrain.receiveShadow = true; scene.add(terrain);
    if (biome === "neon") { const c = document.createElement("canvas"); c.width = c.height = 128; const x2 = c.getContext("2d"); x2.fillStyle = "#000"; x2.fillRect(0, 0, 128, 128); x2.strokeStyle = "#3df2ff"; x2.lineWidth = 5; x2.strokeRect(0, 0, 128, 128); x2.strokeStyle = "#ff3fd8"; x2.lineWidth = 2; x2.beginPath(); x2.moveTo(64, 0); x2.lineTo(64, 128); x2.moveTo(0, 64); x2.lineTo(128, 64); x2.stroke();
      const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(WS / 24000, WS / 24000); tx.anisotropy = 4; tx.colorSpace = THREE.SRGBColorSpace; terrain.material.emissive.set("#ffffff"); terrain.material.emissiveMap = tx; terrain.material.emissiveIntensity = 0.9; terrain.material.needsUpdate = true; }
    if (lakeOn) { water = new THREE.Mesh(new THREE.PlaneGeometry(WS, WS, 1, 1), new THREE.MeshStandardMaterial({ color: biome === "moon" ? "#7fb6d9" : "#2f7fc4", roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.82 })); water.rotation.x = -Math.PI / 2; water.position.y = 0; water.receiveShadow = true; scene.add(water); }
    // scenery: trees, cacti, rocks
    const place = (count, minD, fn) => { let n = 0, guard = 0; while (n < count && guard++ < count * 6) { const x = (R() - 0.5) * WS * 0.96, z = (R() - 0.5) * WS * 0.96; if (Math.hypot(x, z) < minD || nearTrack(x, z, COR_CORE + 7000)) continue; const y = H(x, z); if (lakeOn && y < 300) continue; fn(x, y, z, n++); } };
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
    if (biome === "europa") {
      const spike = inst(new THREE.ConeGeometry(900, 5200, 6), new THREE.MeshStandardMaterial({ color: "#bfe3ff", roughness: 0.2, metalness: 0.1, flatShading: true, transparent: true, opacity: 0.92 }), 260);
      place(260, 15000, (x, y, z) => { const s2 = 0.5 + R() * 1.3; put(spike, x, y + 2400 * s2, z, s2, s2, s2, R() * 6); obstacles.push({ x, z, r: 700 * s2 }); });
      const crack = inst(new THREE.BoxGeometry(26000, 60, 500), new THREE.MeshStandardMaterial({ color: "#9a4b2a", roughness: 1 }), 200);
      place(200, 9000, (x, y, z) => put(crack, x, y + 40, z, 0.5 + R(), 1, 1, R() * 6));
      [spike, crack].forEach((m) => (m.instanceMatrix.needsUpdate = true));
    }
    if (biome === "neon") {
      const pil = new THREE.InstancedMesh(new THREE.BoxGeometry(1600, 18000, 1600), new THREE.MeshBasicMaterial({ color: "#ffffff" }), 170); pil.count = 0; scene.add(pil); scenery.push(pil);
      place(170, 16000, (x, y, z) => { const s2 = 0.5 + R() * 1.2; put(pil, x, y + 9000 * s2, z, 1, s2, 1, R() * 6, R() < 0.5 ? "#ff3fd8" : "#3df2ff"); obstacles.push({ x, z, r: 1200 }); });
      pil.instanceMatrix.needsUpdate = true; if (pil.instanceColor) pil.instanceColor.needsUpdate = true;
    }
    const rockC = { desert: "#a0623a", forest: "#6d6a63", plains: "#8a8780", moon: "#77777e", mars: "#7a3520", europa: "#d6e9f5", neon: "#2a1d55" }[biome];
    const rocks = inst(new THREE.DodecahedronGeometry(900, 0), new THREE.MeshStandardMaterial({ color: rockC, roughness: 1, flatShading: true }), biome === "moon" || biome === "mars" ? 420 : 200);
    place(biome === "moon" || biome === "mars" ? 420 : biome === "neon" ? 0 : 200, 12000, (x, y, z) => { const s2 = 0.4 + R() * (biome === "moon" ? 2.4 : 1.6); put(rocks, x, y + 200 * s2, z, s2 * (0.8 + R() * 0.5), s2 * (0.5 + R() * 0.5), s2, R() * 6); if (s2 > 1.2) obstacles.push({ x, z, r: 800 * s2 }); });
    rocks.instanceMatrix.needsUpdate = true;
    // sky
    const dark = biome === "moon" || biome === "europa" || biome === "neon";
    scene.background = new THREE.Color(B.sky); scene.fog = new THREE.Fog(B.fog, dark ? (biome === "neon" ? 60000 : 200000) : 40000, dark ? 900000 : 520000);
    hemi.color.set(B.hemi[0]); hemi.groundColor.set(B.hemi[1]); hemi.intensity = { moon: 0.35, europa: 0.45, neon: 0.7, mars: 0.7 }[biome] || 0.75; sun.color.set(B.sun); sun.intensity = { moon: 2.2, europa: 2.2, neon: 1.1 }[biome] || 1.9;
    stars.visible = dark; earth.visible = biome === "moon" || biome === "neon"; jupiter.visible = biome === "europa"; phobos.visible = biome === "mars";
    sunBall.visible = biome !== "moon" && biome !== "europa"; sunBall.material.color.set(biome === "neon" ? "#ff4fa8" : biome === "mars" ? "#fff0dc" : "#fff6d8"); sunBall.scale.setScalar(biome === "neon" ? 4 : biome === "mars" ? 0.6 : 1);
    stopRace(true);
    hud.querySelectorAll("[data-b]").forEach((b) => b.classList.toggle("on", b.dataset.b === biome));
    reset();
  }


  /* ---------- race track: a closed loop with a road, checkpoint gates and a start/finish arch ---------- */
  let track = null; const TRACK_N = 120, GATE_EVERY = 15, LAPS = 2, ROAD_W = 14000; // road half-width: 28 m wide
  // corridor: flat out to COR_CORE from the centre line (road, kerbs, barrier line and a margin), then blending back to natural ground over COR_BLEND.
  // The drawn terrain sits COR_SINK below the road level there, so no ground triangle can ever poke through the asphalt.
  const COR_G = 2000, COR_CORE = ROAD_W + 7000, COR_BLEND = 22000, COR_SINK = 400;
  function buildCorridor(pts) {
    const n = pts.length, seg = pts.map((p, i) => { const q = pts[(i + 1) % n]; return Math.hypot(q.x - p.x, q.z - p.z); }), ds = seg.reduce((a, b) => a + b, 0) / n;
    // centre-line heights from the raw terrain, smoothed along the lap until crests and dips are gentle
    let ys = pts.map((p) => baseH(p.x, p.z));
    for (let pass = 0; pass < 600; pass++) {
      let worst = 0; for (let i = 0; i < n; i++) worst = Math.max(worst, Math.abs(ys[(i + n - 1) % n] - 2 * ys[i] + ys[(i + 1) % n]) / (ds * ds));
      if (pass >= 8 && worst <= 1.2e-6) break;
      ys = ys.map((y, i) => (ys[(i + n - 1) % n] + 2 * y + ys[(i + 1) % n]) / 4);
    }
    const R = COR_CORE + COR_BLEND, pad = R + 4 * COR_G; let x0 = 1e18, x1 = -1e18, z0 = 1e18, z1 = -1e18;
    for (const p of pts) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
    x0 -= pad; z0 -= pad; const nx = Math.ceil((x1 + pad - x0) / COR_G) + 1, nz = Math.ceil((z1 + pad - z0) / COR_G) + 1;
    const d = new Float32Array(nx * nz).fill(1e9), t = new Float32Array(nx * nz), w = new Float32Array(nx * nz), reach = R + 3 * COR_G;
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n], vx = b.x - a.x, vz = b.z - a.z, l2 = vx * vx + vz * vz, i2 = (i + 1) % n;
      const ya = ys[i], yb = ys[i2], ma = (yb - ys[(i + n - 1) % n]) / 2, mb = (ys[(i2 + 1) % n] - ya) / 2;
      const ia = Math.max(0, Math.floor((Math.min(a.x, b.x) - reach - x0) / COR_G)), ib = Math.min(nx - 1, Math.ceil((Math.max(a.x, b.x) + reach - x0) / COR_G));
      const ja = Math.max(0, Math.floor((Math.min(a.z, b.z) - reach - z0) / COR_G)), jb = Math.min(nz - 1, Math.ceil((Math.max(a.z, b.z) + reach - z0) / COR_G));
      for (let j = ja; j <= jb; j++) for (let ii = ia; ii <= ib; ii++) {
        const px = x0 + ii * COR_G - a.x, pz = z0 + j * COR_G - a.z, u = Math.max(0, Math.min(1, (px * vx + pz * vz) / l2)), dx = px - vx * u, dz = pz - vz * u, dd = Math.sqrt(dx * dx + dz * dz), k = j * nx + ii;
        if (dd < d[k]) { d[k] = dd; const u2 = u * u, u3 = u2 * u; t[k] = (2 * u3 - 3 * u2 + 1) * ya + (u3 - 2 * u2 + u) * ma + (-2 * u3 + 3 * u2) * yb + (u3 - u2) * mb; }
      }
    }
    for (let k = 0; k < d.length; k++) { const u = Math.max(0, Math.min(1, (d[k] - COR_CORE) / COR_BLEND)), sm = u * u * (3 - 2 * u); w[k] = 1 - sm * sm; }
    COR = { x0, z0, nx, nz, g: COR_G, w, t };
    return ys;
  }
  // where the four cars line up on the grid: [distance past the start line, sideways offset]
  const gridSlots = () => { const ln = Math.max(4000, wid * 0.75), gp = Math.max(7500, len * 1.6); return [[5000, -ln], [5000 + gp, -ln * 0.9], [5000 + gp, ln * 0.9], [5000, ln]]; };
  const AIR = kind === "plane" || kind === "heli" || kind === "rocket";
  function buildTrack() {
    if (track) for (const m of track.meshes) { scene.remove(m); m.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); }
    const base = kind === "water" ? 220000 : AIR ? 330000 : 330000, pts = []; // a bigger loop: about 2 km a lap
    for (let i = 0; i < TRACK_N; i++) { const a = (i / TRACK_N) * Math.PI * 2, r = base * (1 + 0.2 * Math.sin(2 * a + 0.6) + 0.1 * Math.sin(3 * a + 1.7)); pts.push({ x: r * Math.cos(a), z: -r * Math.sin(a), a }); }
    // ground vehicles: work out the smooth road level from the raw terrain first, then flatten the ground to it (H now follows the road)
    const roadY = !AIR && kind !== "water" ? buildCorridor(pts) : null;
    pts.forEach((p, i) => (p.y = AIR ? H(p.x, p.z) + 16000 + 5000 * Math.sin(3 * p.a) : kind === "water" ? 0 : roadY[i]));
    let sAcc = 0; pts.forEach((p, i) => { const n = pts[(i + 1) % TRACK_N], q = pts[(i - 1 + TRACK_N) % TRACK_N], dx = n.x - q.x, dz = n.z - q.z, l = Math.hypot(dx, dz); p.tx = dx / l; p.tz = dz / l; p.s = sAcc; sAcc += Math.hypot(n.x - p.x, n.z - p.z); });
    track = { pts, L: sAcc, gates: [], meshes: [] };
    const space = B.space, neon = biome === "neon";
    if (!AIR && kind !== "water") { // the road: flat ribbons lying on the flattened corridor
      const SUB = 6, road = []; for (let i = 0; i < TRACK_N; i++) for (let k = 0; k < SUB; k++) { const p = pts[i], n = pts[(i + 1) % TRACK_N], f = k / SUB; road.push({ x: p.x + (n.x - p.x) * f, z: p.z + (n.z - p.z) * f, tx: p.tx + (n.tx - p.tx) * f, tz: p.tz + (n.tz - p.tz) * f }); }
      // a point on the ground at a sideways offset from a road station
      const at = (r, off, lift) => { const l = Math.hypot(r.tx, r.tz) || 1, x = r.x + r.tz / l * off, z = r.z - r.tx / l * off; return [x, H(x, z) + lift, z]; };
      const add = (g, mat, shadow) => { const m = new THREE.Mesh(g, mat); m.receiveShadow = !!shadow; scene.add(m); track.meshes.push(m); return m; };
      const ribbon = (offs, lifts, mat) => { const pos = [], ind = [], w = offs.length; road.forEach((r) => offs.forEach((o, k) => pos.push(...at(r, o, lifts[k]))));
        for (let j = 0; j < road.length; j++) { const a = j * w, b = ((j + 1) % road.length) * w; for (let k = 0; k < w - 1; k++) ind.push(a + k, b + k, a + k + 1, a + k + 1, b + k, b + k + 1); }
        const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ind); g.computeVertexNormals(); return add(g, mat, true); };
      // the asphalt, and a verge each side that carries the kerbs and barriers and then dips under the ground
      ribbon([-ROAD_W, ROAD_W], [0, 0], new THREE.MeshStandardMaterial({ color: neon ? "#140d33" : space ? "#3a3a42" : "#2b2d32", roughness: 0.92, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.1 }));
      const vergeMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(B.ground[1]).multiplyScalar(neon ? 1 : 0.8), roughness: 1, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.1 }), vIn = ROAD_W + 3600, vOut = COR_CORE + 2500, vDip = -COR_SINK - 700;
      ribbon([-vOut, -vIn, -ROAD_W], [vDip, 0, 0], vergeMat); ribbon([ROAD_W, vIn, vOut], [0, 0, vDip], vergeMat.clone());
      // painted markings: one flat mesh of coloured quads just above the asphalt
      const pPos = [], pCol = [], tmpC = new THREE.Color();
      const quad = (a, b, c, d, color) => { tmpC.set(color); pPos.push(...a, ...b, ...c, ...c, ...b, ...d); for (let k = 0; k < 6; k++) pCol.push(tmpC.r, tmpC.g, tmpC.b); };
      const lineC = neon ? "#ff3fd8" : space ? "#8fdcf2" : "#e4e4e0", dashC = neon ? "#3df2ff" : space ? "#c9ccd6" : "#d2d2cc";
      for (let j = 0; j < road.length; j++) { const r = road[j], q = road[(j + 1) % road.length];
        for (const sg of [-1, 1]) quad(at(r, sg * (ROAD_W - 650), 30), at(q, sg * (ROAD_W - 650), 30), at(r, sg * (ROAD_W - 300), 30), at(q, sg * (ROAD_W - 300), 30), lineC); // solid edge lines
        if (j % 3 === 0) quad(at(r, -110, 30), at(q, -110, 30), at(r, 110, 30), at(q, 110, 30), dashC); } // dashed centre line
      // start/finish: a chequered line across the road under the arch, and a painted box for each car on the grid
      const up = (u, off) => { const p = pathAt(u); return at(p, off, 34); };
      for (let c = 0; c < 14; c++) for (let rw = 0; rw < 2; rw++) { const u0 = -2000 + rw * 2000, o0 = -ROAD_W + c * 2000; quad(up(u0, o0), up(u0 + 2000, o0), up(u0, o0 + 2000), up(u0 + 2000, o0 + 2000), (c + rw) % 2 ? "#f4f4f2" : "#15161a"); }
      const hw = Math.max(1500, wid * 0.65), fr = len * 0.55 + 400, gC = neon ? "#3df2ff" : "#f0f0ec";
      for (const [gu, gl] of gridSlots()) { quad(up(gu + fr, gl - hw), up(gu + fr + 280, gl - hw), up(gu + fr, gl + hw), up(gu + fr + 280, gl + hw), gC);
        for (const sg of [-1, 1]) quad(up(gu + fr - 1800, gl + sg * hw - 140), up(gu + fr, gl + sg * hw - 140), up(gu + fr - 1800, gl + sg * hw + 140), up(gu + fr, gl + sg * hw + 140), gC); }
      const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.Float32BufferAttribute(pPos, 3)); pg.setAttribute("color", new THREE.Float32BufferAttribute(pCol, 3));
      add(pg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      // the border: red and white kerbs always, and solid barriers that stand up while a race is on
      const striped = (off, w, lift, h) => { const pos = [], col = [], cA = new THREE.Color(neon ? "#ff3fd8" : "#d8262f"), cB = new THREE.Color(neon ? "#3df2ff" : "#f4f5f7");
        for (let j = 0; j < road.length; j++) { const r = road[j], q = road[(j + 1) % road.length], c = (h ? Math.floor(j / 2) : j) % 2 ? cA : cB;
          const a = at(r, off, lift), b2 = at(q, off, lift), c2 = h ? at(r, off, lift + h) : at(r, off + w, lift), d = h ? at(q, off, lift + h) : at(q, off + w, lift); pos.push(...a, ...b2, ...c2, ...c2, ...b2, ...d); for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b); }
        const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); return add(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); };
      striped(ROAD_W, 1400, 50, 0); striped(-ROAD_W, -1400, 50, 0);
      track.walls = [striped(ROAD_W + 1900, 0, -60, 1360), striped(-ROAD_W - 1900, 0, -60, 1360)]; track.walls.forEach((w) => (w.visible = false));
    }
    const checker = (() => { const c = document.createElement("canvas"); c.width = 64; c.height = 16; const x = c.getContext("2d"); for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? "#111" : "#fff"; x.fillRect(i * 4, j * 4, 4, 4); } const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t; })();
    for (let gi = 0; gi < TRACK_N / GATE_EVERY; gi++) {
      const p = pts[gi * GATE_EVERY], gObj = new THREE.Group(), start = gi === 0, mat = new THREE.MeshBasicMaterial({ color: "#3df2ff" });
      gObj.position.set(p.x, p.y, p.z); gObj.rotation.y = Math.atan2(-p.tz, p.tx);
      if (AIR) { const ring = new THREE.Mesh(new THREE.TorusGeometry(9000, start ? 700 : 450, 10, 48), start ? new THREE.MeshBasicMaterial({ map: checker }) : mat); ring.rotation.y = Math.PI / 2; gObj.add(ring); }
      else {
        const span = ROAD_W + 1800, ph = kind === "water" ? 6000 : 7500;
        for (const sz2 of [-span, span]) { const y0 = kind === "water" ? 0 : H(p.x - p.tz * sz2, p.z + p.tx * sz2) - p.y; const pil = new THREE.Mesh(new THREE.BoxGeometry(700, ph, 700), mat); pil.position.set(0, y0 + ph / 2, sz2); pil.castShadow = true; gObj.add(pil); if (kind === "water") { const buoy = new THREE.Mesh(new THREE.SphereGeometry(1200, 16, 10), new THREE.MeshStandardMaterial({ color: "#ff5a3c" })); buoy.position.set(0, 300, sz2); gObj.add(buoy); } }
        const banner = new THREE.Mesh(new THREE.BoxGeometry(500, start ? 1800 : 900, span * 2 + 700), start ? new THREE.MeshBasicMaterial({ map: checker }) : mat); banner.position.y = ph - (start ? 900 : 450); gObj.add(banner);
      }
      scene.add(gObj); track.meshes.push(gObj); track.gates.push({ obj: gObj, mat, p, start });
    }
  }
  function nearTrack(x, z, d) { if (!track || AIR) return false; const P = track.pts; for (let i = 0; i < TRACK_N; i++) { const a = P[i], b = P[(i + 1) % TRACK_N], vx = b.x - a.x, vz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz))), dx = x - (a.x + vx * t), dz = z - (a.z + vz * t); if (dx * dx + dz * dz < d * d) return true; } return false; }
  function pathAt(u) { const P = track.pts, L = track.L, q = ((u % L) + L) % L; let lo = 0, hi = TRACK_N - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (P[m].s <= q) lo = m; else hi = m - 1; }
    const p = P[lo], n = P[(lo + 1) % TRACK_N], seg = (lo + 1 < TRACK_N ? n.s : L) - p.s, f = seg ? (q - p.s) / seg : 0; return { x: p.x + (n.x - p.x) * f, y: p.y + (n.y - p.y) * f, z: p.z + (n.z - p.z) * f, tx: p.tx + (n.tx - p.tx) * f, tz: p.tz + (n.tz - p.tz) * f }; }

  /* ---------- race mode: you against three AI racers driving copies of your build ---------- */
  const AI_COLORS = ["#ff4f5e", "#45f0ff", "#ffd43b"], AI_NAMES = ["VOLT", "NOVA", "BLAZE"];
  const race = { phase: "idle", t: 0, cd: 0, lap: 0, cp: 1, lapStart: 0, best: 0, ai: [], pIdx: 0, place: 0, finishT: 0, order: [] };
  function nameTag(text, color) { const c = document.createElement("canvas"); c.width = 256; c.height = 64; const x = c.getContext("2d"); x.font = "bold 34px monospace"; x.textAlign = "center"; x.fillStyle = "rgba(0,0,0,.55)"; x.fillRect(48, 8, 160, 48); x.fillStyle = color; x.fillText(text, 128, 44);
    const sp2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true })); sp2.scale.set(Math.max(1600, size * 0.45), Math.max(400, size * 0.1125), 1); sp2.renderOrder = 5; return sp2; }
  function makeAI(i, net) {
    const g = new THREE.Group(), t2 = tilt.clone(true), spin = [];
    t2.traverse((o) => { if (o.isMesh) { o.userData.shared = true; const m = o.material; if (m && m.color) { const hsl = {}; m.color.getHSL(hsl); if (hsl.s > 0.28 && hsl.l > 0.12 && hsl.l < 0.9) { o.material = m.clone(); o.material.userData.own = true; o.material.color.set(net ? net.color : AI_COLORS[i]); } } } if (o.userData && o.userData.spin) spin.push(o); });
    g.add(t2); g.updateMatrixWorld(true);
    const spin2 = spin.map((o) => { const ax = new THREE.Vector3(0, 1, 0).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion())); return { o, sign: Math.sign(ax.z) || 1, r: new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).y / 2 || 300 }; }); const tag = nameTag(net ? net.name : AI_NAMES[i], net ? net.color : AI_COLORS[i]); tag.position.y = sz.y + 900; g.add(tag); scene.add(g);
    return { g, t2, tag, spin: spin2, u: 0, v: 0, lane: 0, mul: [1.13, 1.05, 0.97][i % 3], done: false, ft: 0, name: net ? net.name : AI_NAMES[i], color: net ? net.color : AI_COLORS[i], net: net ? net.id : null, tu: 0, tl: 0 };
  }
  function clearAI() { for (const a of race.ai) { scene.remove(a.g); a.g.traverse((o) => { if (o.material && o.material.userData && o.material.userData.own) o.material.dispose(); if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } }); } race.ai = []; }
  function stopRace(silent) { clearAI(); race.phase = "idle"; race.netOn = false; if (typeof hud !== "undefined" && hud) { hud.classList.remove("racing"); hud.querySelector(".dRes").hidden = true; const rb = hud.querySelector(".dRaceBtn"); if (rb) rb.textContent = "RACE AI ▶"; } }
  // ONLINE: race the friends in your party. Their vehicles are ghosts placed on your track by how far round they are.
  const MP = () => window.SSZ_MP && window.SSZ_MP.inParty() ? window.SSZ_MP : null;
  function ghostFor(id, nm, col) { let a = race.ai.find((x) => x.net === id); if (a || race.ai.length >= 7) return a; a = makeAI(race.ai.length, { id, name: String(nm || "?").toUpperCase().slice(0, 8), color: col || "#45f0ff" }); race.ai.push(a); return a; }
  function netRace(d, mine) {
    if (!MP()) return; if (d && d.world && BIOMES[d.world] && d.world !== biome && !(kind === "water" && !BIOMES[d.world].water)) { biome = d.world; buildWorld(); }
    const ids = MP().peersIn("garage").map((p) => p.id).concat(MP().me().id).sort(); race.netSlot = Math.min(3, ids.indexOf(MP().me().id)); race.netOn = true;
    startRace(); for (const p of MP().peersIn("garage")) ghostFor(p.id, p.name, p.color);
    if (mine) MP().send("race-go", { world: biome });
  }
  addEventListener("ssz-mp", onNet);
  function onNet(e) { const m = e.detail, d = m.data; if (!race.netOn || race.phase === "idle") return;
    if (m.type === "race-pos") { const a = ghostFor(m.from, m.name, m.color); if (!a) return; a.tu = d.f * LAPS * track.L; a.tl = d.l; a.v = d.v; if (Math.abs(a.tu - a.u) > 60000) a.u = a.tu; }
    if (m.type === "race-fin") { const a = ghostFor(m.from, m.name, m.color); if (a && !a.done) { a.done = true; a.ft = d.t; race.order.push(a.name + " " + fmt(d.t)); if (race.phase === "done") listResults(); } }
  }
  let netT = 0;
  function netSend(dt, prog) { netT += dt; if (netT < 0.12 || !MP()) return; netT = 0; const p = track.pts[race.pIdx]; MP().send("race-pos", { f: Math.round(prog / (LAPS * track.L) * 1e5) / 1e5, l: Math.round((st.x - p.x) * p.tz + (st.z - p.z) * -p.tx), v: Math.round(st.v) }); }
  function listResults() { const ol = hud.querySelector(".dRes ol"); if (!ol) return; ol.innerHTML = race.order.concat(race.ai.filter((a) => !a.done).map((a) => a.name + " (still racing)")).map((n) => "<li" + (n.indexOf("YOU") === 0 ? ' class="me"' : "") + ">" + n + "</li>").join(""); }
  function startRace() {
    clearAI(); race.ai = race.netOn ? [] : [0, 1, 2].map(makeAI);
    const grid = gridSlots(), plane = kind === "plane";
    race.ai.forEach((a, i) => { a.u = grid[i + 1][0]; a.lane = grid[i + 1][1]; a.v = plane ? 45000 : 0; });
    const gs = grid[race.netOn ? race.netSlot || 0 : 0], p = pathAt(gs[0]), nx = p.tz, nz = -p.tx; st.x = p.x + nx * gs[1]; st.z = p.z + nz * gs[1]; st.h = Math.atan2(-p.tz, p.tx);
    st.y = AIR ? p.y : groundY(st.x, st.z); st.v = plane ? 45000 : 0; st.vy = 0; st.air = AIR; camSnap = true; st.camYaw = 0;
    Object.assign(race, { phase: "count", cd: 3, t: 0, lap: 0, cp: 1, lapStart: 0, best: 0, pIdx: 0, place: 0, finishT: 0, order: [], lastBeep: 4, hold: { x: st.x, z: st.z, y: st.y, h: st.h } });
    hud.classList.add("racing"); hud.querySelector(".dRes").hidden = true; hud.querySelector(".dRaceBtn").textContent = "QUIT RACE"; paintGates();
  }
  function paintGates() { if (!track) return; const next = race.phase === "idle" ? -1 : race.cp; track.gates.forEach((g, i) => { if (g.start) return; g.mat.color.set(i === next ? "#ffd43b" : race.phase === "idle" ? "#3df2ff" : "#2a6f86"); }); }
  const fmt = (t) => { const m = Math.floor(t / 60), s2 = t - m * 60; return m + ":" + (s2 < 10 ? "0" : "") + s2.toFixed(1); };
  const ord = (n) => n + (["TH", "ST", "ND", "RD"][n] || "TH");
  function playerProgress() { const P = track.pts; let best = 1e18, bi = race.pIdx; for (let k = -10; k <= 10; k++) { const i = (race.pIdx + k + TRACK_N) % TRACK_N, d = (P[i].x - st.x) ** 2 + (P[i].z - st.z) ** 2; if (d < best) { best = d; bi = i; } }
    race.pIdx = bi; const p = P[bi], proj = (st.x - p.x) * p.tx + (st.z - p.z) * p.tz; let sl = p.s + proj; if (sl < 0) sl += track.L; if (sl > track.L) sl -= track.L;
    if (race.cp === 1 && sl > track.L * 0.8) sl -= track.L; // still just behind the line at the start
    return race.lap * track.L + sl; }
  function raceUpdate(dt) {
    if (race.phase === "idle") return;
    const big = hud.querySelector(".dBig");
    if (race.phase === "count") {
      race.cd -= dt; const n = Math.ceil(race.cd);
      if (n !== race.lastBeep) { race.lastBeep = n; if (n > 0) { big.textContent = n; big.className = "dBig on"; snd && snd.beep(false); } }
      st.x = race.hold.x; st.z = race.hold.z; st.y = race.hold.y; st.h = race.hold.h; if (kind !== "plane") st.v = 0; st.vy = 0;
      if (race.cd <= 0) { race.phase = "run"; race.t = 0; big.textContent = "GO!"; big.className = "dBig on go"; snd && snd.beep(true); setTimeout(() => (big.className = "dBig"), 900); }
    } else race.t += dt;
    const prog = race.phase === "done" ? LAPS * track.L + 1 : playerProgress();
    // gates
    if (race.phase === "run") {
      const g = track.gates[race.cp], gp = g.p, dx = st.x - gp.x, dz = st.z - gp.z, dy = st.y - gp.y;
      const hit = AIR ? Math.hypot(dx, dy, dz) < 10500 : Math.hypot(dx, dz) < ROAD_W + 3500;
      if (hit) {
        if (race.cp === 0) { race.lap++; const lt = race.t - race.lapStart; race.lapStart = race.t; if (!race.best || lt < race.best) race.best = lt; snd && snd.ding();
          if (race.lap >= LAPS) { race.phase = "done"; race.finishT = race.t; race.place = 1 + race.ai.filter((a) => a.done).length; race.order.push(race.netOn ? "YOU " + fmt(race.t) : "YOU"); if (race.netOn && MP()) MP().send("race-fin", { t: Math.round(race.t * 10) / 10 }); showResults(); } else { race.cp = 1; flash("LAP " + (race.lap + 1) + " / " + LAPS); } }
        else { race.cp = (race.cp + 1) % track.gates.length; snd && snd.ding(); }
        paintGates();
      }
    }
    // AI racers
    if (race.netOn) netSend(dt, Math.min(prog, LAPS * track.L));
    for (const a of race.ai) {
      if (a.net) { if (race.phase !== "count") { a.u += (a.done ? 0 : a.v) * dt; a.u += (a.tu - a.u) * Math.min(1, dt * 3); } else a.u = a.tu || a.u; a.lane += (a.tl - a.lane) * Math.min(1, dt * 6); }
      else if (race.phase !== "count") {
        const here = pathAt(a.u), ahead = pathAt(a.u + 26000), turn = Math.abs(Math.atan2(here.tx * ahead.tz - here.tz * ahead.tx, here.tx * ahead.tx + here.tz * ahead.tz));
        const cruise = Math.min(T.vmax, T.acc / 0.35); // about the speed you reach flat out, without boost
        let target = cruise * a.mul * (1 - Math.min(0.25, turn * 0.9)); const gap = prog - a.u;
        if (gap > 30000) target *= 1.14; else if (gap < -60000) target *= 0.85; if (a.done) target *= 0.45;
        a.v += Math.sign(target - a.v) * Math.min(Math.abs(target - a.v), T.acc * 0.85 * dt); a.u += a.v * dt;
        if (!a.done && a.u >= LAPS * track.L) { a.done = true; a.ft = race.t; race.order.push(a.name); }
      }
      const p = pathAt(a.u), nx = p.tz, nz = -p.tx, x = p.x + nx * a.lane, z = p.z + nz * a.lane;
      const y = AIR ? p.y + Math.sin(st.t * 1.3 + a.lane) * 400 : kind === "water" ? Math.sin(st.t * 1.6 + a.lane) * 60 : H(x, z) + (kind === "hover" ? 700 + Math.sin(st.t * 2.2 + a.lane) * 120 : 0);
      a.g.position.set(x, y, z); a.g.rotation.y = Math.atan2(-p.tz, p.tx);
      for (const w of a.spin) { if (w.o.userData.spin === "wheel") w.o.rotateY(-w.sign * a.v / w.r * dt); else w.o.rotateY(dt * 20); }
      // bump into the player
      const ddx = st.x - x, ddz = st.z - z, dd = Math.hypot(ddx, ddz), mind = Math.max(1200, Math.min(wid, len) * 0.75);
      if (!a.net && dd < mind && Math.abs(st.y - y) < sz.y + 500) { st.x = x + (ddx / (dd || 1)) * mind; st.z = z + (ddz / (dd || 1)) * mind; st.v *= 0.8; a.v *= 0.9; if (snd && st.t - (st.lastBump || 0) > 0.5) { snd.bump(); st.lastBump = st.t; } }
    }
    // standings
    const field = [{ n: "YOU", p: prog, me: true }, ...race.ai.map((a) => ({ n: a.name, p: a.done ? LAPS * track.L + 1e6 - a.ft : a.u }))];
    if (race.phase === "done") field[0].p = LAPS * track.L + 1e6 - race.finishT;
    field.sort((a, b) => b.p - a.p); const pos = field.findIndex((f) => f.me) + 1;
    hud.querySelector(".dLap").textContent = "LAP " + Math.min(LAPS, race.lap + 1) + "/" + LAPS; hud.querySelector(".dPos").textContent = ord(pos) + " / " + field.length; hud.querySelector(".dTime").textContent = fmt(race.phase === "done" ? race.finishT : race.t);
    // arrow to the next gate
    const ng = track.gates[race.cp].p, bx = ng.x - st.x, bz = ng.z - st.z, rel = Math.atan2(-(fwd.x * bz - fwd.z * bx), fwd.x * bx + fwd.z * bz);
    hud.querySelector(".dArrow").style.transform = "rotate(" + (-rel) + "rad)";
  }
  function flash(t) { const big = hud.querySelector(".dBig"); big.textContent = t; big.className = "dBig on small"; setTimeout(() => (big.className = "dBig"), 1300); }
  function showResults() {
    const r = hud.querySelector(".dRes"), win = race.place === 1; snd && snd.fanfare(win);
    try { window.SSZ_MEM && SSZ_MEM.log("garage", "race", { place: race.place, placeText: ord(race.place), time: fmt(race.finishT), world: B.name, vehicle: name }, (win ? "won" : "finished " + ord(race.place) + " in") + " an AI race on " + B.name + " with the " + name + " (" + fmt(race.finishT) + ")"); } catch (e) {}
    r.innerHTML = "<h3>" + (win ? "YOU WIN!" : "YOU FINISHED " + ord(race.place)) + "</h3><p>Time " + fmt(race.finishT) + " · best lap " + fmt(race.best) + "</p><ol>" + race.order.concat(race.ai.filter((a) => !a.done).sort((a, b) => b.u - a.u).map((a) => a.name + " (still racing)")).map((n) => "<li" + (n === "YOU" ? ' class="me"' : "") + ">" + n + "</li>").join("") + '</ol><div><button class="dAgain">RACE AGAIN</button><button class="dFree">FREE RIDE</button></div>';
    r.hidden = false; if (race.netOn) listResults(); r.querySelector(".dAgain").onclick = () => (race.netOn ? netRace(null, true) : startRace()); r.querySelector(".dFree").onclick = () => stopRace();
  }
  // minimap
  let mm = null;
  function drawMap() {
    if (!track) return; if (!mm) { mm = hud.querySelector(".dMap").getContext("2d"); }
    const c = mm.canvas, W2 = c.width, S2 = W2 / 2 / (track.pts.reduce((m, p) => Math.max(m, Math.abs(p.x), Math.abs(p.z)), 1) * 1.15), X = (x) => W2 / 2 + x * S2, Y = (z) => W2 / 2 + z * S2;
    mm.clearRect(0, 0, W2, W2); mm.fillStyle = "rgba(8,7,20,.6)"; mm.beginPath(); mm.arc(W2 / 2, W2 / 2, W2 / 2 - 2, 0, 7); mm.fill();
    mm.strokeStyle = "rgba(255,255,255,.75)"; mm.lineWidth = 3; mm.beginPath(); track.pts.forEach((p, i) => (i ? mm.lineTo(X(p.x), Y(p.z)) : mm.moveTo(X(p.x), Y(p.z)))); mm.closePath(); mm.stroke();
    track.gates.forEach((g, i) => { mm.fillStyle = g.start ? "#fff" : race.phase !== "idle" && i === race.cp ? "#ffd43b" : "#3df2ff"; mm.fillRect(X(g.p.x) - 3, Y(g.p.z) - 3, 6, 6); });
    for (const a of race.ai) { mm.fillStyle = a.color; mm.beginPath(); mm.arc(X(a.g.position.x), Y(a.g.position.z), 4.5, 0, 7); mm.fill(); }
    const px = Math.max(6, Math.min(W2 - 6, X(st.x))), py = Math.max(6, Math.min(W2 - 6, Y(st.z)));
    mm.save(); mm.translate(px, py); mm.rotate(-st.h); mm.fillStyle = "#ffd43b"; mm.strokeStyle = "#000"; mm.lineWidth = 1.5; mm.beginPath(); mm.moveTo(8, 0); mm.lineTo(-6, -5); mm.lineTo(-3, 0); mm.lineTo(-6, 5); mm.closePath(); mm.fill(); mm.stroke(); mm.restore();
  }

  /* ---------- state and controls ---------- */
  const st = { x: 0, z: 0, y: 0, vy: 0, h: 0, v: 0, roll: 0, pitch: 0, air: false, spin: 0, camYaw: 0, camDist: 1, t: 0, fp: false, vl: 0, sa: 0, gv: 0, bp: 0, bpv: 0, br: 0, brv: 0, hy: 0, hv: 0, wv: 0 };
  try { st.fp = localStorage.getItem("ssz.garage.view") === "fp"; } catch (e) {}
  function reset() {
    if (track && race.phase === "run") { const P = track.pts[race.pIdx], p = pathAt(P.s); st.x = p.x; st.z = p.z; st.h = Math.atan2(-p.tz, p.tx); st.y = AIR ? p.y : groundY(p.x, p.z); st.v = kind === "plane" ? 40000 : 0; st.vy = 0; camSnap = true; return; }
    st.x = 0; st.z = 0; st.h = 0; st.v = 0; st.vy = 0; st.y = groundY(0, 0); st.air = false; camSnap = true; }
  const groundY = (x, z) => (kind === "water" ? 0 : H(x, z));
  const keys = new Set();
  const down = (e) => { if (e.target && e.target.tagName === "INPUT") return; if (e.code === "Escape") { exit(); return; } keys.add(e.code); if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault(); if (e.code === "KeyR") { repair(); reset(); } if (e.code === "KeyH" && snd) snd.horn(); if (e.code === "KeyM" && snd) sndBtn.click(); if (e.code === "KeyV") setView(!st.fp); };
  const up = (e) => keys.delete(e.code);
  addEventListener("keydown", down); addEventListener("keyup", up);
  let drag = null; const cv = renderer.domElement;
  const pd = (e) => { drag = { x: e.clientX, yaw: st.camYaw }; }, pm = (e) => { if (drag) st.camYaw = drag.yaw - (e.clientX - drag.x) * 0.006; }, pu = () => (drag = null);
  const wh = (e) => { st.camDist = Math.min(3, Math.max(0.45, st.camDist * (e.deltaY > 0 ? 1.1 : 0.9))); e.preventDefault(); };
  cv.addEventListener("pointerdown", pd); addEventListener("pointermove", pm); addEventListener("pointerup", pu); cv.addEventListener("wheel", wh, { passive: false });

  /* ---------- HUD ---------- */
  const hud = document.createElement("div"); hud.className = "driveHud";
  hud.innerHTML = '<div class="dTop"><div class="dTitle"><small>' + driveVerb(kind) + '</small><b></b></div><div class="dBiomes">' +
    '<span class="dGrp">EARTH</span>' + ["desert", "forest", "plains"].map((k) => '<button data-b="' + k + '">' + BIOMES[k].name + "</button>").join("") + '<span class="dGrp">SPACE</span>' + ["moon", "mars", "europa", "neon"].map((k) => '<button data-b="' + k + '">' + BIOMES[k].name + "</button>").join("") + '</div><button class="dExit">EXIT <small>ESC</small></button></div>' +
    '<div class="dRace"><span class="dLap">LAP 1/3</span><span class="dPos">1ST / 4</span><span class="dTime">0:00.0</span><span class="dNext">NEXT GATE <i class="dArrow">&#10148;</i></span></div><div class="dBig"></div><div class="dRes" hidden></div><canvas class="dMap" width="180" height="180"></canvas>' +
    '<div class="dRider">' + (riderSpec ? '<span>RIDER</span><button data-g="he">HE</button><button data-g="she">SHE</button><button data-look="skin">SKIN</button><button data-look="outfit">OUTFIT</button>' : "") + '<button class="dRaceBtn">RACE AI &#9654;</button><button class="dNetBtn" hidden>RACE PARTY &#9654;</button><button class="dView">VIEW: CHASE (V)</button><button class="dSnd">SOUND: ON</button><button class="dHorn">HORN (H)</button></div>' +
    '<div class="dHint">' + (HINTS[kind] || HINTS.hover) + " · <b>V</b> first person · <b>H</b> horn · <b>R</b> repair · drag to look</div>" +
    '<div class="dGauge"><b class="dSpd">0</b><small>KM/H</small><span class="dAlt"></span><div class="dDmg" title="Condition of your build"><i></i></div><small>CONDITION</small></div>' +
    '<div class="dPad"><button data-k="ArrowLeft">&#9664;</button><div><button data-k="ArrowUp">&#9650;</button><button data-k="ArrowDown">&#9660;</button></div><button data-k="ArrowRight">&#9654;</button><button class="dJump" data-k="Space">' + (kind === "plane" || kind === "heli" ? "UP" : kind === "rocket" ? "THRUST" : "JUMP") + "</button></div>";
  hud.querySelector(".dTitle b").textContent = name || "Your build";
  document.body.appendChild(hud);
  hud.querySelectorAll("[data-b]").forEach((b) => (b.onclick = () => { biome = b.dataset.b; buildWorld(); blip(); try { window.SSZ_MEM && SSZ_MEM.log("garage", "world", { world: B.name }); } catch (e) {} }));
  hud.querySelector(".dExit").onclick = () => exit();
  hud.querySelectorAll("[data-k]").forEach((b) => { const k = b.dataset.k; b.onpointerdown = (e) => { e.preventDefault(); keys.add(k); b.setPointerCapture(e.pointerId); }; b.onpointerup = b.onpointercancel = () => keys.delete(k); });
  const spdEl = hud.querySelector(".dSpd"), altEl = hud.querySelector(".dAlt"); dmgEl = hud.querySelector(".dDmg i"); paintDmg();
  const paintRiderBtns = () => hud.querySelectorAll("[data-g]").forEach((b) => b.classList.toggle("on", b.dataset.g === riderLook.g));
  hud.querySelectorAll("[data-g]").forEach((b) => (b.onclick = () => { riderLook.g = b.dataset.g; saveLook(riderLook); buildRider(); paintRiderBtns(); blip(); }));
  hud.querySelectorAll("[data-look]").forEach((b) => (b.onclick = () => { riderLook[b.dataset.look]++; saveLook(riderLook); buildRider(); blip(); }));
  paintRiderBtns();
  const viewBtn = hud.querySelector(".dView");
  function setView(fp) { st.fp = !!fp; st.camYaw = 0; camSnap = true; viewBtn.textContent = st.fp ? "VIEW: FIRST PERSON (V)" : "VIEW: CHASE (V)"; viewBtn.classList.toggle("on", st.fp); hud.classList.toggle("fp", st.fp);
    camera.fov = st.fp ? 78 : 60; camera.updateProjectionMatrix(); if (rider) rider.g.visible = !st.fp; try { localStorage.setItem("ssz.garage.view", st.fp ? "fp" : "chase"); } catch (e) {} }
  viewBtn.onclick = () => { setView(!st.fp); blip(); };
  const sndBtn = hud.querySelector(".dSnd"); sndBtn.onclick = () => { if (snd) { snd.setMuted(!snd.muted); sndBtn.textContent = snd.muted ? "SOUND: OFF" : "SOUND: ON"; } };
  hud.querySelector(".dHorn").onclick = () => snd && snd.horn();
  const nb = hud.querySelector(".dNetBtn"); nb.onclick = () => netRace(null, true); const nbT = setInterval(() => { if (!hud.isConnected) return clearInterval(nbT); nb.hidden = !(MP() && MP().peersIn("garage").length && race.phase === "idle"); const rb = hud.querySelector(".dRaceBtn"); if (rb && race.phase === "idle") rb.hidden = !nb.hidden; else if (rb) rb.hidden = false; }, 800); // with party members here, the race is against them only, not the AI
  hud.querySelector(".dRaceBtn").onclick = () => { if (race.phase === "idle" || race.phase === "done") startRace(); else stopRace(); };

  /* ---------- sound ---------- */
  const snd = makeSound(kind, spec && spec.template, spec && spec.params && spec.params.style);
  function blip() { if (snd) snd.whoosh(); }

  /* ---------- the update ---------- */
  let camSnap = true, autoOn = false; const camPos = new THREE.Vector3(), look = new THREE.Vector3(), fwd = new THREE.Vector3();
  if (st.fp) setView(true);
  const air = kind === "plane" || kind === "heli" || kind === "rocket";
  function update(dt) {
    st.t += dt;
    const k = (c) => keys.has(c); let thr = (k("KeyW") || k("ArrowUp") ? 1 : 0) - (k("KeyS") || k("ArrowDown") ? 1 : 0), steer = (k("KeyA") || k("ArrowLeft") ? 1 : 0) - (k("KeyD") || k("ArrowRight") ? 1 : 0);
    if (autoOn && track) { const tp = pathAt(track.pts[race.pIdx].s + 24000), bx = tp.x - st.x, bz = tp.z - st.z, f0 = [Math.cos(st.h), -Math.sin(st.h)], rel = Math.atan2(f0[0] * bz - f0[1] * bx, f0[0] * bx + f0[1] * bz); steer = Math.max(-1, Math.min(1, -rel * 2.5)); thr = 1; }
    const boost = k("ShiftLeft") || k("ShiftRight") ? 1.7 : 1, upK = k("Space") && race.phase !== "count", dnK = k("KeyC") || k("ControlLeft");
    if (DMG.wrecked) { thr = 0; steer = 0; }
    const hurt = 0.55 + 0.45 * DMG.hp / 100, vmax = T.vmax * boost * hurt * (1 - 0.12 * DMG.lostWheels);
    if (DMG.lostWheels && !st.air) steer += 0.18 * DMG.lostWheels * Math.sin(st.t * 9) * Math.min(1, Math.abs(st.v) / 8000); // a missing wheel makes it wobble
    let nx, nz, latAcc = 0, longAcc = 0;
    const gf = B.g || 1, gReal = 9810 * gf;
    if (wheeled) {
      /* Real car handling. The car keeps a true velocity (forward speed + sideways slip). Steering turns the car through its wheelbase,
         the tyres can only push so hard (grip x gravity) so hard launches, braking and cornering are traction-limited, extra slip turns into a slide,
         slopes pull the car downhill, and each world has its own gravity and surface grip (ice on Europa, floaty Moon). */
      const gT = 9810 * Math.max(0.55, Math.sqrt(gf)), grip = (B.mu || 0.9) * (kind === "bike" ? 1.05 : 1) * gT * (1 - 0.18 * DMG.lostWheels), Lw = Math.max(len * 0.6, 1500), grounded = !st.air;
      const pfx = Math.cos(st.h), pfz = -Math.sin(st.h), wvx = pfx * st.v - pfz * st.vl, wvz = pfz * st.v + pfx * st.vl;
      const saMax = Math.min(0.6, Math.atan(1.06 * grip * Lw / Math.max(1, st.v * st.v)));
      st.sa += (steer * saMax - st.sa) * Math.min(1, dt * (grounded ? 9 : 3));
      let yaw = Math.max(-2.8, Math.min(2.8, st.v * Math.tan(st.sa) / Lw)); if (!grounded) yaw *= 0.25;
      st.h += yaw * dt; fwd.set(Math.cos(st.h), 0, -Math.sin(st.h));
      let vf = wvx * fwd.x + wvz * fwd.z, vl = -wvx * fwd.z + wvz * fwd.x; const vf0 = vf;
      if (grounded) {
        let aL = 0;
        if (thr > 0) aL = vf < 0 ? T.acc * 2.4 : T.acc * boost * Math.max(0, 1 - (vf / vmax) ** 2);
        else if (thr < 0) aL = vf > 400 ? -T.acc * 2.6 : -T.acc * 0.6 * Math.max(0, 1 - (vf / (vmax * 0.35)) ** 2);
        aL = Math.max(-grip * 1.15, Math.min(grip, aL));
        if (thr === 0) aL -= vf * 0.3; aL -= vf * 0.05;
        const sl = (H(st.x + fwd.x * len * 0.45, st.z + fwd.z * len * 0.45) - H(st.x - fwd.x * len * 0.45, st.z - fwd.z * len * 0.45)) / (len * 0.9); aL -= gReal * sl / Math.sqrt(1 + sl * sl) * 0.85;
        vf += aL * dt; if (thr === 0 && Math.abs(vf) < 160 * dt * 4 && Math.abs(sl) < 0.04) vf = 0; else vf -= Math.sign(vf) * Math.min(Math.abs(vf), 160 * dt);
        const scrub = Math.max(-grip * dt, Math.min(grip * dt, -vl)); vl += scrub; latAcc = scrub / dt;
        if (Math.abs(vl) > 400) vf *= 1 - Math.min(0.5, Math.abs(vl) / 20000) * dt * 2; // sliding sideways scrubs off speed
      } else { vf *= 1 - 0.04 * dt; vl *= 1 - 0.04 * dt; }
      vf = Math.max(-vmax * 0.4, Math.min(vmax * 1.2, vf)); longAcc = (vf - vf0) / dt; st.v = vf; st.vl = vl;
      nx = st.x + (fwd.x * vf - fwd.z * vl) * dt; nz = st.z + (fwd.z * vf + fwd.x * vl) * dt;
    } else {
    // speed
    if (kind === "rocket") { st.v += (thr * T.acc - st.v * 0.8) * dt; }
    else { if (thr > 0) st.v += T.acc * boost * dt; else if (thr < 0) st.v -= (st.v > 0 ? T.acc * 2.2 : T.acc * 0.6) * dt; st.v -= st.v * (st.air && !air ? 0.05 : 0.35) * dt; }
    st.v = Math.max(-vmax * 0.35, Math.min(vmax, st.v));
    // steering (on the ground you need to be rolling to turn)
    const turnFactor = air || kind === "hover" || kind === "water" ? 1 : Math.max(-1, Math.min(1, st.v / (T.vmax * 0.25)));
    st.h += steer * T.turn * dt * (kind === "rocket" ? 1 : turnFactor);
    fwd.set(Math.cos(st.h), 0, -Math.sin(st.h));
    nx = st.x + fwd.x * st.v * dt; nz = st.z + fwd.z * st.v * dt;
    }
    // bumping into trees, rocks and the shoreline
    const rad = Math.min(len, wid) * 0.45;
    if (!air || st.y - groundY(nx, nz) < 4000) for (const o of obstacles) { const dx = nx - o.x, dz = nz - o.z, d = Math.hypot(dx, dz), m = o.r + rad; if (d < m) { nx = o.x + (dx / (d || 1)) * m; nz = o.z + (dz / (d || 1)) * m; if (Math.abs(st.v) > 3000 && snd && st.t - (st.lastBump || 0) > 0.4) { snd.bump(); st.lastBump = st.t; }
        const ox = dx / (d || 1), oz = dz / (d || 1), wvx2 = fwd.x * st.v - fwd.z * st.vl, wvz2 = fwd.z * st.v + fwd.x * st.vl, into = -(wvx2 * ox + wvz2 * oz);
        if (into > 0) { crash(into); const rx = wvx2 + 1.3 * into * ox, rz = wvz2 + 1.3 * into * oz; st.v = (rx * fwd.x + rz * fwd.z) * 0.8; st.vl = (-rx * fwd.z + rz * fwd.x) * 0.8; } else { st.v *= 0.9; } } }
    if (kind === "water" && H(nx, nz) > -400) { nx = st.x; nz = st.z; st.v *= -0.3; }
    if (track && track.walls) { const racing = race.phase === "run" || race.phase === "count"; for (const w of track.walls) w.visible = racing;
      if (racing && !st.air) { const p = track.pts[race.pIdx || 0], tl = Math.hypot(p.tx, p.tz) || 1, bnx = p.tz / tl, bnz = -p.tx / tl, off = (nx - p.x) * bnx + (nz - p.z) * bnz, edge = ROAD_W + 1900 - Math.min(wid, len) * 0.45;
        if (Math.abs(off) > edge && Math.abs(off) < edge + 9000) { const sg = Math.sign(off), over = Math.abs(off) - edge; nx -= bnx * sg * over; nz -= bnz * sg * over; // the barrier: slide along it, lose speed, take damage if you hit it hard
          const vx2 = fwd.x * st.v - fwd.z * st.vl, vz2 = fwd.z * st.v + fwd.x * st.vl, into = (vx2 * bnx + vz2 * bnz) * sg; if (into > 0) { crash(into * 0.9); const rx = vx2 - 1.35 * into * bnx * sg, rz = vz2 - 1.35 * into * bnz * sg; st.v = (rx * fwd.x + rz * fwd.z) * 0.92; st.vl = (-rx * fwd.z + rz * fwd.x) * 0.92; if (snd && into > 1500 && st.t - (st.lastBump || 0) > 0.4) { snd.bump(); st.lastBump = st.t; } } } } }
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
      st.vy += ((upK ? 22000 : 0) - gReal) * dt; st.vy = Math.max(-40000, Math.min(45000, st.vy)); st.y += st.vy * dt; if (st.y < gy) { st.y = gy; st.vy = 0; }
      st.air = st.y > gy + 50; targetPitch = -thr * 0.15; targetRoll = -steer * 0.15;
    } else if (kind === "water") {
      st.y = Math.sin(st.t * 1.6) * 60 + Math.min(300, Math.abs(st.v) / T.vmax * 300); targetPitch = Math.abs(st.v) / T.vmax * 0.12 + Math.sin(st.t * 1.3) * 0.02; targetRoll = -steer * Math.abs(st.v) / T.vmax * 0.2 + Math.sin(st.t * 1.1) * 0.02;
    } else {
      const hoverH = kind === "hover" ? 700 + Math.sin(st.t * 2.2) * 120 : 0;
      if (upK && !st.air) { st.vy = Math.max(0, st.gv) + (kind === "roll" ? 5200 : 4200) * (wheeled ? Math.max(0.55, Math.sqrt(gf)) : 1); st.air = true; if (snd) snd.whoosh(); }
      if (st.air) { st.vy -= (wheeled ? gReal : 9810) * dt; st.y += st.vy * dt; if (st.y <= gy + hoverH) { const imp = -st.vy; if (snd && imp > 1500) snd.thud(Math.min(1, imp / 6000)); st.hv -= Math.min(9000, imp) * 0.3; if (imp > 8500) crash((imp - 5500) * 1.3); st.y = gy + hoverH; st.air = false; st.vy = 0; st.gv = 0; } }
      else if (wheeled) { // stay on the ground, unless it drops away faster than gravity can pull the car down: then it flies off the crest
        const ball = st.y + (st.gv - gReal * dt) * dt;
        if (Math.abs(st.v) > 4000 && gy < ball - 25) { st.air = true; st.vy = st.gv - gReal * dt; st.y = ball; }
        else { st.gv += (Math.max(-30000, Math.min(30000, (gy - st.y) / dt)) - st.gv) * Math.min(1, dt * 10); st.y = gy; } }
      else st.y += (gy + hoverH - st.y) * Math.min(1, dt * 12);
      // follow the slope of the ground
      const fx = fwd.x * len * 0.45, fz = fwd.z * len * 0.45, rx = -fwd.z * wid * 0.45, rz = fwd.x * wid * 0.45;
      if (!st.air && kind !== "hover") { targetPitch = Math.atan2(H(st.x + fx, st.z + fz) - H(st.x - fx, st.z - fz), len * 0.9); targetRoll = -Math.atan2(H(st.x + rx, st.z + rz) - H(st.x - rx, st.z - rz), wid * 0.9); }
      if (kind === "bike") targetRoll += Math.max(-0.7, Math.min(0.7, Math.atan(latAcc / 9810) * 0.9 - st.sa * 0.25));
      if (wheeled && st.air) targetPitch = Math.max(-0.35, Math.min(0.35, st.vy / 30000));
      if (kind === "hover") { targetRoll = -steer * 0.18; targetPitch = -thr * 0.06; }
    }
    st.pitch += (targetPitch - st.pitch) * Math.min(1, dt * 6); st.roll += (targetRoll - st.roll) * Math.min(1, dt * 5);
    // the body rides on springs: it squats under power, dives under braking, leans out of corners and bounces on landings, while the wheels stay planted
    if (wheeled) { const bpT = Math.max(-0.06, Math.min(0.06, longAcc / 9810 * 0.04)), brT = kind === "bike" ? 0 : Math.max(-0.1, Math.min(0.1, -latAcc / 9810 * 0.06));
      st.bpv += ((bpT - st.bp) * 110 - st.bpv * 13) * dt; st.bp += st.bpv * dt; st.brv += ((brT - st.br) * 110 - st.brv * 13) * dt; st.br += st.brv * dt;
      st.hv += (-st.hy * 160 - st.hv * 14) * dt; st.hy = Math.max(-sz.y * 0.16, Math.min(sz.y * 0.1, st.hy + st.hv * dt)); }
    veh.position.set(st.x, st.y, st.z); veh.rotation.set(0, st.h, 0); tilt.rotation.set(st.roll + st.br, 0, st.pitch + st.bp, "YZX"); tilt.position.y = st.hy + (spec && spec.template === "creature" && !st.air ? Math.abs(Math.sin(st.t * (5 + Math.abs(st.v) / 2500))) * Math.min(1, Math.abs(st.v) / 3000) * sz.y * 0.045 : 0); // creatures trot
    if (kind === "roll") roller.rotation.z -= st.v / Math.max(100, sz.y / 2) * dt;
    if (pad) pad.userData.glow.material.opacity = 0.4 + Math.sin(st.t * 8) * 0.15 + Math.abs(st.v) / T.vmax * 0.3;
    st.wv += ((st.air ? st.v + thr * 9000 : st.v) - st.wv) * Math.min(1, dt * (st.air ? 2 : 30)); // wheels keep spinning (and rev up) in the air
    if (swingers.length) { walkPh += Math.abs(st.v) / 620 * dt; const amp = st.air ? 0.25 : Math.min(0.55, Math.abs(st.v) / 5000 * 0.55);
      for (const w of swingers) { if (w.o.parent !== w.par) continue; const a = Math.sin(walkPh + w.ph) * amp; w.o.rotation.set(0, 0, a); swTmp.copy(w.hip).applyAxisAngle(SWZ, a); w.o.position.copy(w.base).add(w.hip).sub(swTmp); } }
    for (const s of spinners) { if (s.kind === "wheel") { s.ang -= s.sign * st.wv / s.r * dt; qSteer.setFromAxisAngle(Y, s.front ? st.sa * (kind === "bike" ? 0.5 : 1) : 0); qSpin.setFromAxisAngle(Y, s.ang);
        s.o.quaternion.copy(s.qpInv).multiply(qSteer).multiply(s.qw0).multiply(qSpin);
        const travel = Math.max(-s.r * 0.3, Math.min(s.r * 0.3, s.wz * Math.tan(st.br) - s.wx * Math.tan(st.bp) - st.hy)); s.o.position.copy(s.p0).addScaledVector(s.up, kind === "roll" ? 0 : travel); } else if (s.self) s.o.quaternion.premultiply(qSpin.setFromAxisAngle(Y, dt * s.rate * (kind === "heli" ? (st.air || upK ? 30 : 12) : kind === "water" ? 4 + Math.abs(st.v) / 1500 : 9))); else s.o.rotateY(dt * (s.o.userData.spinRate || 1) * (kind === "plane" ? 8 + Math.abs(st.v) / 2000 : kind === "heli" ? (st.air || upK ? 26 : 10) : 6)); }
    // camera: first person (eyes on top of the build, looking where it points) or chase
    if (st.fp) {
      if (rider && rider.g.visible) rider.g.visible = false;
      const ca = st.h + st.camYaw, cp = Math.cos(st.pitch), bob = st.air ? 0 : Math.sin(st.t * 11) * Math.min(1, Math.abs(st.v) / 9000) * sz.y * 0.006;
      camera.position.set(st.x - fwd.x * len * 0.06, st.y + sz.y * 1.04 + 90 + bob, st.z - fwd.z * len * 0.06);
      look.set(camera.position.x + Math.cos(ca) * cp * 10000, camera.position.y + Math.sin(st.pitch) * 10000 - 900, camera.position.z - Math.sin(ca) * cp * 10000);
      camera.up.set(0, 1, 0); camera.lookAt(look); camera.rotateZ(-st.roll * 0.7); camSnap = false;
    } else {
    const dist = Math.max(4200, size * 2.1) * st.camDist, ht = Math.max(1300, size * 0.55) * st.camDist;
    const ca = st.h + st.camYaw; camPos.set(st.x - Math.cos(ca) * dist, st.y + ht + sz.y * 0.5, st.z + Math.sin(ca) * dist);
    const gcam = H(camPos.x, camPos.z) + 600; if (camPos.y < gcam) camPos.y = gcam;
    look.set(st.x + fwd.x * size * 0.4, st.y + sz.y * 0.55, st.z + fwd.z * size * 0.4);
    if (camSnap) { camera.position.copy(camPos); camSnap = false; } else camera.position.lerp(camPos, 1 - Math.exp(-dt * 4));
    camera.lookAt(look);
    }
    damageUpdate(dt, gReal); if (DMG.shake > 0.02) { camera.position.x += (Math.random() - 0.5) * DMG.shake * 260; camera.position.y += (Math.random() - 0.5) * DMG.shake * 260; }
    sun.position.set(st.x + 40000, st.y + 70000, st.z + 25000); sun.target.position.set(st.x, st.y, st.z); sun.target.updateMatrixWorld();
    sunBall.position.set(st.x + 400000, st.y + 700000, st.z + 250000); stars.position.set(st.x, 0, st.z);
    if (water) water.position.set(st.x - (st.x % 1000), 0, st.z - (st.z % 1000));
    spdEl.textContent = Math.round(Math.abs(st.v) * 0.0036);
    altEl.textContent = air ? "ALT " + Math.max(0, Math.round((st.y - gy) / 1000)) + " m" : "";
    st.crank = (st.crank || 0) - st.v / Math.max(300, riderSpec && riderSpec.crank ? riderSpec.crank * 3.2 : 600) * dt; riderPose(st.t, st.crank, steer);
    raceUpdate(dt); if ((st.frame = (st.frame || 0) + 1) % 2 === 0) drawMap();
    if (snd) snd.update(Math.abs(st.v) / T.vmax, race.phase === "count" ? 0 : thr, upK, st.air, !st.air, dt, st.v, steer);
  }
  function resize() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
  let gone = false;
  function exit() { removeEventListener("ssz-mp", onNet);
    if (gone) return; gone = true;
    removeEventListener("keydown", down); removeEventListener("keyup", up); cv.removeEventListener("pointerdown", pd); removeEventListener("pointermove", pm); removeEventListener("pointerup", pu); cv.removeEventListener("wheel", wh);
    hud.remove(); if (snd) snd.close(); if (rider) rider.g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    clearAI();
    scene.traverse((o) => { if (o === body || body.getObjectById(o.id) || o.userData.shared) return; if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); });
    onExit && onExit();
  }
  buildWorld();
  return { scene, camera, update, resize, exit, setAuto: (b) => (autoOn = b), netRace: (d) => netRace(d, false), crash: (v) => crash(v), repair, dbg: () => ({ hp: Math.round(DMG.hp), debris: DMG.debris.length, off: DMG.units.filter((u) => u.off).length, units: DMG.units.length, lostWheels: DMG.lostWheels, wrecked: !!DMG.wrecked, kmh: Math.round(st.v * 0.0036), slip: Math.round(st.vl), steer: +st.sa.toFixed(2), roll: +(st.roll + st.br).toFixed(3), pitch: +st.bp.toFixed(3), air: st.air, x: Math.round(st.x), z: Math.round(st.z), agl: Math.round(st.y - groundY(st.x, st.z)) }), raceState: () => ({ phase: race.phase, net: !!race.netOn, ghosts: race.ai.filter((a) => a.net).map((a) => ({ n: a.name, u: Math.round(a.u), done: a.done })), place: race.place, order: race.order }) };
}
