// The Garage's design templates. Each one is a hand-tuned, parametric model of a real kind of part or machine.
// Gemini reads the catalog, picks the template that fits what the user typed and sets its sizes and options,
// and this file turns that into exact geometry. That way every model is clean, correctly scaled and assembled.
// Units: millimetres. Y is up. Same spec format as the free-form designs ("parts" with shapes, positions, rotations).

const P0 = [0, 0, 0];
const S = (shape, name, dims, position = P0, rotation = P0, o = {}) => ({ name, shape, dims, position: position.slice(), rotation: rotation.slice(), ...o });
const cyl = (n, r, h, p, rot, o) => S("cylinder", n, { radiusTop: r, radiusBottom: r, height: h }, p, rot, o);
const cone = (n, rt, rb, h, p, rot, o) => S("cylinder", n, { radiusTop: rt, radiusBottom: rb, height: h }, p, rot, o);
const hex = (n, r, h, p, rot, o) => S("cylinder", n, { radiusTop: r, radiusBottom: r, height: h, sides: 6 }, p, rot, o);
const box = (n, w, h, d, p, rot, o) => S("box", n, { width: w, height: h, depth: d }, p, rot, o);
const tor = (n, R, t, p, rot, o, arc) => S("torus", n, { radius: R, tube: t, arc: arc || 360 }, p, rot, o);
const tube = (n, ro, ri, h, p, rot, o) => S("tube", n, { outerRadius: ro, innerRadius: ri, height: h }, p, rot, o);
const lathe = (n, profile, p, rot, o) => S("lathe", n, { profile }, p, rot, o);
const side = (n, points, depth, round, p, rot, o) => S("profile", n, { points, depth, round: round || 0 }, p, rot, o); // outline in X-Y, thickness along Z
const plate = (n, points, h, holes, p, rot, o) => S("extrude", n, { points, height: h, holes: holes || [] }, p, rot, o); // outline in X-Z, thickness along Y
const sph = (n, r, p, o) => S("sphere", n, { radius: r }, p, P0, o);
const coil = (n, R, wire, turns, h, p, rot, o) => S("coil", n, { radius: R, wire, turns, height: h }, p, rot, o);
const gear = (n, r, teeth, depth, thick, hole, p, rot, o, holes) => S("gear", n, { radius: r, teeth, toothDepth: depth, thickness: thick, hole, holes: holes || [] }, p, rot, o);
const inFrame = (parts, position, rotation) => parts.map((p) => ({ ...p, frame: { position: position.slice(), rotation: (rotation || P0).slice() } }));
const D = 180 / Math.PI;

// rotation (degrees, XYZ order) that turns the +Y axis to point along v
function alignY(v) {
  const L = Math.hypot(v[0], v[1], v[2]) || 1, vx = v[0] / L, vy = v[1] / L, vz = v[2] / L;
  let x = vz, y = 0, z = -vx, w = 1 + vy;
  if (w < 1e-6) { x = 1; y = 0; z = 0; w = 0; }
  const q = Math.hypot(x, y, z, w); x /= q; y /= q; z /= q; w /= q;
  const m11 = 1 - 2 * (y * y + z * z), m12 = 2 * (x * y - z * w), m13 = 2 * (x * z + y * w), m22 = 1 - 2 * (x * x + z * z), m23 = 2 * (y * z - x * w), m32 = 2 * (y * z + x * w), m33 = 1 - 2 * (x * x + y * y);
  const ry = Math.asin(Math.max(-1, Math.min(1, m13)));
  let rx, rz; if (Math.abs(m13) < 0.9999999) { rx = Math.atan2(-m23, m33); rz = Math.atan2(-m12, m11); } else { rx = Math.atan2(m32, m22); rz = 0; }
  return [rx * D, ry * D, rz * D];
}
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
const rod = (n, a, b, r, o) => cyl(n, r, dist(a, b), mid(a, b), alignY([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), o);
const strut = (n, a, b, r, o) => S("capsule", n, { radius: r, length: Math.max(0, dist(a, b)) }, mid(a, b), alignY([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), o);
const beam = (n, a, b, w, d, o) => box(n, w, dist(a, b), d, mid(a, b), alignY([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), o);
const circle = (r, n = 64, cx = 0, cz = 0) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * Math.PI * 2), cz + r * Math.sin((i / n) * Math.PI * 2)]);
const ogive = (r, h, n = 22, tip = 0) => { const rho = (r * r + h * h) / (2 * r), out = []; for (let i = 0; i <= n; i++) { const y = (i / n) * h; out.push([Math.max(tip, Math.sqrt(Math.max(0, rho * rho - y * y)) + r - rho), y]); } return out; };

/* ---------- shared sub-assemblies ---------- */
function tireProfile(ri, ro, hw, c) {
  const pts = [[ri, hw * 0.86]], N = 7;
  for (let i = 0; i <= N; i++) { const a = Math.PI / 2 - (i / N) * Math.PI / 2; pts.push([ro - c + c * Math.cos(a), hw - c + c * Math.sin(a)]); }
  for (let i = 0; i <= N; i++) { const a = -(i / N) * Math.PI / 2; pts.push([ro - c + c * Math.cos(a), -hw + c + c * Math.sin(a)]); }
  pts.push([ri, -hw * 0.86]); pts.push([ri, hw * 0.86]); return pts;
}
// a road wheel built around the Y axis (the axle), with its show face on +Y
function wheelSet(pre, R, W, o = {}) {
  const hw = W / 2, rimR = R * (o.rimRatio || 0.66), th = Math.max(2.5, R * 0.022), hubR = rimR * 0.3, n = o.spokes ?? 5;
  const rm = { material: o.rimMat || "aluminum", color: o.rimColor };
  const out = [
    lathe(pre + "tire", tireProfile(rimR - th * 0.5, R, hw, Math.min(hw * 0.5, (R - rimR) * 0.55)), P0, P0, { material: "rubber" }),
    tube(pre + "rim", rimR, rimR - th, W * 0.9, P0, P0, rm),
    cyl(pre + "hub", hubR, hw, [0, hw * 0.12, 0], P0, rm),
  ];
  if (n > 0) { const len = rimR - th * 0.6 - hubR * 0.8; out.push(box(pre + "spokes", len, Math.max(3, R * 0.05), Math.max(3, R * (n > 8 ? 0.035 : n > 6 ? 0.06 : 0.1)), [0, hw * 0.5, 0], P0, { ...rm, repeat: { count: n, radius: hubR * 0.8 + len / 2 } })); }
  else out.push(cyl(pre + "wheel disc", rimR - th * 0.5, Math.max(3, R * 0.03), [0, hw * 0.5, 0], P0, rm));
  out.push(cyl(pre + "center cap", hubR * 0.5, R * 0.03, [0, hw * 0.62 + R * 0.015, 0], P0, { material: "plastic", color: o.capColor || "#2a2d33" }));
  if (o.lugs !== 0) out.push(S("cylinder", pre + "lug nuts", { radiusTop: R * 0.028, radiusBottom: R * 0.028, height: R * 0.035, sides: 6 }, [0, hw * 0.62 + R * 0.017, 0], P0, { material: "steel", repeat: { count: o.lugs || 5, radius: o.lugs === 1 ? 0 : hubR * 0.68 } }));
  if (o.brake) {
    out.push(tube(pre + "brake disc", rimR * 0.8, hubR * 0.85, R * 0.06, [0, -hw * 0.3, 0], P0, { material: "steel" }));
    out.push(box(pre + "brake caliper", R * 0.14, R * 0.13, R * 0.32, [rimR * 0.74, -hw * 0.3, 0], P0, { material: "aluminum", color: o.caliper || "#d02a2a" }));
  }
  if (o.tread) out.push(box(pre + "tread blocks", R * 0.045, W * 0.84, R * 0.07, P0, P0, { material: "rubber", repeat: { count: o.tread, radius: R } }));
  return out;
}
// a wheel placed on a vehicle: axle along Z, show face pointing outward
const wheelAt = (pre, R, W, x, y, z, o) => inFrame(wheelSet(pre, R, W, o), [x, y, z], [z >= 0 ? 90 : -90, 0, 0]);
// a metal planetary-rover wheel (no tire, grousers on the drum)
function roverWheel(pre, R, W) {
  return [
    tube(pre + "drum", R * 0.97, R * 0.93, W, P0, P0, { material: "aluminum" }),
    box(pre + "grousers", R * 0.07, W * 0.96, R * 0.05, P0, [0, 0, 0], { material: "aluminum", repeat: { count: 24, radius: R * 0.985 } }),
    box(pre + "flexure spokes", R * 0.72, R * 0.06, R * 0.05, [0, W * 0.3, 0], [0, 0, 0], { material: "titanium", repeat: { count: 6, radius: R * 0.52 } }),
    cyl(pre + "hub motor", R * 0.24, W * 0.75, [0, W * 0.05, 0], P0, { material: "steel" }),
    cyl(pre + "hub cap", R * 0.13, R * 0.06, [0, W * 0.45, 0], P0, { material: "aluminum" }),
  ];
}
function bell(rt, re, len, n = 14) { const out = []; for (let i = 0; i <= n; i++) { const u = i / n; out.push([rt + (re - rt) * Math.pow(u, 0.6), -len * u]); } return out; }
function nozzleProfile(rc, rt, re, len) { // chamber -> throat -> bell, throat at y = 0
  const pts = [[rc, rt * 2.2], [rc * 0.98, rt * 1.4], [rt * 1.25, rt * 0.55], [rt, 0]];
  return pts.concat(bell(rt, re, len).slice(1));
}

/* ---------- the catalog ---------- */
export const TEMPLATES = [
  {
    id: "car", title: "Car", keys: ["car", "sports car", "supercar", "sedan", "suv", "pickup", "truck", "vehicle", "automobile", "coupe", "hatchback", "jeep", "lamborghini", "ferrari", "porsche", "tesla", "mustang", "muscle car", "hellcat", "hell cat", "challenger", "charger", "camaro", "corvette", "dodge", "bmw", "audi", "mercedes", "toyota", "honda"],
    about: "A road car with a shaped body, glass cabin, 4 wheels with tires and brakes, lights, mirrors. Styles: sports (supercar), muscle (Hellcat, Challenger, Mustang, Camaro: long hood with scoop, wide stance), sedan, suv, pickup.",
    params: { style: [["sports", "muscle", "sedan", "suv", "pickup"], "body style"], length: [4500, 2500, 7000, "overall length mm"], color: ["#d8262f", "paint colour hex"], spokes: [5, 0, 12, "wheel spokes (0 = solid disc)"] },
    make(P) {
      const ST = {
        sports: { L: 4500, H: 1250, W: 1950, R: 340, Wt: 285, ovF: 0.2, ovR: 0.21, yb: 0.15, kg: 1450,
          top: [[0.5, 0.36], [0.485, 0.47], [0.44, 0.55], [0.32, 0.62], [0.12, 0.645], [-0.3, 0.655], [-0.44, 0.67], [-0.49, 0.63], [-0.5, 0.5]],
          gh: [[0.14, 0.6], [0.11, 0.645], [-0.04, 0.93], [-0.16, 0.96], [-0.27, 0.91], [-0.42, 0.68], [-0.42, 0.6]], ghW: 0.8, head: [0.48, 0.44], tail: [-0.495, 0.57] },
        muscle: { L: 5000, H: 1450, W: 1950, R: 350, Wt: 275, ovF: 0.19, ovR: 0.22, yb: 0.15, kg: 2000,
          top: [[0.5, 0.36], [0.495, 0.53], [0.46, 0.585], [0.3, 0.62], [0.08, 0.645], [-0.34, 0.655], [-0.48, 0.675], [-0.5, 0.62], [-0.5, 0.4]],
          gh: [[0.1, 0.6], [0.07, 0.645], [-0.06, 0.93], [-0.24, 0.94], [-0.37, 0.68], [-0.37, 0.6]], ghW: 0.84, head: [0.49, 0.5], tail: [-0.495, 0.58] },
        sedan: { L: 4800, H: 1450, W: 1850, R: 330, Wt: 235, ovF: 0.2, ovR: 0.23, yb: 0.15, kg: 1550,
          top: [[0.5, 0.34], [0.49, 0.47], [0.44, 0.53], [0.3, 0.57], [0.17, 0.6], [-0.3, 0.62], [-0.34, 0.64], [-0.47, 0.64], [-0.5, 0.58], [-0.5, 0.4]],
          gh: [[0.19, 0.57], [0.16, 0.61], [0.03, 0.92], [-0.2, 0.935], [-0.33, 0.66], [-0.33, 0.57]], ghW: 0.84, head: [0.485, 0.45], tail: [-0.495, 0.55] },
        suv: { L: 4800, H: 1750, W: 1950, R: 385, Wt: 265, ovF: 0.18, ovR: 0.2, yb: 0.2, kg: 2100,
          top: [[0.5, 0.3], [0.495, 0.5], [0.45, 0.56], [0.3, 0.59], [0.19, 0.61], [-0.47, 0.62], [-0.5, 0.58], [-0.5, 0.32]],
          gh: [[0.21, 0.58], [0.18, 0.62], [0.07, 0.94], [-0.45, 0.955], [-0.48, 0.64], [-0.48, 0.58]], ghW: 0.86, head: [0.49, 0.47], tail: [-0.495, 0.55] },
        pickup: { L: 5500, H: 1850, W: 2000, R: 400, Wt: 275, ovF: 0.17, ovR: 0.22, yb: 0.21, kg: 2300,
          top: [[0.5, 0.3], [0.495, 0.5], [0.45, 0.55], [0.3, 0.57], [0.17, 0.58], [-0.5, 0.58]],
          gh: [[0.19, 0.56], [0.16, 0.59], [0.07, 0.92], [-0.12, 0.93], [-0.15, 0.6], [-0.15, 0.56]], ghW: 0.88, head: [0.49, 0.46], tail: [-0.495, 0.5] },
      };
      const s = ST[P.style] || ST.sports, k = P.length / s.L, L = P.length, H = s.H * k, W = s.W * k, R = s.R * k, Wt = s.Wt * k, yb = s.yb * H;
      const xf = L / 2 - s.ovF * L, xr = -L / 2 + s.ovR * L, zw = W / 2 - Wt * 0.42, paint = { material: "paint", color: P.color };
      const topAt = (fx) => { const t = s.top; for (let i = 1; i < t.length; i++) { const [a, b] = [t[i - 1], t[i]]; if ((fx <= a[0] && fx >= b[0])) { const u = (a[0] - fx) / ((a[0] - b[0]) || 1); return (a[1] + (b[1] - a[1]) * u) * H; } } return s.top[s.top.length - 1][1] * H; };
      const arches = [{ x: xr, y: R, r: R * 1.1 }, { x: xf, y: R, r: R * 1.1 }];
      const outline = [[-L / 2, yb]];
      for (const a of arches) { const al = Math.asin(Math.max(-1, Math.min(1, (yb - a.y) / a.r))), N = 16; for (let i = 0; i <= N; i++) { const t = Math.PI - al + (al - (Math.PI - al)) * (i / N); outline.push([a.x + a.r * Math.cos(t), a.y + a.r * Math.sin(t)]); } }
      outline.push([L / 2, yb]); s.top.forEach(([fx, fy]) => outline.push([fx * L, fy * H]));
      const parts = [
        side("Body shell", outline, W, Math.min(W * 0.05, 70), P0, P0, paint),
        side("Glass cabin", s.gh.map(([fx, fy]) => [fx * L, fy * H]), W * s.ghW, Math.min(W * 0.04, 45), P0, P0, { material: "glass", color: "#1d2a36" }),
        box("Grille", 40 * k, (s.top[0][1] * H - yb) * 0.55, W * 0.45, [L / 2 - 8 * k, (yb + s.top[0][1] * H) / 2, 0], P0, { material: "plastic", color: "#16181c" }),
        box("Headlights", 90 * k, H * 0.055, W * 0.2, [s.head[0] * L, s.head[1] * H, 0], P0, { material: "plastic", color: "#fff4cf", mirror: "z", position: [s.head[0] * L, s.head[1] * H, W * 0.31] }),
        box("Tail lights", 50 * k, H * 0.05, W * 0.22, [s.tail[0] * L, s.tail[1] * H, W * 0.3], P0, { material: "plastic", color: "#c3121e", mirror: "z" }),
        box("Side mirrors", 90 * k, 55 * k, 120 * k, [s.gh[1][0] * L - 40 * k, topAt(s.gh[1][0] - 0.01) + 28 * k, W / 2 + 40 * k], P0, { ...paint, mirror: "z" }),
        rod("Front axle", [xf, R, -zw], [xf, R, zw], R * 0.07, { material: "steel" }),
        rod("Rear axle", [xr, R, -zw], [xr, R, zw], R * 0.08, { material: "steel" }),
        ...wheelAt("Front right ", R, Wt, xf, R, zw, { spokes: P.spokes, brake: true }),
        ...wheelAt("Front left ", R, Wt, xf, R, -zw, { spokes: P.spokes, brake: true }),
        ...wheelAt("Rear right ", R, Wt, xr, R, zw, { spokes: P.spokes, brake: true }),
        ...wheelAt("Rear left ", R, Wt, xr, R, -zw, { spokes: P.spokes, brake: true }),
      ];
      parts[3].position = [s.head[0] * L, s.head[1] * H, W * 0.3];
      if (P.style === "sports") {
        const yT = topAt(-0.46);
        parts.push(box("Rear wing", 230 * k, 22 * k, W * 0.84, [-0.46 * L, yT + 150 * k, 0], [0, 0, -6], { material: "carbon" }));
        parts.push(box("Wing posts", 60 * k, 150 * k, 22 * k, [-0.46 * L, yT + 70 * k, W * 0.28], P0, { material: "carbon", mirror: "z" }));
        parts.push(rod("Exhaust tips", [-L / 2 - 50 * k, yb + 90 * k, W * 0.24], [-L / 2 + 120 * k, yb + 90 * k, W * 0.24], 42 * k, { material: "steel", mirror: "z" }));
      }
      if (P.style === "muscle") {
        parts.push(box("Hood scoop", 0.15 * L, 75 * k, W * 0.24, [0.24 * L, topAt(0.24) + 30 * k, 0], [0, 0, 2], { material: "paint", color: "#15171b" }));
        parts.push(box("Rear spoiler lip", 120 * k, 45 * k, W * 0.8, [-0.47 * L, topAt(-0.47) + 18 * k, 0], P0, paint));
        parts.push(rod("Dual exhaust tips", [-L / 2 - 50 * k, yb + 70 * k, W * 0.3], [-L / 2 + 120 * k, yb + 70 * k, W * 0.3], 45 * k, { material: "steel", mirror: "z" }));
        parts.push(box("Wide grille", 40 * k, H * 0.1, W * 0.8, [L / 2 - 10 * k, H * 0.44, 0], P0, { material: "plastic", color: "#0e0f12" }));
      }
      if (P.style === "sedan") parts.push(rod("Exhaust tip", [-L / 2 - 40 * k, yb + 60 * k, W * 0.3], [-L / 2 + 120 * k, yb + 60 * k, W * 0.3], 35 * k, { material: "steel" }));
      if (P.style === "pickup") parts.push(box("Bed cover", 0.33 * L, 30 * k, W * 0.9, [-0.325 * L, 0.58 * H + 10 * k, 0], P0, { material: "plastic", color: "#1d1f24" }));
      if (P.style === "suv") parts.push(box("Roof rails", 0.5 * L, 40 * k, 40 * k, [-0.18 * L, 0.955 * H + 20 * k, W * 0.33], P0, { material: "aluminum", color: "#2b2e34", mirror: "z" }));
      return { name: { sports: "Sports Car", muscle: "Muscle Car", sedan: "Sedan", suv: "SUV", pickup: "Pickup Truck" }[P.style] || "Car", material: "paint", massKg: Math.round(s.kg * k ** 3), parts };
    },
  },
  {
    id: "f1", title: "Formula 1 race car", keys: ["f1", "formula 1", "formula one", "race car", "racecar", "indy", "open wheel", "formula"],
    about: "An open-wheel Formula 1 style race car: nose cone, cockpit with halo, sidepods, front and rear wings, 4 exposed wheels with suspension arms.",
    params: { length: [5600, 3000, 6000, "overall length mm"], color: ["#e10600", "main paint colour hex"], accent: ["#111318", "second colour hex"] },
    make(P) {
      const k = P.length / 5600, s = (v) => v * k, paint = { material: "paint", color: P.color }, dark = { material: "carbon", color: P.accent };
      const Rf = s(360), Wf = s(305), Wr = s(405), xf = s(1800), xr = s(-1800), zf = s(848), zr = s(797);
      return { name: "Formula 1 Race Car", material: "carbon", massKg: Math.round(798 * k ** 3), parts: [
        cone("Nose cone", s(45), s(170), s(1300), [s(2150), s(330), 0], [0, 0, -90], paint),
        side("Monocoque", [[s(1500), s(180)], [s(1500), s(470)], [s(700), s(560)], [s(-300), s(560)], [s(-300), s(180)]], s(750), s(40), P0, P0, paint),
        side("Engine cover", [[s(-100), s(180)], [s(-100), s(560)], [s(-200), s(990)], [s(-450), s(1010)], [s(-1200), s(640)], [s(-2050), s(430)], [s(-2330), s(330)], [s(-2330), s(180)]], s(520), s(40), P0, P0, paint),
        side("Sidepods", [[s(650), s(200)], [s(650), s(520)], [s(400), s(560)], [s(-500), s(520)], [s(-1500), s(320)], [s(-1500), s(200)]], s(430), s(60), [0, 0, s(585)], P0, { ...paint, mirror: "z" }),
        box("Floor", s(2280), s(30), s(1400), [s(-240), s(165), 0], P0, dark),
        box("Front wing main plane", s(400), s(30), s(2000), [s(2600), s(110), 0], P0, dark),
        box("Front wing flap", s(250), s(25), s(1700), [s(2470), s(175), 0], [0, 0, 12], { material: "paint", color: P.color }),
        box("Front wing endplates", s(520), s(280), s(20), [s(2560), s(210), s(990)], P0, { ...dark, mirror: "z" }),
        box("Nose pylons", s(120), s(140), s(20), [s(2450), s(190), s(60)], P0, { ...dark, mirror: "z" }),
        box("Rear wing main plane", s(400), s(40), s(1000), [s(-2350), s(870), 0], P0, dark),
        box("Rear wing flap (DRS)", s(230), s(30), s(1000), [s(-2250), s(960), 0], [0, 0, -14], paint),
        box("Rear wing endplates", s(600), s(650), s(20), [s(-2300), s(700), s(510)], P0, { ...dark, mirror: "z" }),
        box("Beam wing", s(200), s(25), s(1000), [s(-2300), s(420), 0], P0, dark),
        box("Rear wing pillar", s(60), s(520), s(40), [s(-2300), s(590), 0], P0, dark),
        tor("Halo", s(330), s(28), [s(300), s(760), 0], [0, 100, 0], { material: "titanium", color: "#1b1d22" }, 200),
        box("Halo centre pillar", s(40), s(200), s(40), [s(630), s(660), 0], P0, { material: "titanium", color: "#1b1d22" }),
        cyl("Halo rear mounts", s(26), s(200), [s(243), s(660), s(325)], P0, { material: "titanium", color: "#1b1d22", mirror: "z" }),
        sph("Driver helmet", s(140), [s(250), s(640), 0], { material: "paint", color: "#f6c90e" }),
        box("Mirrors", s(90), s(50), s(120), [s(560), s(600), s(470)], P0, { ...paint, mirror: "z" }),
        rod("Front upper wishbone", [xf, s(420), s(370)], [xf, Rf + s(50), zf - Wf * 0.38], s(18), { ...dark, mirror: "z" }),
        rod("Front lower wishbone", [xf, s(300), s(370)], [xf, Rf - s(50), zf - Wf * 0.38], s(18), { ...dark, mirror: "z" }),
        rod("Rear upper wishbone", [xr, s(430), s(255)], [xr, Rf + s(50), zr - Wr * 0.38], s(20), { ...dark, mirror: "z" }),
        rod("Rear lower wishbone", [xr, s(300), s(255)], [xr, Rf - s(50), zr - Wr * 0.38], s(20), { ...dark, mirror: "z" }),
        ...wheelAt("Front right ", Rf, Wf, xf, Rf, zf, { spokes: 0, lugs: 1, rimColor: "#1b1d22", rimRatio: 0.72 }),
        ...wheelAt("Front left ", Rf, Wf, xf, Rf, -zf, { spokes: 0, lugs: 1, rimColor: "#1b1d22", rimRatio: 0.72 }),
        ...wheelAt("Rear right ", Rf, Wr, xr, Rf, zr, { spokes: 0, lugs: 1, rimColor: "#1b1d22", rimRatio: 0.72 }),
        ...wheelAt("Rear left ", Rf, Wr, xr, Rf, -zr, { spokes: 0, lugs: 1, rimColor: "#1b1d22", rimRatio: 0.72 }),
      ] };
    },
  },
  {
    id: "kart", title: "Go-kart", keys: ["go kart", "go-kart", "gokart", "kart", "buggy", "dune buggy"],
    about: "A racing go-kart: tube chassis, bucket seat, steering wheel, side engine with chain sprocket, bumpers, nose fairing, 4 small wheels.",
    params: { length: [1800, 1200, 2600, "overall length mm"], color: ["#1f7ae0", "bodywork colour hex"] },
    make(P) {
      const k = P.length / 1800, s = (v) => v * k, body = { material: "plastic", color: P.color }, tubeM = { material: "steel", color: "#c9ced6" };
      const Rf = s(135), Rr = s(140), xf = s(520), xr = s(-540), zf = s(560), zr = s(580);
      return { name: "Racing Go-Kart", material: "steel", massKg: Math.round(75 * k ** 3), parts: [
        strut("Main frame rails", [s(-620), s(70), s(260)], [s(615), s(70), s(260)], s(14), { ...tubeM, mirror: "z" }),
        strut("Front cross tube", [xf, s(70), s(-260)], [xf, s(70), s(260)], s(12), tubeM),
        strut("Middle cross tube", [s(120), s(70), s(-260)], [s(120), s(70), s(260)], s(12), tubeM),
        strut("Rear cross tube", [s(-300), s(70), s(-260)], [s(-300), s(70), s(260)], s(12), tubeM),
        cyl("Kingpins", s(14), s(90), [xf, s(105), s(272)], P0, { ...tubeM, mirror: "z" }),
        rod("Front stub axles", [xf, Rf, s(272)], [xf, Rf, zf - s(40)], s(12), { material: "steel", mirror: "z" }),
        rod("Rear axle", [xr, Rr, -zr], [xr, Rr, zr], s(20), { material: "steel" }),
        box("Axle bearing hangers", s(70), s(90), s(40), [xr, s(105), s(260)], P0, { material: "aluminum", mirror: "z" }),
        box("Floor tray", s(560), s(6), s(500), [s(130), s(58), 0], P0, { material: "carbon" }),
        side("Bucket seat", [[s(-60), s(75)], [s(30), s(95)], [s(30), s(150)], [s(-120), s(160)], [s(-200), s(210)], [s(-250), s(460)], [s(-310), s(470)], [s(-310), s(110)], [s(-250), s(75)]], s(380), s(28), P0, P0, { material: "plastic", color: "#17191d" }),
        rod("Steering column", [s(360), s(110), 0], [s(200), s(390), 0], s(12), tubeM),
        tor("Steering wheel", s(130), s(14), [s(195), s(398), 0], [0, 0, 30], { material: "rubber" }),
        box("Steering wheel spoke", s(18), s(10), s(250), [s(198), s(396), 0], [0, 0, 30], { material: "aluminum" }),
        strut("Front bumper", [s(830), s(85), s(-330)], [s(830), s(85), s(330)], s(14), tubeM),
        strut("Bumper rails", [s(615), s(72), s(260)], [s(830), s(85), s(260)], s(13), { ...tubeM, mirror: "z" }),
        side("Nose fairing", [[s(600), s(60)], [s(890), s(70)], [s(890), s(170)], [s(720), s(250)], [s(600), s(240)]], s(620), s(30), P0, P0, body),
        box("Side pods", s(560), s(110), s(180), [s(-10), s(110), s(380)], P0, { ...body, mirror: "z" }),
        box("Engine mount plate", s(260), s(14), s(160), [s(-330), s(84), s(330)], P0, { material: "aluminum" }),
        box("Engine block", s(220), s(190), s(170), [s(-330), s(186), s(330)], P0, { material: "aluminum", color: "#9aa1ab" }),
        box("Cylinder cooling fins", s(200), s(8), s(150), [s(-330), s(292), s(330)], P0, { material: "aluminum", array: { count: 6, step: [0, s(22), 0] } }),
        cyl("Pull starter", s(80), s(40), [s(-330), s(200), s(435)], [90, 0, 0], { material: "plastic", color: "#d0101a" }),
        rod("Exhaust pipe", [s(-330), s(250), s(250)], [s(-620), s(260), s(250)], s(28), { material: "steel" }),
        gear("Rear sprocket", s(95), 60, s(7), s(8), s(20), [xr, Rr, s(330)], [90, 0, 0], { material: "steel" }),
        capF("Fuel tank", s(70), s(160), [s(390), s(150), 0], [90, 0, 0], { material: "plastic", color: "#e8e8ee" }),
        ...wheelAt("Front right ", Rf, s(125), xf, Rf, zf, { spokes: 6, lugs: 3 }),
        ...wheelAt("Front left ", Rf, s(125), xf, Rf, -zf, { spokes: 6, lugs: 3 }),
        ...wheelAt("Rear right ", Rr, s(190), xr, Rr, zr, { spokes: 6, lugs: 3 }),
        ...wheelAt("Rear left ", Rr, s(190), xr, Rr, -zr, { spokes: 6, lugs: 3 }),
      ] };
    },
  },
  {
    id: "wheel", title: "Car wheel", keys: ["wheel", "car wheel", "rim", "alloy wheel", "tire", "tyre", "rims"],
    about: "A single car wheel: rubber tire, alloy rim with spokes, hub, lug nuts, brake disc and caliper behind it. Can be off-road with tread.",
    params: { diameter: [660, 250, 1200, "outer tire diameter mm"], width: [245, 80, 450, "tire width mm"], spokes: [5, 0, 20, "spokes (0 = solid disc)"], offroad: [false, "chunky off-road tread"], rimColor: ["#c9ced6", "rim colour hex"] },
    make(P) {
      const R = P.diameter / 2;
      return { name: P.offroad ? "Off-Road Wheel" : P.spokes > 8 ? "Multi-Spoke Alloy Wheel" : P.spokes ? P.spokes + "-Spoke Alloy Wheel" : "Disc Wheel", material: "aluminum", assemblyRotation: [90, 0, 0], massKg: +(22 * (P.diameter / 660) ** 2 * (P.width / 245)).toFixed(1),
        parts: wheelSet("", R, P.width, { spokes: P.spokes, brake: true, tread: P.offroad ? 34 : 0, rimColor: P.rimColor, rimRatio: P.offroad ? 0.6 : 0.68 }).map((p) => ({ ...p, name: p.name.charAt(0).toUpperCase() + p.name.slice(1) })) };
    },
  },
  {
    id: "brake", title: "Brake disc and caliper", keys: ["brake", "brake disc", "brake rotor", "rotor", "caliper", "disc brake"],
    about: "A cross-drilled brake disc with a hat, a two-piece brake caliper with pads, and wheel studs.",
    params: { diameter: [330, 150, 450, "disc diameter mm"], holes: [24, 0, 48, "cross-drilled holes"], caliperColor: ["#d32020", "caliper colour hex"] },
    make(P) {
      const R = P.diameter / 2, t = R * 0.18, hat = R * 0.45, holes = [{ x: 0, z: 0, r: hat * 0.42 }];
      for (let i = 0; i < P.holes; i++) { const a = (i / P.holes) * Math.PI * 2, rr = R * (i % 2 ? 0.72 : 0.84); holes.push({ x: rr * Math.cos(a), z: rr * Math.sin(a), r: R * 0.035 }); }
      const ca = (a0, a1, r0, r1) => { const pts = []; for (let i = 0; i <= 12; i++) { const a = a0 + (a1 - a0) * (i / 12); pts.push([r1 * Math.cos(a), r1 * Math.sin(a)]); } for (let i = 12; i >= 0; i--) { const a = a0 + (a1 - a0) * (i / 12); pts.push([r0 * Math.cos(a), r0 * Math.sin(a)]); } return pts; };
      return { name: "Drilled Brake Disc & Caliper", material: "steel", massKg: +(9 * (P.diameter / 330) ** 3).toFixed(1), assemblyRotation: [90, 0, 0], parts: [
        plate("Brake disc", circle(R, 96), t, holes, P0, P0, { material: "steel" }),
        lathe("Disc hat", [[hat * 0.42, t / 2 + R * 0.2], [hat, t / 2 + R * 0.2], [hat, t / 2 + R * 0.17], [hat * 1.08, t / 2], [hat * 1.08, -t / 2]], P0, P0, { material: "aluminum", color: "#3a3d44" }),
        S("cylinder", "Wheel studs", { radiusTop: R * 0.035, radiusBottom: R * 0.035, height: R * 0.3 }, [0, t / 2 + R * 0.32, 0], P0, { material: "steel", repeat: { count: 5, radius: hat * 0.7 } }),
        plate("Caliper outer half", ca(-0.55, 0.55, R * 0.6, R * 1.1), t * 1.5, [], [0, t * 1.2, 0], P0, { material: "aluminum", color: P.caliperColor }),
        plate("Caliper inner half", ca(-0.55, 0.55, R * 0.6, R * 1.1), t * 1.5, [], [0, -t * 1.2, 0], P0, { material: "aluminum", color: P.caliperColor }),
        plate("Caliper bridge", ca(-0.5, 0.5, R * 1.02, R * 1.12), t * 4, [], P0, P0, { material: "aluminum", color: P.caliperColor }),
        plate("Brake pads", ca(-0.45, 0.45, R * 0.66, R * 0.98), t * 0.45, [], [0, t * 0.5 + t * 0.22, 0], P0, { material: "carbon", color: "#4a4440", mirror: undefined }),
        plate("Brake pads (inner)", ca(-0.45, 0.45, R * 0.66, R * 0.98), t * 0.45, [], [0, -t * 0.5 - t * 0.22, 0], P0, { material: "carbon", color: "#4a4440" }),
        cyl("Caliper bolts", R * 0.045, t * 4.4, [R * 1.0 * Math.cos(0.42), 0, -R * Math.sin(0.42)], P0, { material: "steel" }),
        cyl("Caliper bolts (2)", R * 0.045, t * 4.4, [R * 1.0 * Math.cos(0.42), 0, R * Math.sin(0.42)], P0, { material: "steel" }),
      ] };
    },
  },
  {
    id: "piston", title: "Piston and connecting rod", keys: ["piston", "connecting rod", "con rod", "conrod", "piston rod"],
    about: "An engine piston with compression rings, wrist pin, I-beam connecting rod, big-end cap with bolts and bearing.",
    params: { bore: [86, 30, 200, "piston diameter mm"], rodLength: [145, 60, 400, "connecting rod centre-to-centre mm"] },
    make(P) {
      const r = P.bore / 2, L = P.rodLength, ce = r * 0.42;
      return { name: "Piston & Connecting Rod", material: "aluminum", massKg: +(0.65 * (P.bore / 86) ** 3).toFixed(2), parts: [
        lathe("Piston", [[0, r * 1.2], [r * 0.96, r * 1.2], [r, r * 1.16], [r, r * 0.2], [r * 0.985, -r * 0.55], [r * 0.9, -r * 0.62], [r * 0.9, -r * 0.5]], P0, P0, { material: "aluminum" }),
        lathe("Crown dish", [[0, r * 1.17], [r * 0.6, r * 1.2]], P0, P0, { material: "aluminum", color: "#b8bec7" }),
        tube("Compression ring 1", r * 1.006, r * 0.9, r * 0.05, [0, r * 1.02, 0], P0, { material: "steel", color: "#3b3f46" }),
        tube("Compression ring 2", r * 1.006, r * 0.9, r * 0.05, [0, r * 0.88, 0], P0, { material: "steel", color: "#3b3f46" }),
        tube("Oil ring", r * 1.006, r * 0.9, r * 0.08, [0, r * 0.72, 0], P0, { material: "steel", color: "#55595f" }),
        cyl("Wrist pin", r * 0.26, r * 1.9, [0, 0, 0], [90, 0, 0], { material: "steel" }),
        tube("Small end", r * 0.4, r * 0.26, r * 0.6, [0, 0, 0], [90, 0, 0], { material: "steel" }),
        side("Rod I-beam", [[-r * 0.2, -r * 0.3], [r * 0.2, -r * 0.3], [r * 0.34, -L + ce * 1.4], [-r * 0.34, -L + ce * 1.4]], r * 0.45, r * 0.05, P0, P0, { material: "steel" }),
        tube("Big end", ce * 1.75, ce * 1.12, r * 0.55, [0, -L, 0], [90, 0, 0], { material: "steel" }),
        tube("Rod bearing", ce * 1.12, ce, r * 0.5, [0, -L, 0], [90, 0, 0], { material: "copper" }),
        cyl("Crank pin", ce, r * 0.8, [0, -L, 0], [90, 0, 0], { material: "steel", color: "#8a929c" }),
        box("Cap split line", ce * 3.7, r * 0.015, r * 0.57, [0, -L, 0], P0, { material: "steel", color: "#2a2d33" }),
        cyl("Cap bolts", r * 0.1, ce * 2.6, [ce * 1.45, -L - ce * 0.4, 0], P0, { material: "steel", color: "#5a6068", mirror: "x" }),
      ] };
    },
  },
  {
    id: "gear", title: "Spur gear (or gear pair)", keys: ["gear", "spur gear", "cog", "gears", "gearbox", "sprocket", "gear train"],
    about: "A spur gear with hub, bore, lightening holes and shaft. Optionally a second meshing gear.",
    params: { teeth: [32, 8, 120, "number of teeth"], diameter: [120, 15, 1000, "outer diameter mm"], thickness: [20, 3, 200, "face width mm"], pair: [true, "add a second meshing gear"], teeth2: [16, 8, 120, "teeth on the second gear"] },
    make(P) {
      const r = P.diameter / 2, depth = (P.diameter / P.teeth) * 1.1, th = P.thickness, p1 = 360 / P.teeth, bore = r * 0.12;
      const lh = r > 40 ? Array.from({ length: 6 }, (_, i) => ({ x: r * 0.55 * Math.cos((i / 6) * Math.PI * 2), z: r * 0.55 * Math.sin((i / 6) * Math.PI * 2), r: r * 0.14 })) : [];
      const parts = [
        gear("Main gear", r, P.teeth, depth, th, bore, P0, [0, -0.375 * p1, 0], { material: "steel" }, lh),
        tube("Hub", r * 0.26, bore, th * 1.6, [0, th * 0.3, 0], P0, { material: "steel" }),
        cyl("Shaft", bore * 0.98, th * 3.4, [0, th * 0.4, 0], P0, { material: "steel", color: "#8d959f" }),
        box("Key", bore * 0.5, th * 1.6, bore * 0.5, [bore * 0.95, th * 0.3, 0], P0, { material: "steel", color: "#5b6169" }),
      ];
      if (P.pair) {
        const r2 = r * (P.teeth2 / P.teeth), p2 = 360 / P.teeth2, cx = r + r2 - depth * 0.93, b2 = r2 * 0.14;
        parts.push(gear("Pinion gear", r2, P.teeth2, depth, th, b2, [cx, 0, 0], [0, 180 - 0.875 * p2, 0], { material: "copper", color: "#c9a24a" }));
        parts.push(tube("Pinion hub", r2 * 0.32, b2, th * 1.6, [cx, th * 0.3, 0], P0, { material: "copper", color: "#c9a24a" }));
        parts.push(cyl("Pinion shaft", b2 * 0.98, th * 3.4, [cx, th * 0.4, 0], P0, { material: "steel", color: "#8d959f" }));
      }
      return { name: P.pair ? "Spur Gear Pair" : "Spur Gear", material: "steel", massKg: +(7.85e-6 * Math.PI * r * r * th * 0.8).toFixed(2), parts };
    },
  },
  {
    id: "spring", title: "Coil spring", keys: ["spring", "coil spring", "coil", "suspension spring", "coilover", "shock absorber", "damper"],
    about: "A helical compression spring with closed ends, optionally on a shock absorber (coilover) with body, rod and mounts.",
    params: { diameter: [60, 5, 400, "coil outer diameter mm"], wire: [6, 0.5, 40, "wire diameter mm"], turns: [8, 3, 30, "active coils"], length: [180, 20, 900, "free length mm"], shock: [false, "mount it on a shock absorber (coilover)"] },
    make(P) {
      const R = (P.diameter - P.wire) / 2, h = P.length, w = P.wire / 2, parts = [
        coil("Spring coil", R, w, P.turns, h - P.wire * 2, P0, P0, { material: "steel", color: P.shock ? "#d8262f" : undefined }),
        tor("Closed end (top)", R, w, [0, h / 2 - P.wire, 0], P0, { material: "steel", color: P.shock ? "#d8262f" : undefined }),
        tor("Closed end (bottom)", R, w, [0, -h / 2 + P.wire, 0], P0, { material: "steel", color: P.shock ? "#d8262f" : undefined }),
      ];
      if (P.shock) {
        parts.push(tube("Top spring seat", R + w * 3, R * 0.45, P.wire * 1.5, [0, h / 2 - P.wire * 0.25 + P.wire * 0.75, 0], P0, { material: "aluminum", color: "#2b2e34" }));
        parts.push(tube("Bottom spring seat", R + w * 3, R * 0.62, P.wire * 1.5, [0, -h / 2 + P.wire * 0.25 - P.wire * 0.75, 0], P0, { material: "aluminum", color: "#2b2e34" }));
        parts.push(cyl("Damper body", R * 0.6, h * 0.75, [0, -h * 0.3, 0], P0, { material: "aluminum", color: "#e0b21a" }));
        parts.push(cyl("Piston rod", R * 0.2, h * 0.6, [0, h * 0.3, 0], P0, { material: "steel", color: "#d9dde3" }));
        parts.push(tube("Top eye mount", R * 0.45, R * 0.2, R * 0.5, [0, h * 0.6 + R * 0.3, 0], [90, 0, 0], { material: "steel" }));
        parts.push(tube("Bottom eye mount", R * 0.45, R * 0.2, R * 0.5, [0, -h * 0.675 - R * 0.35, 0], [90, 0, 0], { material: "steel" }));
      }
      return { name: P.shock ? "Coilover Shock Absorber" : "Compression Spring", material: "steel", massKg: +(7.85e-6 * Math.PI * w * w * 2 * Math.PI * R * (P.turns + 2) + (P.shock ? 1.2 : 0)).toFixed(2), parts };
    },
  },
  {
    id: "bolt", title: "Bolt, nut and washer", keys: ["bolt", "screw", "nut", "hex bolt", "fastener", "washer", "nut and bolt"],
    about: "A hex-head bolt with real helical threads, a washer and a hex nut.",
    params: { diameter: [12, 2, 64, "thread diameter mm (M size)"], length: [60, 5, 400, "shank length mm"] },
    make(P) {
      const d = P.diameter, L = P.length, pitch = d * 0.15, tl = L * 0.7, hh = d * 0.65;
      return { name: "M" + Math.round(d) + " Hex Bolt & Nut", material: "steel", massKg: +(7.85e-6 * Math.PI * (d / 2) ** 2 * L * 1.3).toFixed(3), parts: [
        hex("Hex head", d * 0.92, hh, [0, L / 2 + hh / 2, 0], P0, { material: "steel" }),
        cone("Head chamfer", d * 0.72, d * 0.86, d * 0.08, [0, L / 2 + hh + d * 0.04, 0], P0, { material: "steel" }),
        cyl("Shank", d * 0.46, L, P0, P0, { material: "steel" }),
        cone("Tip chamfer", d * 0.32, d * 0.46, d * 0.12, [0, -L / 2 - d * 0.06, 0], P0, { material: "steel" }),
        coil("Thread", d * 0.46, d * 0.055, tl / pitch, tl, [0, -L / 2 + tl / 2, 0], P0, { material: "steel" }),
        tube("Washer", d * 1.0, d * 0.54, d * 0.16, [0, -L / 2 + tl * 0.62, 0], P0, { material: "steel", color: "#c7ccd3" }),
        hex("Hex nut", d * 0.92, d * 0.8, [0, -L / 2 + tl * 0.62 - d * 0.48, 0], P0, { material: "steel", color: "#8e959e" }),
      ] };
    },
  },
  {
    id: "engine", title: "Car engine", keys: ["engine", "car engine", "motor", "v8", "v6", "inline 4", "inline four", "engine block", "combustion engine", "4 cylinder", "v12"],
    about: "A car engine: block, cylinder head(s), valve covers, intake runners and plenum, exhaust headers, oil pan, belt pulleys, alternator, flywheel. Inline 4/6 or V6/V8/V12.",
    params: { layout: [["v8", "inline4", "inline6", "v6", "v12"], "cylinder layout"], color: ["#c0262d", "valve cover colour hex"] },
    make(P) {
      const V = P.layout.startsWith("v"), n = +P.layout.replace(/\D/g, ""), perBank = V ? n / 2 : n, pitch = 95, len = perBank * pitch + 60, cov = { material: "paint", color: P.color };
      const parts = [
        box("Engine block", len, 300, V ? 380 : 230, [0, 150, 0], P0, { material: "aluminum", color: "#9aa1ab" }),
        box("Oil pan", len * 0.9, 110, V ? 300 : 200, [-10, -50, 0], P0, { material: "aluminum", color: "#5b6169" }),
        cyl("Crank pulley", 85, 40, [len / 2 + 30, 40, 0], [0, 0, 90], { material: "steel" }),
        cyl("Water pump pulley", 60, 30, [len / 2 + 25, 230, 0], [0, 0, 90], { material: "steel" }),
        cyl("Alternator", 70, 120, [len / 2 - 50, 150, V ? 260 : 190], [0, 0, 90], { material: "aluminum" }),
        cyl("Flywheel", 165, 30, [-len / 2 - 15, 90, 0], [0, 0, 90], { material: "steel", color: "#6b737c" }),
        gear("Starter ring gear", 172, 120, 6, 18, 150, [-len / 2 - 15, 90, 0], [0, 0, 90], { material: "steel" }),
      ];
      if (!V) {
        parts.push(box("Cylinder head", len, 130, 230, [0, 365, 0], P0, { material: "aluminum", color: "#b4bac3" }));
        parts.push(box("Valve cover", len - 40, 70, 190, [0, 465, 0], P0, cov));
        parts.push(cyl("Ignition coils", 18, 60, [-(perBank - 1) * pitch / 2, 525, 0], P0, { material: "plastic", color: "#1b1d22", array: { count: perBank, step: [pitch, 0, 0] } }));
        parts.push(rod("Intake runners", [-(perBank - 1) * pitch / 2, 380, 120], [-(perBank - 1) * pitch / 2, 420, 270], 26, { material: "aluminum", array: { count: perBank, step: [pitch, 0, 0] } }));
        parts.push(S("capsule", "Intake plenum", { radius: 55, length: len - 160 }, [0, 425, 285], [0, 0, 90], { material: "aluminum", color: "#2b2e34" }));
        parts.push(rod("Exhaust headers", [-(perBank - 1) * pitch / 2, 360, -120], [-(perBank - 1) * pitch / 2 + 40, 160, -230], 24, { material: "steel", color: "#a87a52", array: { count: perBank, step: [pitch, 0, 0] } }));
        parts.push(rod("Exhaust collector", [-(perBank - 1) * pitch / 2, 160, -235], [(perBank - 1) * pitch / 2 + 60, 160, -235], 34, { material: "steel", color: "#8d6a4a" }));
      } else {
        for (const sgn of [1, -1]) {
          const a = (45 * Math.PI) / 180, cz = sgn * 230, cy = 360, side2 = sgn > 0 ? "right" : "left";
          parts.push(box("Cylinder head (" + side2 + " bank)", len, 120, 210, [0, cy, cz], [sgn * 45, 0, 0], { material: "aluminum", color: "#b4bac3" }));
          parts.push(box("Valve cover (" + side2 + " bank)", len - 40, 70, 170, [0, cy + 85 * Math.cos(a), cz + sgn * 85 * Math.sin(a)], [sgn * 45, 0, 0], cov));
          parts.push(cyl("Coil packs (" + side2 + ")", 16, 50, [-(perBank - 1) * pitch / 2, cy + 140 * Math.cos(a), cz + sgn * 140 * Math.sin(a)], [sgn * 45, 0, 0], { material: "plastic", color: "#1b1d22", array: { count: perBank, step: [pitch, 0, 0] } }));
          parts.push(rod("Exhaust headers (" + side2 + ")", [-(perBank - 1) * pitch / 2, cy - 60, sgn * 280], [-(perBank - 1) * pitch / 2 + 30, 150, sgn * 345], 22, { material: "steel", color: "#a87a52", array: { count: perBank, step: [pitch, 0, 0] } }));
          parts.push(rod("Exhaust collector (" + side2 + ")", [-(perBank - 1) * pitch / 2 - 20, 150, sgn * 350], [(perBank - 1) * pitch / 2 + 70, 150, sgn * 350], 32, { material: "steel", color: "#8d6a4a" }));
        }
        parts.push(box("Intake manifold", len * 0.85, 110, 200, [0, 360, 0], P0, { material: "aluminum", color: "#2b2e34" }));
        parts.push(rod("Intake runners", [-(perBank - 1) * pitch / 2, 420, -80], [-(perBank - 1) * pitch / 2, 420, 80], 24, { material: "aluminum", color: "#9aa1ab", array: { count: perBank, step: [pitch, 0, 0] } }));
        parts.push(S("capsule", "Intake plenum", { radius: 55, length: len * 0.55 }, [0, 470, 0], [0, 0, 90], { material: "aluminum", color: "#2b2e34" }));
        parts.push(cyl("Throttle body", 50, 60, [len * 0.275 + 85, 470, 0], [0, 0, 90], { material: "aluminum" }));
      }
      return { name: (V ? "V" + n : "Inline-" + n) + " Engine", material: "aluminum", massKg: Math.round(25 * n + 60), parts };
    },
  },
  {
    id: "rocket", title: "Rocket (full launch vehicle or model rocket)", keys: ["rocket", "launch vehicle", "falcon", "starship", "saturn v", "saturn", "model rocket", "spaceship", "space rocket", "booster", "missile", "sls", "ariane"],
    about: "A complete rocket: 1 to 3 stages, interstage, payload fairing with ogive nose, engine cluster, optional fins, side boosters, landing legs and grid fins.",
    params: { height: [50000, 300, 120000, "total height mm (real rockets 30000-110000, model rockets 300-2000)"], stages: [2, 1, 3, "stages"], engines: [9, 1, 33, "first-stage engines"], boosters: [0, 0, 4, "strap-on side boosters (0, 2 or 4)"], fins: [0, 0, 6, "fins at the base (0 = none)"], legs: [true, "landing legs and grid fins (reusable booster)"], color: ["#f2f2f4", "body colour hex"], accent: ["#1b1d22", "band colour hex"] },
    make(P) {
      const H = P.height, r = H / (P.fins ? 16 : 19), body = { material: "paint", color: P.color }, band = { material: "paint", color: P.accent };
      const cluster = P.engines > 1, nl = r * (cluster ? 0.6 : 0.9), re = cluster ? Math.min(r * 0.28, (r * 0.95) / Math.sqrt(P.engines) * 0.9) : r * 0.7;
      const Hb = H - nl, fr = P.stages === 1 ? [0.82] : P.stages === 2 ? [0.6, 0.05, 0.19] : [0.48, 0.04, 0.18, 0.04, 0.12];
      const noseH = Hb * (1 - fr.reduce((a, b) => a + b, 0)), parts = [];
      let y = nl;
      fr.forEach((f, i) => { const h = Hb * f, isInter = i % 2 === 1; parts.push(cyl(isInter ? "Interstage " + ((i + 1) / 2) : "Stage " + (i / 2 + 1) + " tank", r, h, [0, y + h / 2, 0], P0, isInter ? band : body)); y += h; });
      const fairingH = noseH * 0.35; parts.push(cyl("Payload fairing", r * 1.02, fairingH, [0, y + fairingH / 2, 0], P0, body)); y += fairingH;
      parts.push(lathe("Nose cone", ogive(r * 1.02, noseH - fairingH), [0, y, 0], P0, body));
      const nz = (name, cnt, rad) => parts.push(lathe(name, nozzleProfile(re * 0.45, re * 0.3, re, nl * 0.85).map(([a, b]) => [a, b + nl * 0.85]), [0, nl * 0.15 - nl * 0.85 + nl * 0.85, 0], P0, { material: "copper", color: "#3b3634", repeat: cnt > 1 || rad ? { count: cnt, radius: rad } : undefined }));
      if (!cluster) nz("Main engine", 1, 0);
      else if (P.engines <= 4) nz("Engines", P.engines, r * 0.45);
      else { nz("Centre engine", 1, 0); nz("Outer engines", P.engines - 1, r * (P.engines > 12 ? 0.72 : 0.6)); }
      parts.push(cyl("Engine thrust plate", r * 0.98, nl * 0.15, [0, nl - nl * 0.075, 0], P0, { material: "steel", color: "#3a3d44" }));
      parts.push(tube("Body band", r * 1.008, r * 0.95, Hb * 0.02, [0, nl + Hb * fr[0] * 0.72, 0], P0, band));
      if (P.fins) { const c = r * 3.2, sp = r * 1.8; parts.push(side("Fins", [[0, 0], [0, c], [sp, c * 0.42], [sp, -c * 0.12]], r * 0.08, r * 0.02, [0, nl, 0], P0, { ...band, repeat: { count: P.fins, radius: r * 0.98 } })); }
      if (P.legs) {
        parts.push(beam("Landing legs (folded)", [r * 1.02, nl + r * 0.1, 0], [r * 1.02, nl + r * 2.6, 0], r * 0.1, r * 0.28, { material: "carbon", repeat: { count: 4, radius: 0 } }));
        parts.push(box("Grid fins", r * 0.45, r * 0.06, r * 0.5, [r * 1.2, nl + Hb * fr[0] - r * 0.35, 0], P0, { material: "titanium", color: "#4a4d54", repeat: { count: 4, radius: 0 } }));
      }
      if (P.boosters) {
        const rb = r * 0.55, hb = Hb * fr[0] * 0.85, R2 = r + rb * 0.96;
        parts.push(cyl("Side boosters", rb, hb, [0, nl + hb / 2, 0], P0, { ...body, repeat: { count: P.boosters, radius: R2 } }));
        parts.push(lathe("Booster nose cones", ogive(rb, rb * 2.4), [0, nl + hb, 0], P0, { ...body, repeat: { count: P.boosters, radius: R2 } }));
        parts.push(lathe("Booster engines", nozzleProfile(rb * 0.3, rb * 0.22, rb * 0.6, nl * 0.85).map(([a, b]) => [a, b + nl * 0.85]), [0, nl * 0.15, 0], P0, { material: "copper", color: "#3b3634", repeat: { count: P.boosters, radius: R2 } }));
        parts.push(box("Booster struts", rb * 0.5, rb * 0.25, rb * 0.25, [0, nl + hb * 0.9, 0], P0, { material: "steel", repeat: { count: P.boosters, radius: r + rb * 0.25 } }));
      }
      return { name: H < 5000 ? "Model Rocket" : P.stages + "-Stage Launch Vehicle", material: "aluminum", massKg: H >= 5000 ? Math.round(550000 * (H / 70000) ** 3) : +(0.12 * (H / 600) ** 3).toFixed(2), parts };
    },
  },
  {
    id: "nozzle", title: "Rocket engine", keys: ["rocket nozzle", "nozzle", "rocket engine", "engine bell", "thruster", "raptor", "merlin", "rs-25", "liquid rocket engine", "combustion chamber"],
    about: "A liquid rocket engine: bell nozzle with cooling bands, combustion chamber, injector, turbopump, propellant lines, gimbal mount and actuators.",
    params: { exitDiameter: [900, 30, 3000, "nozzle exit diameter mm"], vacuum: [false, "long vacuum-optimised bell"] },
    make(P) {
      const re = P.exitDiameter / 2, rt = re * (P.vacuum ? 0.2 : 0.32), rc = rt * 1.7, len = re * (P.vacuum ? 2.6 : 1.7), y0 = rt * 2.2;
      const b = bell(rt, re, len), rAt = (f) => b[Math.round(f * (b.length - 1))][0];
      return { name: P.vacuum ? "Vacuum Rocket Engine" : "Rocket Engine", material: "steel", massKg: Math.round(470 * (P.exitDiameter / 900) ** 3), parts: [
        lathe("Nozzle bell", nozzleProfile(rc, rt, re, len), P0, P0, { material: "copper", color: "#9a6a43" }),
        tor("Nozzle exit ring", re, re * 0.025, [0, -len, 0], P0, { material: "steel" }),
        tor("Cooling band 1", rAt(0.3) * 1.01, re * 0.018, [0, -len * 0.3, 0], P0, { material: "steel" }),
        tor("Cooling band 2", rAt(0.6) * 1.01, re * 0.018, [0, -len * 0.6, 0], P0, { material: "steel" }),
        cyl("Combustion chamber", rc, rt * 2.6, [0, y0 + rt * 1.3, 0], P0, { material: "steel", color: "#c2c7ce" }),
        lathe("Injector dome", [[rc, 0], [rc * 0.9, rc * 0.35], [rc * 0.55, rc * 0.62], [0, rc * 0.7]], [0, y0 + rt * 2.6, 0], P0, { material: "steel" }),
        S("capsule", "Gimbal block", { radius: rt * 0.5, length: rt * 0.4 }, [0, y0 + rt * 2.6 + rc * 0.8, 0], P0, { material: "steel", color: "#6b737c" }),
        cyl("Turbopump", rt * 0.8, rt * 2.2, [rc + rt * 0.95, y0 + rt * 2.6, 0], P0, { material: "steel", color: "#b1b7bf" }),
        tor("Turbine volute", rt * 0.85, rt * 0.3, [rc + rt * 0.95, y0 + rt * 1.6, 0], P0, { material: "steel" }),
        rod("Fuel line", [rc + rt * 0.95, y0 + rt * 1.6, rt * 0.8], [rc * 0.6, y0 + rt * 3.1, rc * 0.5], rt * 0.22, { material: "steel" }),
        rod("Oxidizer line", [rc + rt * 0.95, y0 + rt * 3.6, 0], [rc * 0.2, y0 + rt * 2.6 + rc * 0.6, 0], rt * 0.26, { material: "steel" }),
        rod("Turbine exhaust", [rc + rt * 0.95, y0 + rt * 1.4, 0], [re * 0.75, -len * 0.55, 0], rt * 0.25, { material: "steel", color: "#5b5550" }),
        strut("Gimbal actuators", [-rc * 0.9, y0 + rt * 3.4, -rc * 0.7], [-rc * 1.05, y0 + rt * 0.6, -rc * 0.6], rt * 0.16, { material: "aluminum", color: "#2b2e34", mirror: "z" }),
      ] };
    },
  },
  {
    id: "nosecone", title: "Nose cone", keys: ["nose cone", "nosecone", "nose", "fairing", "payload fairing"],
    about: "A rocket nose cone (ogive, conical, elliptical or von Karman) with shoulder, tip and eye bolt.",
    params: { diameter: [100, 10, 6000, "base diameter mm"], length: [300, 20, 15000, "cone length mm"], shape: [["ogive", "conical", "elliptical", "vonkarman"], "profile shape"], color: ["#f2f2f4", "colour hex"] },
    make(P) {
      const r = P.diameter / 2, h = P.length, n = 26; let prof;
      if (P.shape === "conical") prof = [[r, 0], [r * 0.03, h * 0.985], [0, h]];
      else if (P.shape === "elliptical") prof = Array.from({ length: n + 1 }, (_, i) => { const y = (i / n) * h; return [r * Math.sqrt(Math.max(0, 1 - (y / h) ** 2)), y]; });
      else if (P.shape === "vonkarman") prof = Array.from({ length: n + 1 }, (_, i) => { const x = h - (i / n) * h, th = Math.acos(1 - (2 * x) / h); return [(r / Math.sqrt(Math.PI)) * Math.sqrt(th - Math.sin(2 * th) / 2), h - x]; });
      else prof = ogive(r, h, n);
      return { name: { ogive: "Ogive", conical: "Conical", elliptical: "Elliptical", vonkarman: "Von Kármán" }[P.shape] + " Nose Cone", material: "plastic", massKg: +(0.25 * (P.diameter / 100) ** 2 * (P.length / 300)).toFixed(2), parts: [
        lathe("Nose cone shell", [[0, 0]].concat(prof), P0, P0, { material: "plastic", color: P.color }),
        cyl("Shoulder", r * 0.94, r * 1.2, [0, -r * 0.6, 0], P0, { material: "plastic", color: "#c9ced6" }),
        cyl("Bulkhead", r * 0.94, r * 0.06, [0, -r * 1.23, 0], P0, { material: "plastic", color: "#8f96a3" }),
        tor("Recovery eye bolt", r * 0.12, r * 0.025, [0, -r * 1.42, 0], [90, 0, 0], { material: "steel" }),
        cyl("Eye bolt shank", r * 0.03, r * 0.12, [0, -r * 1.3, 0], P0, { material: "steel" }),
      ] };
    },
  },
  {
    id: "fins", title: "Rocket fin can", keys: ["fin", "fins", "fin can", "rocket fins", "tail fins", "stabilizer"],
    about: "The tail section of a rocket: body tube, swept fins, motor mount tube, centering ring, motor retainer and launch lug.",
    params: { diameter: [100, 10, 3000, "body tube diameter mm"], fins: [4, 2, 8, "number of fins"], color: ["#f2f2f4", "body colour hex"], finColor: ["#1f7ae0", "fin colour hex"] },
    make(P) {
      const r = P.diameter / 2, L = r * 7, c = r * 3.4, sp = r * 1.7, th = Math.max(1.5, r * 0.07);
      return { name: P.fins + "-Fin Rocket Fin Can", material: "plastic", massKg: +(0.4 * (P.diameter / 100) ** 3).toFixed(2), parts: [
        tube("Body tube", r, r * 0.94, L, [0, L / 2, 0], P0, { material: "plastic", color: P.color }),
        side("Fins", [[0, 0], [0, c], [sp, c * 0.4], [sp, -c * 0.1]], th, th * 0.3, [0, r * 0.15, 0], P0, { material: "plastic", color: P.finColor, repeat: { count: P.fins, radius: r * 0.97 } }),
        tube("Motor mount tube", r * 0.52, r * 0.47, L * 0.62, [0, L * 0.29, 0], P0, { material: "plastic", color: "#c79a5b" }),
        tube("Centering ring", r * 0.94, r * 0.52, r * 0.1, [0, L * 0.55, 0], P0, { material: "plastic", color: "#a07c4a" }),
        tube("Motor retainer", r * 0.6, r * 0.47, r * 0.25, [0, -r * 0.05, 0], P0, { material: "aluminum", color: "#d0262f" }),
        tube("Launch lug", r * 0.1, r * 0.07, r * 1.6, [r * 1.06, L * 0.55, 0], P0, { material: "plastic", color: "#e8e8ee" }),
      ] };
    },
  },
  {
    id: "tank", title: "Fuel tank", keys: ["fuel tank", "tank", "propellant tank", "oxidizer tank", "pressure vessel", "gas tank", "lox tank"],
    about: "A propellant tank: cylinder with elliptical domes, stiffener rings and stringers, feed line, valves and a mounting skirt.",
    params: { diameter: [1200, 50, 9000, "tank diameter mm"], length: [3000, 100, 40000, "total tank length mm"] },
    make(P) {
      const r = P.diameter / 2, L = Math.max(P.length, r * 1.6), dome = r * 0.7, cylH = L - dome * 2, prof = [[0, -L / 2]];
      for (let i = 1; i <= 12; i++) { const a = -Math.PI / 2 + (i / 12) * (Math.PI / 2); prof.push([r * Math.cos(a), -cylH / 2 + dome * Math.sin(a)]); }
      for (let i = 0; i <= 12; i++) { const a = (i / 12) * (Math.PI / 2); prof.push([r * Math.cos(a), cylH / 2 + dome * Math.sin(a)]); }
      const nr = Math.max(2, Math.round(cylH / (r * 0.9)));
      return { name: "Propellant Tank", material: "aluminum", massKg: Math.round(2.7e-6 * 2 * Math.PI * r * L * Math.max(2, r * 0.006)), parts: [
        lathe("Tank shell", prof, P0, P0, { material: "aluminum" }),
        tor("Stiffener rings", r * 1.005, r * 0.018, [0, -cylH / 2, 0], P0, { material: "aluminum", color: "#9aa1ab", array: { count: nr + 1, step: [0, cylH / nr, 0] } }),
        box("Stringers", r * 0.02, cylH, r * 0.035, P0, P0, { material: "aluminum", color: "#b4bac3", repeat: { count: 24, radius: r * 1.005 } }),
        tube("Mounting skirt", r * 1.01, r * 0.97, dome * 0.9, [0, -cylH / 2 - dome * 0.45, 0], P0, { material: "aluminum", color: "#8f96a3" }),
        cyl("Top valve body", r * 0.1, r * 0.2, [0, L / 2 + r * 0.08, 0], P0, { material: "steel" }),
        hex("Valve cap", r * 0.13, r * 0.06, [0, L / 2 + r * 0.21, 0], P0, { material: "steel", color: "#d0262f" }),
        rod("Feed line", [r * 0.55, -cylH / 2 - dome * 0.6, 0], [r * 1.12, -cylH / 2 - dome * 0.95, 0], r * 0.07, { material: "steel" }),
        rod("Pressurant line", [r * 1.07, -cylH / 2, 0], [r * 1.07, L / 2 - dome * 0.2, 0], r * 0.035, { material: "steel", color: "#c7a24a" }),
        rod("Pressurant elbow", [r * 1.07, L / 2 - dome * 0.2, 0], [r * 0.5, L / 2 - dome * 0.2 + r * 0.32, 0], r * 0.035, { material: "steel", color: "#c7a24a" }),
      ] };
    },
  },
  {
    id: "satellite", title: "Satellite", keys: ["satellite", "cubesat", "space probe", "probe", "spacecraft", "communications satellite", "voyager", "gps satellite"],
    about: "A satellite: gold-foil bus, two solar array wings with hinges, a high-gain dish, antennas, thrusters and a star tracker. Can be a small CubeSat.",
    params: { size: [1600, 100, 5000, "bus edge length mm (CubeSat 100-340)"], panels: [3, 1, 5, "solar panels per wing"], dish: [true, "high-gain antenna dish"] },
    make(P) {
      const s = P.size, pw = s * 0.95, gap = s * 0.06, parts = [
        box("Spacecraft bus", s, s, s, [0, 0, 0], P0, { material: "gold", color: "#d9a93a" }),
        box("Top deck", s * 1.02, s * 0.04, s * 1.02, [0, s / 2 + s * 0.02, 0], P0, { material: "plastic", color: "#e8e8ee" }),
        box("Bottom deck", s * 1.02, s * 0.04, s * 1.02, [0, -s / 2 - s * 0.02, 0], P0, { material: "plastic", color: "#e8e8ee" }),
        rod("Solar array yokes", [s / 2, 0, 0], [s / 2 + s * 0.45, 0, 0], s * 0.03, { material: "titanium", mirror: "x" }),
        box("Solar panels", pw, s * 0.025, s * 0.9, [s / 2 + s * 0.45 + pw / 2, 0, 0], P0, { material: "glass", color: "#16306a", mirror: "x", array: { count: P.panels, step: [pw + gap, 0, 0] } }),
        box("Panel hinges", gap + s * 0.02, s * 0.03, s * 0.08, [s / 2 + s * 0.45 + pw + gap / 2, 0, s * 0.3], P0, { material: "steel", mirror: "x", array: { count: Math.max(1, P.panels - 1), step: [pw + gap, 0, 0] } }),
        cone("Thrusters", s * 0.035, s * 0.07, s * 0.1, [s * 0.35, -s / 2 - s * 0.09, s * 0.35], P0, { material: "steel", mirror: "xz" }),
        box("Star tracker", s * 0.14, s * 0.2, s * 0.14, [-s * 0.3, s / 2 + s * 0.14, -s * 0.3], P0, { material: "aluminum", color: "#2b2e34" }),
        rod("Whip antennas", [s * 0.4, s / 2, s * 0.4], [s * 0.55, s * 1.1, s * 0.55], s * 0.008, { material: "steel", mirror: "xz" }),
      ];
      if (P.dish) {
        const R = s * 0.55, f = R * 0.7, prof = Array.from({ length: 13 }, (_, i) => { const rr = (i / 12) * R; return [rr, (rr * rr) / (4 * f)]; });
        parts.push(cyl("Dish mast", s * 0.04, s * 0.35, [s * 0.1, s / 2 + s * 0.2, s * 0.1], P0, { material: "titanium" }));
        parts.push(lathe("High-gain dish", prof, [s * 0.1, s / 2 + s * 0.37, s * 0.1], P0, { material: "plastic", color: "#f0f0f2" }));
        parts.push(cyl("Feed horn", s * 0.03, f * 0.95, [s * 0.1, s / 2 + s * 0.37 + f * 0.5, s * 0.1], P0, { material: "aluminum" }));
      }
      return { name: s < 400 ? "CubeSat" : "Communications Satellite", material: "aluminum", massKg: Math.round(3000 * (s / 1600) ** 3 * 10) / 10, parts };
    },
  },
  {
    id: "dish", title: "Satellite dish / radio telescope", keys: ["satellite dish", "dish", "antenna", "radio telescope", "parabolic", "radar", "dish antenna"],
    about: "A parabolic dish antenna on a yoke and pedestal, with feed horn on struts and a rim ring.",
    params: { diameter: [1200, 100, 70000, "dish diameter mm"], tilt: [35, 0, 85, "elevation tilt degrees"] },
    make(P) {
      const R = P.diameter / 2, f = R * 0.8, prof = Array.from({ length: 17 }, (_, i) => { const r = (i / 16) * R; return [r, (r * r) / (4 * f)]; }), rimY = (R * R) / (4 * f);
      const dish = [
        lathe("Parabolic reflector", prof, P0, P0, { material: "plastic", color: "#f0f0f2" }),
        tor("Rim ring", R, R * 0.015, [0, rimY, 0], P0, { material: "aluminum" }),
        lathe("Back structure", [[R * 0.18, -R * 0.12], [R * 0.6, (R * R * 0.36) / (4 * f) - R * 0.02], [R * 0.18, 0]], P0, P0, { material: "aluminum", color: "#8f96a3" }),
        cone("Feed horn", R * 0.04, R * 0.08, R * 0.14, [0, f, 0], [180, 0, 0], { material: "aluminum", color: "#2b2e34" }),
        rod("Feed strut A", [R * 0.95, rimY * 0.95, 0], [0, f + R * 0.05, 0], R * 0.012, { material: "aluminum" }),
        rod("Feed strut B", [-R * 0.475, rimY * 0.95, R * 0.823], [0, f + R * 0.05, 0], R * 0.012, { material: "aluminum" }),
        rod("Feed strut C", [-R * 0.475, rimY * 0.95, -R * 0.823], [0, f + R * 0.05, 0], R * 0.012, { material: "aluminum" }),
      ];
      const pivotY = R * 1.15;
      return { name: P.diameter > 8000 ? "Radio Telescope" : "Satellite Dish", material: "aluminum", massKg: Math.round(8 * (P.diameter / 1200) ** 2.6 * 10) / 10, parts: [
        ...inFrame(dish, [0, pivotY, 0], [0, 0, -(90 - P.tilt)]),
        cone("Pedestal", R * 0.08, R * 0.16, pivotY * 0.85, [0, pivotY * 0.425, 0], P0, { material: "steel", color: "#c9ced6" }),
        cyl("Base plate", R * 0.35, R * 0.04, [0, R * 0.02, 0], P0, { material: "steel", color: "#5b6169" }),
        box("Yoke arm", R * 0.08, R * 0.32, R * 0.06, [0, pivotY - R * 0.04, R * 0.2], P0, { material: "steel", mirror: "z" }),
        cyl("Elevation axle", R * 0.035, R * 0.5, [0, pivotY, 0], [90, 0, 0], { material: "steel" }),
      ] };
    },
  },
  {
    id: "drone", title: "Drone (multicopter)", keys: ["drone", "quadcopter", "quad", "hexacopter", "octocopter", "multicopter", "uav", "fpv"],
    about: "A multirotor drone: carbon frame with top and bottom plates, 4/6/8 arms, brushless motors, propellers, battery, camera, landing skids.",
    params: { arms: [4, 3, 8, "number of arms and motors"], size: [450, 80, 2500, "motor-to-motor diagonal mm"], color: ["#e8541e", "accent colour hex"] },
    make(P) {
      const s = P.size, al = s / 2, n = P.arms, mr = s * 0.055, pr = Math.min(al * Math.sin(Math.PI / n) * 0.95, al * 0.75), bodyR = s * 0.17;
      const oct = Array.from({ length: 8 }, (_, i) => [bodyR * Math.cos((i / 8) * Math.PI * 2 + Math.PI / 8), bodyR * Math.sin((i / 8) * Math.PI * 2 + Math.PI / 8)]);
      const blade = []; for (let i = 0; i <= 10; i++) { const u = i / 10, x = -pr + 2 * pr * u, c = pr * 0.13 * (0.35 + Math.sin(Math.PI * u) * 0.65); blade.push([x, c]); }
      for (let i = 10; i >= 0; i--) { const u = i / 10, x = -pr + 2 * pr * u, c = pr * 0.08 * (0.35 + Math.sin(Math.PI * u) * 0.65); blade.push([x, -c]); }
      const a0 = Math.PI / n, fx = Math.cos(a0) * bodyR * 0.95, fz = -Math.sin(a0) * bodyR * 0.95;
      return { name: n === 4 ? "Quadcopter Drone" : n === 6 ? "Hexacopter Drone" : n === 8 ? "Octocopter Drone" : n + "-Rotor Drone", material: "carbon", massKg: +(1.4 * (s / 450) ** 2.5).toFixed(2), parts: [
        plate("Bottom plate", oct, s * 0.008, [], [0, 0, 0], P0, { material: "carbon" }),
        plate("Top plate", oct.map(([x, z]) => [x * 0.85, z * 0.85]), s * 0.007, [], [0, s * 0.075, 0], P0, { material: "carbon" }),
        cyl("Standoffs", s * 0.008, s * 0.075, [0, s * 0.0375, 0], P0, { material: "aluminum", color: P.color, repeat: { count: 4, radius: bodyR * 0.6 } }),
        box("Arms", al - bodyR * 0.3, s * 0.022, s * 0.045, [0, s * 0.015, 0], P0, { material: "carbon", repeat: { count: n, radius: bodyR * 0.3 + (al - bodyR * 0.3) / 2 } }),
        cyl("Motor stators", mr, s * 0.035, [0, s * 0.026 + s * 0.0175, 0], P0, { material: "steel", color: "#2b2e34", repeat: { count: n, radius: al } }),
        cyl("Motor bells", mr * 1.02, s * 0.03, [0, s * 0.061 + s * 0.015, 0], P0, { material: "aluminum", color: P.color, repeat: { count: n, radius: al } }),
        cone("Prop nuts", mr * 0.25, mr * 0.4, s * 0.025, [0, s * 0.091 + s * 0.0125 + s * 0.01, 0], P0, { material: "aluminum", repeat: { count: n, radius: al } }),
        plate("Propellers", blade, s * 0.007, [], [0, s * 0.098, 0], [6, 30, 0], { material: "plastic", color: "#1d1f24", repeat: { count: n, radius: al } }),
        box("Battery", s * 0.2, s * 0.06, s * 0.1, [0, s * 0.075 + s * 0.0035 + s * 0.03, 0], P0, { material: "plastic", color: "#2a3b55" }),
        box("Battery strap", s * 0.03, s * 0.065, s * 0.105, [0, s * 0.112, 0], P0, { material: "rubber", color: P.color }),
        box("Camera", s * 0.06, s * 0.05, s * 0.06, [fx, s * 0.04, fz], [0, (a0 * 180) / Math.PI, 0], { material: "plastic", color: "#1b1d22" }),
        cyl("Camera lens", s * 0.016, s * 0.02, [fx + Math.cos(a0) * s * 0.035, s * 0.04, fz - Math.sin(a0) * s * 0.035], [0, (a0 * 180) / Math.PI, -90], { material: "glass", color: "#203040" }),
        strut("Landing legs", [bodyR * 0.45, 0, bodyR * 0.45], [bodyR * 0.75, -s * 0.13, bodyR * 0.75], s * 0.008, { material: "carbon", mirror: "xz" }),
        strut("Landing skids", [-bodyR * 0.95, -s * 0.13, bodyR * 0.75], [bodyR * 0.95, -s * 0.13, bodyR * 0.75], s * 0.01, { material: "carbon", mirror: "z" }),
        rod("Antennas", [-bodyR * 0.6, s * 0.078, 0], [-bodyR * 0.95, s * 0.17, s * 0.05], s * 0.004, { material: "plastic", color: P.color, mirror: "z" }),
      ] };
    },
  },
  {
    id: "propeller", title: "Propeller", keys: ["propeller", "drone propeller", "prop", "boat propeller", "airplane propeller", "rotor blade", "fan blade", "fan"],
    about: "A propeller with 2 to 6 twisted blades, hub and spinner. Works for drone props, aircraft and boat propellers, fans.",
    params: { diameter: [250, 30, 4000, "tip-to-tip diameter mm"], blades: [3, 2, 7, "number of blades"], pitch: [18, 0, 45, "blade pitch angle degrees"], color: ["#1d1f24", "blade colour hex"] },
    make(P) {
      const R = P.diameter / 2, hub = R * 0.12, c = R * (P.blades > 4 ? 0.22 : 0.3), out = [];
      for (let i = 0; i <= 14; i++) { const u = i / 14, x = hub * 0.6 + (R - hub * 0.6) * u, h = (c / 2) * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, u * 1.15))) * (1 - u ** 8), sw = c * 0.18 * u * u; out.push([x, sw + h]); }
      for (let i = 14; i >= 0; i--) { const u = i / 14, x = hub * 0.6 + (R - hub * 0.6) * u, h = (c / 2) * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, u * 1.15))) * (1 - u ** 8), sw = c * 0.18 * u * u; out.push([x, sw - h * 0.8]); }
      return { name: P.blades + "-Blade Propeller", material: "plastic", massKg: +(0.02 * (P.diameter / 250) ** 3 * P.blades).toFixed(3), parts: [
        plate("Blades", out, Math.max(1, R * 0.03), [], [0, 0, 0], [P.pitch, 0, 0], { material: "plastic", color: P.color, repeat: { count: P.blades, radius: 0 } }),
        cyl("Hub", hub, R * 0.14, P0, P0, { material: "aluminum" }),
        lathe("Spinner", [[hub, 0], [hub * 0.92, hub * 0.6], [hub * 0.6, hub * 1.15], [0, hub * 1.4]], [0, R * 0.07, 0], P0, { material: "aluminum", color: "#d0d4da" }),
        tube("Mounting bore", hub * 0.42, hub * 0.25, R * 0.145, P0, P0, { material: "steel" }),
      ] };
    },
  },
  {
    id: "rover", title: "Mars rover", keys: ["rover", "mars rover", "moon rover", "lunar rover", "perseverance", "curiosity", "planetary rover", "robot car"],
    about: "A six-wheeled planetary rover: rocker-bogie suspension, metal wheels with grousers, body, camera mast, high-gain antenna, power source (RTG), robotic arm.",
    params: { length: [3000, 300, 6000, "body length mm"], color: ["#f0f0f2", "body colour hex"] },
    make(P) {
      const k = P.length / 3000, s = (v) => v * k, R = s(262), W = s(400), zw = s(1150), zr = s(1000), body = { material: "paint", color: P.color }, susp = { material: "titanium", color: "#9aa1ab" };
      const xs = [s(1100), 0, s(-1100)], pivot = [s(-200), s(880)], bog = [s(500), s(620)], ends = { [s(1100)]: s(470), 0: s(470), [s(-1100)]: s(520) };
      const parts = [
        box("Body (warm electronics box)", s(2000), s(650), s(1500), [0, s(900), 0], P0, body),
        box("Top deck", s(2100), s(40), s(1600), [0, s(1245), 0], P0, { material: "aluminum", color: "#c9ced6" }),
        rod("Differential bar", [s(-200), s(880), -zr], [s(-200), s(880), zr], s(45), susp),
        beam("Rocker arms", [pivot[0], pivot[1], zr], [s(-1100), ends[s(-1100)], zr], s(90), s(70), { ...susp, mirror: "z" }),
        beam("Rocker front link", [pivot[0], pivot[1], zr], [bog[0], bog[1], zr], s(90), s(70), { ...susp, mirror: "z" }),
        beam("Bogie arms (front)", [bog[0], bog[1], zr], [s(1100), ends[s(1100)], zr], s(80), s(60), { ...susp, mirror: "z" }),
        beam("Bogie arms (middle)", [bog[0], bog[1], zr], [0, ends[0], zr], s(80), s(60), { ...susp, mirror: "z" }),
        cyl("Bogie pivots", s(70), s(110), [bog[0], bog[1], zr], [90, 0, 0], { material: "steel", mirror: "z" }),
        cyl("Rocker pivots", s(80), s(120), [pivot[0], pivot[1], zr], [90, 0, 0], { material: "steel", mirror: "z" }),
      ];
      xs.forEach((x, i) => {
        const nm = ["Front", "Middle", "Rear"][i];
        parts.push(rod(nm + " wheel legs", [x, ends[x], zr], [x, R, zr], s(40), { ...susp, mirror: "z" }));
        parts.push(rod(nm + " wheel axles", [x, R, zr - s(10)], [x, R, zw - W * 0.3], s(35), { material: "steel", mirror: "z" }));
        parts.push(...inFrame(roverWheel(nm + " right wheel ", R, W), [x, R, zw], [90, 0, 0]));
        parts.push(...inFrame(roverWheel(nm + " left wheel ", R, W), [x, R, -zw], [-90, 0, 0]));
      });
      parts.push(cyl("Camera mast", s(60), s(800), [s(700), s(1665), s(450)], P0, { material: "aluminum", color: "#c9ced6" }));
      parts.push(box("Mast head", s(200), s(200), s(380), [s(720), s(2165), s(450)], P0, body));
      parts.push(cyl("Navigation cameras", s(40), s(60), [s(840), s(2180), s(450)], [0, 0, 90], { material: "glass", color: "#1b2533", array: { count: 2, step: [0, 0, s(-200)] }, position: [s(840), s(2180), s(550)] }));
      parts.push(cyl("Laser eye", s(55), s(40), [s(840), s(2230), s(450)], [0, 0, 90], { material: "glass", color: "#3a1f4a" }));
      parts.push(cyl("Antenna gimbal", s(50), s(160), [s(-450), s(1345), s(-450)], P0, { material: "steel" }));
      parts.push(...inFrame([lathe("High-gain antenna", Array.from({ length: 9 }, (_, i) => { const r = (i / 8) * s(300); return [r, (r * r) / s(1600)]; }), P0, P0, { material: "plastic", color: "#d9a93a" })], [s(-450), s(1430), s(-450)], [0, 0, 35]));
      parts.push(...inFrame([cyl("RTG power source", s(190), s(620), P0, P0, { material: "steel", color: "#3a3d44" }), box("RTG cooling fins", s(160), s(560), s(14), P0, P0, { material: "aluminum", color: "#5b6169", repeat: { count: 8, radius: s(260) } })], [s(-1250), s(1100), 0], [0, 0, 55]));
      parts.push(strut("Robotic arm (shoulder)", [s(1000), s(800), s(-400)], [s(1450), s(720), s(-400)], s(55), { material: "aluminum", color: "#c9ced6" }));
      parts.push(strut("Robotic arm (forearm)", [s(1450), s(720), s(-400)], [s(1450), s(720), s(350)], s(50), { material: "aluminum", color: "#c9ced6" }));
      parts.push(box("Arm turret (drill and instruments)", s(240), s(240), s(240), [s(1450), s(720), s(470)], P0, { material: "aluminum", color: "#8f96a3" }));
      parts.push(cyl("Coring drill", s(30), s(220), [s(1450), s(550), s(470)], P0, { material: "steel" }));
      return { name: "Mars Rover", material: "aluminum", massKg: Math.round(1025 * k ** 3), parts };
    },
  },
  {
    id: "leg", title: "Landing leg", keys: ["landing leg", "landing gear", "lander leg", "leg", "lander", "landing strut"],
    about: "A lander landing leg: hinge mount, shock-absorbing main strut, two side struts, ball joint and dish-shaped foot pad.",
    params: { length: [2000, 100, 12000, "leg height mm"] },
    make(P) {
      const L = P.length, top = [0, L * 0.92, 0], foot = [L * 0.55, L * 0.08, 0], m = [L * 0.55 * 0.55, L * 0.92 - (L * 0.84) * 0.55, 0];
      return { name: "Landing Leg Assembly", material: "aluminum", massKg: Math.round(60 * (L / 2000) ** 3), parts: [
        box("Mounting plate", L * 0.05, L * 1.0, L * 0.6, [-L * 0.025, L * 0.55, 0], P0, { material: "aluminum", color: "#8f96a3" }),
        box("Hinge block", L * 0.1, L * 0.08, L * 0.12, [L * 0.03, L * 0.92, 0], P0, { material: "steel" }),
        rod("Shock absorber sleeve", top, [L * 0.2, L * 0.62, 0], L * 0.045, { material: "aluminum", color: "#d9a93a" }),
        rod("Main strut", [L * 0.18, L * 0.65, 0], foot, L * 0.03, { material: "titanium" }),
        rod("Side strut A", [0, L * 0.4, L * 0.25], m, L * 0.018, { material: "titanium" }),
        rod("Side strut B", [0, L * 0.4, -L * 0.25], m, L * 0.018, { material: "titanium" }),
        sph("Ball joint", L * 0.04, [foot[0], foot[1] + L * 0.01, 0], { material: "steel" }),
        lathe("Foot pad", [[0, 0], [L * 0.17, L * 0.015], [L * 0.19, L * 0.05], [L * 0.17, L * 0.06], [0, L * 0.045]], [foot[0], 0, 0], P0, { material: "aluminum", color: "#c9ced6" }),
        rod("Contact probe", [foot[0] + L * 0.15, L * 0.02, 0], [foot[0] + L * 0.22, -L * 0.12, 0], L * 0.006, { material: "steel" }),
      ] };
    },
  },
  {
    id: "jet", title: "Jet engine (turbofan)", keys: ["jet engine", "turbofan", "turbine", "jet", "turbojet", "airplane engine", "aircraft engine", "gas turbine"],
    about: "A turbofan jet engine: nacelle, fan blades and spinner, outlet guide vanes, core cowl, exhaust cone and wing pylon.",
    params: { fanDiameter: [2000, 100, 3500, "fan diameter mm"], blades: [22, 8, 40, "fan blades"] },
    make(P) {
      const R = P.fanDiameter / 2, L = R * 3.4, fanY = L * 0.32;
      const blade = []; for (let i = 0; i <= 10; i++) { const u = i / 10, x = R * 0.3 + R * 0.66 * u, c = R * 0.17 * (0.7 + 0.3 * u); blade.push([x, c * 0.5 + R * 0.04 * u]); }
      for (let i = 10; i >= 0; i--) { const u = i / 10, x = R * 0.3 + R * 0.66 * u, c = R * 0.17 * (0.7 + 0.3 * u); blade.push([x, -c * 0.5 + R * 0.04 * u]); }
      const parts = [
        lathe("Nacelle", [[R * 1.0, L * 0.42], [R * 1.12, L * 0.38], [R * 1.16, L * 0.25], [R * 1.12, 0], [R * 0.95, -L * 0.2]], P0, P0, { material: "paint", color: "#e8e8ee" }),
        tor("Intake lip", R * 1.05, R * 0.06, [0, L * 0.41, 0], P0, { material: "aluminum", color: "#cfd3da" }),
        plate("Fan blades", blade, R * 0.025, [], [0, fanY, 0], [32, 0, 0], { material: "titanium", color: "#9aa1ab", repeat: { count: P.blades, radius: 0 } }),
        cyl("Fan disk", R * 0.3, R * 0.14, [0, fanY, 0], P0, { material: "titanium" }),
        lathe("Spinner", [[R * 0.3, 0], [R * 0.25, R * 0.25], [R * 0.12, R * 0.48], [0, R * 0.55]], [0, fanY + R * 0.07, 0], P0, { material: "paint", color: "#e8e8ee" }),
        box("Outlet guide vanes", R * 0.5, R * 0.18, R * 0.03, [0, L * 0.18, 0], P0, { material: "aluminum", repeat: { count: 14, radius: R * 0.78 } }),
        lathe("Core cowl", [[R * 0.56, L * 0.25], [R * 0.6, L * 0.05], [R * 0.52, -L * 0.3], [R * 0.42, -L * 0.42]], P0, P0, { material: "aluminum", color: "#b4bac3" }),
        lathe("Exhaust cone", [[R * 0.3, -L * 0.4], [R * 0.24, -L * 0.48], [R * 0.08, -L * 0.58], [0, -L * 0.6]], P0, P0, { material: "steel", color: "#7a6a5a" }),
        side("Pylon", [[-R * 1.12, L * 0.3], [-R * 1.12, -L * 0.2], [-R * 1.75, -L * 0.1], [-R * 1.75, L * 0.15]], R * 0.14, R * 0.03, P0, P0, { material: "paint", color: "#e8e8ee" }),
      ];
      return { name: "Turbofan Jet Engine", material: "titanium", assemblyRotation: [0, 0, -90], massKg: Math.round(3600 * (P.fanDiameter / 2000) ** 3), parts };
    },
  },
  {
    id: "robotarm", title: "Robot arm", keys: ["robot arm", "robotic arm", "robot", "manipulator", "industrial robot", "arm", "gripper", "claw", "robot claw"],
    about: "A 6-axis industrial robot arm in a working pose: base, turntable, shoulder, upper arm, elbow, forearm, wrist and a two-finger gripper.",
    params: { reach: [900, 100, 4000, "maximum reach mm"], color: ["#f28c1b", "paint colour hex"] },
    make(P) {
      const r = P.reach, paint = { material: "paint", color: P.color }, dark = { material: "aluminum", color: "#2b2e34" };
      const sh = [0, r * 0.26, 0], a1 = (62 * Math.PI) / 180, el = [r * 0.45 * Math.cos(a1), sh[1] + r * 0.45 * Math.sin(a1), 0];
      const a2 = (-28 * Math.PI) / 180, wr = [el[0] + r * 0.42 * Math.cos(a2), el[1] + r * 0.42 * Math.sin(a2), 0], tip = [wr[0] + r * 0.08, wr[1] - r * 0.06, 0];
      return { name: "6-Axis Robot Arm", material: "aluminum", massKg: Math.round(120 * (r / 900) ** 3), parts: [
        cyl("Base", r * 0.17, r * 0.05, [0, r * 0.025, 0], P0, dark),
        cyl("Turntable", r * 0.13, r * 0.12, [0, r * 0.11, 0], P0, paint),
        box("Shoulder housing", r * 0.18, r * 0.12, r * 0.2, [0, r * 0.21, 0], P0, paint),
        cyl("Shoulder joint", r * 0.085, r * 0.26, sh, [90, 0, 0], dark),
        beam("Upper arm", sh, el, r * 0.11, r * 0.13, paint),
        cyl("Elbow joint", r * 0.07, r * 0.2, el, [90, 0, 0], dark),
        cyl("Elbow motor", r * 0.05, r * 0.1, [el[0], el[1], r * 0.15], [90, 0, 0], { material: "aluminum", color: "#9aa1ab" }),
        beam("Forearm", el, wr, r * 0.08, r * 0.09, paint),
        cyl("Wrist joint", r * 0.05, r * 0.13, wr, [90, 0, 0], dark),
        beam("Wrist flange", wr, tip, r * 0.06, r * 0.06, dark),
        box("Gripper palm", r * 0.03, r * 0.06, r * 0.14, [tip[0] + r * 0.015, tip[1] - r * 0.03, 0], [0, 0, alignY([tip[0] - wr[0], tip[1] - wr[1], 0])[2]], { material: "aluminum" }),
        beam("Gripper fingers", [tip[0] + r * 0.02, tip[1] - r * 0.05, r * 0.045], [tip[0] + r * 0.06, tip[1] - r * 0.13, r * 0.045], r * 0.02, r * 0.025, { material: "aluminum", color: "#c9ced6", mirror: "z" }),
        rod("Cable loom", [-r * 0.08, r * 0.2, -r * 0.12], [el[0] - r * 0.05, el[1], -r * 0.12], r * 0.012, { material: "rubber", color: "#1d1f24" }),
      ] };
    },
  },
];
function capF(n, r, len, p, rot, o) { return S("capsule", n, { radius: r, length: len }, p, rot, o); }

const byId = Object.fromEntries(TEMPLATES.map((t) => [t.id, t]));
export const templateIds = TEMPLATES.map((t) => t.id);

// keep every parameter inside its allowed range, falling back to the default
export function cleanParams(t, raw) {
  const out = {}; raw = raw || {};
  for (const [k, spec] of Object.entries(t.params)) {
    const def = spec[0], v = raw[k];
    if (Array.isArray(def)) out[k] = def.includes(v) ? v : def[0];
    else if (typeof def === "boolean") out[k] = typeof v === "boolean" ? v : v === "true" ? true : v === "false" ? false : def;
    else if (typeof def === "number") { const n = Number(v); out[k] = Number.isFinite(n) ? Math.min(spec[2], Math.max(spec[1], n)) : def; if (Number.isInteger(def) && spec[1] >= 0 && spec[2] <= 200) out[k] = Math.round(out[k]); }
    else out[k] = typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : def;
  }
  return out;
}
export function makeFromTemplate(id, rawParams, meta = {}) {
  const t = byId[id]; if (!t) return null;
  const P = cleanParams(t, rawParams), spec = t.make(P);
  spec.parts.forEach((p) => { p.position = p.position || [0, 0, 0]; p.rotation = p.rotation || [0, 0, 0]; if (p.repeat === undefined) delete p.repeat; });
  const first = t.about.split(". ")[0].replace(/\.$/, "") + ".";
  return { assemblyRotation: [0, 0, 0], ...spec, name: meta.name || spec.name, description: meta.description || first, template: id, params: P };
}
// keyword match, used when Gemini is offline
export function pickTemplate(text) {
  const q = " " + String(text || "").toLowerCase().replace(/[^a-z0-9 -]/g, " ") + " ";
  let best = null, score = 0;
  for (const t of TEMPLATES) for (const k of t.keys) if (q.includes(" " + k + " ") || q.includes(" " + k + "s ")) { if (k.length > score) { best = t; score = k.length; } }
  return best ? best.id : null;
}
// short catalog text for the AI
export function catalogText() {
  return TEMPLATES.map((t) => "- " + t.id + ": " + t.about + " Params: " + Object.entries(t.params).map(([k, s]) => k + " (" + (Array.isArray(s[0]) ? s[0].join("|") : typeof s[0] === "boolean" ? "true|false, default " + s[0] : typeof s[0] === "number" ? s[1] + "-" + s[2] + ", default " + s[0] : "hex colour, default " + s[0]) + ": " + s[s.length - 1] + ")").join("; ")).join("\n");
}
