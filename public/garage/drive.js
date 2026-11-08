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

export function createDrive({ renderer, source, name, kind, envTexture, onExit }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 60, 1400000);
  scene.environment = envTexture || null;
  const T = TUNE[kind] || TUNE.hover;
  let biome = kind === "water" ? "forest" : "plains", B = BIOMES[biome], craters = [], lakeOn = kind === "water";

  /* ---------- the vehicle: a copy of what's on the bench ---------- */
  const veh = new THREE.Group(), tilt = new THREE.Group(), roller = new THREE.Group(), body = source.clone(true);
  veh.add(tilt); tilt.add(roller); roller.add(body);
  body.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material && "emissiveIntensity" in o.material) o.material.emissiveIntensity = 0; } });
  let bb = new THREE.Box3().setFromObject(body), sz = bb.getSize(new THREE.Vector3());
  let scale = 1;
  if (kind === "hover") scale = 1800 / Math.max(sz.x, sz.y, sz.z, 1);
  else if (kind === "heli" && Math.max(sz.x, sz.z) < 1200) scale = 1200 / Math.max(sz.x, sz.z, 1); // tiny drones get scaled up so you can see them
  body.scale.setScalar(scale); body.updateMatrixWorld(true);
  bb = new THREE.Box3().setFromObject(body); sz = bb.getSize(new THREE.Vector3());
  const ctr = bb.getCenter(new THREE.Vector3());
  body.position.x -= ctr.x; body.position.z -= ctr.z; body.position.y -= bb.min.y;
  if (kind === "roll") { body.position.y -= sz.y / 2; roller.position.y = sz.y / 2; } // a lone wheel rolls about its middle
  let pad = null;
  if (kind === "hover") { // a glowing hover pad to ride on
    const pr = Math.max(sz.x, sz.z) * 0.75 + 400;
    pad = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(pr, pr * 0.85, 220, 48), new THREE.MeshStandardMaterial({ color: "#1b1934", metalness: 0.8, roughness: 0.3 }));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(pr, 45, 8, 64), new THREE.MeshBasicMaterial({ color: "#6fe3ff" })); ring.rotation.x = Math.PI / 2; ring.position.y = 110;
    const glow = new THREE.Mesh(new THREE.CircleGeometry(pr * 0.9, 48), new THREE.MeshBasicMaterial({ color: "#6fe3ff", transparent: true, opacity: 0.55 })); glow.rotation.x = Math.PI / 2; glow.position.y = -115;
    disc.castShadow = true; pad.add(disc, ring, glow); pad.position.y = -110; roller.add(pad); body.position.y += 0;
    pad.userData.glow = glow;
  }
  const size = Math.max(sz.x, sz.z, sz.y), len = Math.max(sz.x, 400), wid = Math.max(sz.z, 300);
  // spinning bits: wheels roll with speed, rotors and propellers whirl
  const spinners = [];
  veh.updateMatrixWorld(true);
  body.traverse((o) => { if (o.userData && o.userData.spin) { const q = o.getWorldQuaternion(new THREE.Quaternion()), ax = new THREE.Vector3(0, 1, 0).applyQuaternion(q); const r = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).y / 2 || 300; spinners.push({ o, kind: o.userData.spin, sign: Math.sign(ax.z) || 1, r }); } });
  scene.add(veh);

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
  const down = (e) => { if (e.target && e.target.tagName === "INPUT") return; if (e.code === "Escape") { exit(); return; } keys.add(e.code); if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault(); if (e.code === "KeyR") reset(); };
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
    '<div class="dHint">' + (HINTS[kind] || HINTS.hover) + " · <b>R</b> reset · drag to look around</div>" +
    '<div class="dGauge"><b class="dSpd">0</b><small>KM/H</small><span class="dAlt"></span></div>' +
    '<div class="dPad"><button data-k="ArrowLeft">&#9664;</button><div><button data-k="ArrowUp">&#9650;</button><button data-k="ArrowDown">&#9660;</button></div><button data-k="ArrowRight">&#9654;</button><button class="dJump" data-k="Space">' + (kind === "plane" || kind === "heli" ? "UP" : kind === "rocket" ? "THRUST" : "JUMP") + "</button></div>";
  hud.querySelector(".dTitle b").textContent = name || "Your build";
  document.body.appendChild(hud);
  hud.querySelectorAll("[data-b]").forEach((b) => (b.onclick = () => { biome = b.dataset.b; buildWorld(); blip(); }));
  hud.querySelector(".dExit").onclick = () => exit();
  hud.querySelectorAll("[data-k]").forEach((b) => { const k = b.dataset.k; b.onpointerdown = (e) => { e.preventDefault(); keys.add(k); b.setPointerCapture(e.pointerId); }; b.onpointerup = b.onpointercancel = () => keys.delete(k); });
  const spdEl = hud.querySelector(".dSpd"), altEl = hud.querySelector(".dAlt");

  /* ---------- sound: an engine note that rises with speed ---------- */
  let ac = null, osc = null, osc2 = null, gain = null, filt = null;
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); osc = ac.createOscillator(); osc2 = ac.createOscillator(); gain = ac.createGain(); filt = ac.createBiquadFilter();
    osc.type = "sawtooth"; osc2.type = "square"; filt.type = "lowpass"; filt.frequency.value = 500; gain.gain.value = 0; osc.connect(filt); osc2.connect(filt); filt.connect(gain); gain.connect(ac.destination); osc.start(); osc2.start(); } catch (e) { ac = null; }
  function blip() { if (!ac) return; try { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 660; g.gain.value = 0.05; g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.12); o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.13); } catch (e) {} }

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
    if (!air || st.y - groundY(nx, nz) < 4000) for (const o of obstacles) { const dx = nx - o.x, dz = nz - o.z, d = Math.hypot(dx, dz), m = o.r + rad; if (d < m) { nx = o.x + (dx / (d || 1)) * m; nz = o.z + (dz / (d || 1)) * m; st.v *= 0.5; } }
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
      if (upK && !st.air) { st.vy = kind === "roll" ? 5200 : 4200; st.air = true; }
      if (st.air) { st.vy -= 9810 * dt; st.y += st.vy * dt; if (st.y <= gy + hoverH) { st.y = gy + hoverH; st.air = false; st.vy = 0; } }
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
    if (ac && gain) { const sp2 = Math.abs(st.v) / T.vmax, base = air ? (kind === "heli" ? 38 : 70) : kind === "hover" ? 120 : 45; osc.frequency.value = base + sp2 * 140 + (thr ? 10 : 0); osc2.frequency.value = (base + sp2 * 140) * 0.502; filt.frequency.value = 300 + sp2 * 1400; gain.gain.value += (((thr || upK || kind === "heli" || kind === "hover") ? 0.05 : 0.02) - gain.gain.value) * Math.min(1, dt * 5); }
  }
  function resize() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
  let gone = false;
  function exit() {
    if (gone) return; gone = true;
    removeEventListener("keydown", down); removeEventListener("keyup", up); cv.removeEventListener("pointerdown", pd); removeEventListener("pointermove", pm); removeEventListener("pointerup", pu); cv.removeEventListener("wheel", wh);
    hud.remove(); try { if (ac) ac.close(); } catch (e) {}
    scene.traverse((o) => { if (o === body || body.getObjectById(o.id)) return; if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); });
    onExit && onExit();
  }
  buildWorld();
  return { scene, camera, update, resize, exit };
}
