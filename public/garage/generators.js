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
const loft = (n, stations, p, o, smooth) => S("loft", n, smooth === false ? { stations, smooth: false } : { stations }, p, P0, o); // smooth sculpted body: [x, centreY, halfWidth, halfHeight, squareness] sections along X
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
  if (o.stripe) { const c = Math.min(hw * 0.5, (R - rimR) * 0.55); out.push(tor(pre + "sidewall stripe", R - c * 1.05, R * 0.013, [0, hw * 0.985, 0], P0, { material: "plastic", color: o.stripe })); out.push(tor(pre + "inner sidewall stripe", R - c * 1.05, R * 0.013, [0, -hw * 0.985, 0], P0, { material: "plastic", color: o.stripe })); }
  if (o.tread) out.push(box(pre + "tread blocks", R * 0.045, W * 0.84, R * 0.07, P0, P0, { material: "rubber", repeat: { count: o.tread, radius: R } }));
  return out;
}
// a wheel placed on a vehicle: axle along Z, show face pointing outward
const wheelAt = (pre, R, W, x, y, z, o) => inFrame(wheelSet(pre, R, W, o), [x, y, z], [z >= 0 ? 90 : -90, 0, 0]).map((p) => ({ ...p, spin: "wheel" }));
const spinning = (parts, kind) => parts.map((p) => ({ ...p, spin: kind }));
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
    id: "car", title: "Car", keys: ["car", "sports car", "supercar", "sedan", "suv", "pickup", "pickup truck", "vehicle", "automobile", "coupe", "hatchback", "jeep", "lamborghini", "ferrari", "porsche", "tesla", "mustang", "muscle car", "hellcat", "hell cat", "challenger", "charger", "camaro", "corvette", "dodge", "bmw", "audi", "mercedes", "toyota", "honda"],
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
      // smooth sculpted body: rounded cross-sections from nose to tail, narrower at both ends
      const taper = (fx) => 1 - 0.14 * Math.pow(Math.abs(2 * fx), 3), NB = 34, bodySt = [], glassSt = [], roofSt = [];
      for (let i = 0; i <= NB; i++) { const fx = 0.5 - i / NB, top = topAt(fx), e = 3 + 2.4 * (1 - Math.pow(Math.abs(2 * fx), 2)); bodySt.push([fx * L, (top + yb) / 2, W / 2 * taper(fx), Math.max(8, (top - yb) / 2), e]); }
      const ghTop = (fx) => { const g = s.gh; for (let i = 1; i < g.length; i++) { const [a, b2] = [g[i - 1], g[i]]; if (a[0] !== b2[0] && fx <= a[0] && fx >= b2[0]) return (a[1] + (b2[1] - a[1]) * ((a[0] - fx) / (a[0] - b2[0]))) * H; } return g[0][1] * H; };
      const beltY = Math.min(...s.gh.map((g) => g[1])) * H, gx0 = s.gh[0][0], gx1 = s.gh[s.gh.length - 1][0], NG = 22;
      for (let i = 0; i <= NG; i++) { const fx = gx0 + (gx1 - gx0) * (i / NG), top = Math.max(beltY + 6, ghTop(fx)), bot = beltY - 0.06 * H; glassSt.push([fx * L, (top + bot) / 2, W * s.ghW / 2 * taper(fx), (top - bot) / 2, 2.9]);
        const rf = ghTop(fx) / H; if (rf > 0.86) roofSt.push([fx * L, top - 0.012 * H, W * s.ghW / 2 * taper(fx) * 0.8, 0.02 * H, 3]); }
      const archPts = (a2) => { const top = topAt(a2.x / L), clip = (top + yb) / 2 + (top - yb) / 2 * 0.7, al = Math.asin(Math.max(-1, Math.min(1, (yb - a2.y) / a2.r))), N = 18, pts = []; for (let i = 0; i <= N; i++) { const t = al + (Math.PI - 2 * al) * (i / N); pts.push([a2.x + a2.r * Math.cos(t), Math.min(clip, a2.y + a2.r * Math.sin(t))]); } return pts; };
      const parts = [
        loft("Body shell", bodySt, P0, paint, false),
        loft("Glass cabin", glassSt, P0, { material: "glass", color: "#1d2a36" }, false),
        loft("Roof panel", roofSt, P0, paint, false),
        ...arches.map((a2, i) => { const hw = W / 2 * taper(a2.x / L); return side(i ? "Front wheel arches" : "Rear wheel arches", archPts(a2), hw * 0.1 + 3 * k, 0, [0, 0, hw * 0.95 + 1.5 * k], P0, { material: "plastic", color: "#0c0d10", mirror: "z" }); }),
        box("Front splitter", 0.07 * L, 24 * k, W * 0.86, [L / 2 - 0.035 * L, yb + 6 * k, 0], P0, { material: "carbon", color: "#15171c" }),
        box("Side skirts", (xf - xr) - R * 2.5, 60 * k, 26 * k, [(xf + xr) / 2, yb + 26 * k, W * 0.488], P0, { material: "carbon", color: "#15171c", mirror: "z" }),
        box("Door handles", 150 * k, 22 * k, 16 * k, [(s.gh[1][0] - 0.2) * L, beltY - 0.05 * H, W * 0.497], P0, { material: "aluminum", mirror: "z" }),
        box("Door seams", 8 * k, (beltY - yb) * 0.8, 6 * k, [(s.gh[1][0] - 0.03) * L, (beltY + yb) / 2, W * 0.498], P0, { material: "plastic", color: "#0c0d10", mirror: "z" }),
        box("Grille", 40 * k, (s.top[0][1] * H - yb) * 0.55, W * 0.45, [L / 2 - 8 * k, (yb + s.top[0][1] * H) / 2, 0], P0, { material: "plastic", color: "#16181c" }),
        box("Headlights", 90 * k, H * 0.055, W * 0.2, [s.head[0] * L, s.head[1] * H, 0], P0, { material: "plastic", color: "#fff4cf", mirror: "z", position: [s.head[0] * L, s.head[1] * H, W * 0.31] }),
        box("Tail lights", 50 * k, H * 0.05, W * 0.22, [s.tail[0] * L, s.tail[1] * H, W * 0.3], P0, { material: "plastic", color: "#c3121e", mirror: "z" }),
        box("Side mirrors", 90 * k, 55 * k, 120 * k, [s.gh[1][0] * L - 40 * k, topAt(s.gh[1][0] - 0.01) + 10 * k, W * 0.47], P0, { ...paint, mirror: "z" }),
        rod("Front axle", [xf, R, -zw], [xf, R, zw], R * 0.07, { material: "steel" }),
        rod("Rear axle", [xr, R, -zw], [xr, R, zw], R * 0.08, { material: "steel" }),
        ...wheelAt("Front right ", R, Wt, xf, R, zw, { spokes: P.spokes, brake: true }),
        ...wheelAt("Front left ", R, Wt, xf, R, -zw, { spokes: P.spokes, brake: true }),
        ...wheelAt("Rear right ", R, Wt, xr, R, zw, { spokes: P.spokes, brake: true }),
        ...wheelAt("Rear left ", R, Wt, xr, R, -zw, { spokes: P.spokes, brake: true }),
      ];
      parts.find((q) => q.name === "Headlights").position = [s.head[0] * L, s.head[1] * H, W * 0.3 * taper(s.head[0])];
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
    about: "An open-wheel Grand Prix race car with a smooth sculpted body: tapered nose, cockpit with driver, airbox, sidepods, multi-element front and rear wings, painted livery stripes, 4 exposed slick tires on wishbone suspension.",
    params: { length: [5600, 3000, 6000, "overall length mm"], color: ["#e10600", "main paint colour hex"], accent: ["#111318", "livery stripe colour hex"] },
    make(P) {
      const k = P.length / 5600, s = (v) => v * k, paint = { material: "paint", color: P.color }, dark = { material: "carbon", color: "#15171c" }, acc = { material: "paint", color: P.accent }, white = { material: "paint", color: "#f4f5f7" };
      const Rf = s(340), Rr = s(360), Wf = s(300), Wr = s(400), xf = s(1750), xr = s(-1750), zf = s(850), zr = s(800);
      const L = (pts) => pts.map(([x, y, w, h, e]) => [s(x), s(y), s(w), s(h), e]);
      // one smooth tub from the nose tip to the gearbox, the way a real monocoque is shaped
      const tub = [[2800, 235, 45, 40, 2], [2450, 262, 95, 72, 2.2], [1900, 320, 165, 125, 2.5], [1250, 385, 255, 195, 2.8], [600, 420, 335, 235, 3], [-100, 430, 370, 250, 3], [-800, 415, 345, 235, 2.8], [-1500, 385, 265, 195, 2.5], [-2050, 350, 170, 140, 2.2], [-2350, 330, 110, 100, 2]];
      const stripe = (wf, lift) => L(tub.filter((t) => t[0] > 700 || t[0] < -1300).length ? tub.map(([x, y, w, h, e]) => [x, y + h * lift, w * wf, h, e]) : tub);
      const wish = (n, x, yIn, zIn, R, zOut, r) => [rod(n + " (front leg)", [x + s(260), yIn, zIn], [x, R, zOut], r, { ...dark, mirror: "z" }), rod(n + " (rear leg)", [x - s(260), yIn, zIn], [x, R, zOut], r, { ...dark, mirror: "z" })];
      const wo = { spokes: 6, lugs: 1, rimColor: "#d5d9df", rimRatio: 0.58, stripe: "#e8442e", capColor: "#e8442e" };
      return { name: "Grand Prix Race Car", material: "carbon", massKg: Math.round(798 * k ** 3), parts: [
        loft("Monocoque and nose", L(tub), P0, paint),
        loft("Livery stripe", L(tub.map(([x, y, w, h, e]) => [x, y + h * 0.05, w * 0.52, h, e])), P0, acc),
        loft("Centre pinstripe", L(tub.map(([x, y, w, h, e]) => [x, y + h * 0.085, w * 0.2, h, e])), P0, white),
        loft("Sidepods", L([[820, 330, 150, 150, 4], [600, 335, 215, 165, 4], [0, 330, 235, 165, 3.5], [-700, 318, 215, 145, 3], [-1300, 300, 150, 110, 2.6], [-1650, 290, 70, 70, 2.2]]), [0, 0, s(540)], { ...paint, mirror: "z" }),
        box("Radiator inlets", s(30), s(230), s(300), [s(828), s(335), s(545)], P0, { material: "plastic", color: "#0b0c0f", mirror: "z" }),
        loft("Sidepod stripe", L([[600, 335, 222, 40, 3], [0, 330, 242, 40, 3], [-700, 318, 222, 36, 3], [-1300, 300, 156, 30, 2.6]]), [0, s(40), s(540)], { ...white, mirror: "z" }),
        loft("Airbox and engine cover", L([[-130, 800, 95, 105, 2.4], [-330, 790, 125, 135, 2.4], [-800, 690, 150, 150, 2.2], [-1400, 560, 125, 125, 2], [-2000, 440, 70, 70, 2]]), P0, paint),
        box("Airbox intake", s(26), s(130), s(140), [s(-128), s(805), 0], P0, { material: "plastic", color: "#0b0c0f" }),
        loft("Cockpit opening", L([[820, 612, 120, 26, 2.5], [450, 650, 225, 34, 3], [0, 668, 245, 34, 3], [-180, 668, 200, 30, 2.5]]), P0, { material: "plastic", color: "#0b0c0f" }),
        loft("Windscreen", L([[900, 628, 90, 30, 2], [800, 660, 170, 50, 2], [740, 668, 205, 46, 2]]), P0, { material: "glass", color: "#1d2a36" }),
        sph("Driver helmet", s(138), [s(130), s(735), 0], { material: "paint", color: P.accent === "#111318" ? "#f4f5f7" : P.accent }),
        box("Helmet visor", s(40), s(52), s(200), [s(245), s(752), 0], [0, 0, -8], { material: "glass", color: "#101318" }),
        loft("Helmet stripe", L([[30, 742, 34, 140, 2], [130, 742, 34, 141, 2], [230, 742, 34, 140, 2]]), P0, paint),
        loft("Driver shoulders", L([[330, 640, 215, 60, 2.5], [130, 650, 235, 70, 2.5], [-70, 650, 215, 60, 2.5]]), P0, { material: "plastic", color: "#1b1d22" }),
        tor("Steering wheel", s(110), s(14), [s(520), s(650), 0], [0, 0, 78], { material: "plastic", color: "#0b0c0f" }),
        rod("Mirror stalks", [s(640), s(600), s(300)], [s(640), s(690), s(440)], s(12), { ...dark, mirror: "z" }),
        box("Mirrors", s(60), s(70), s(130), [s(640), s(705), s(470)], P0, { ...paint, mirror: "z" }),
        box("Floor", s(2900), s(26), s(1420), [s(-300), s(150), 0], P0, dark),
        box("Rear diffuser", s(520), s(150), s(900), [s(-2180), s(225), 0], [0, 0, 14], dark),
        box("Diffuser strakes", s(480), s(140), s(14), [s(-2190), s(222), s(150)], [0, 0, 14], { ...dark, mirror: "z", array: { count: 3, step: [0, 0, s(130)] } }),
        box("Rain light", s(30), s(80), s(60), [s(-2440), s(330), 0], P0, { material: "plastic", color: "#ff2a2a" }),
        // front wing: two stacked elements each side of the nose, tall endplates
        box("Front wing main plane", s(430), s(26), s(1960), [s(2640), s(105), 0], [0, 0, 3], paint),
        box("Front wing flaps", s(250), s(22), s(780), [s(2470), s(185), s(560)], [0, 0, 16], { ...acc, mirror: "z" }),
        box("Front wing upper flaps", s(170), s(18), s(740), [s(2360), s(262), s(570)], [0, 0, 24], { ...white, mirror: "z" }),
        box("Front wing endplates", s(600), s(300), s(18), [s(2600), s(215), s(985)], P0, { ...paint, mirror: "z" }),
        box("Endplate stripe", s(600), s(60), s(20), [s(2600), s(330), s(985)], P0, { ...white, mirror: "z" }),
        box("Nose pylons", s(150), s(120), s(18), [s(2560), s(170), s(70)], P0, { ...dark, mirror: "z" }),
        // rear wing: three elements between large endplates
        box("Rear wing lower element", s(420), s(34), s(960), [s(-2380), s(820), 0], [0, 0, -4], paint),
        box("Rear wing middle element", s(300), s(28), s(960), [s(-2300), s(905), 0], [0, 0, -14], acc),
        box("Rear wing top flap", s(210), s(24), s(960), [s(-2215), s(985), 0], [0, 0, -26], white),
        box("Rear wing endplates", s(680), s(640), s(18), [s(-2330), s(730), s(490)], P0, { ...paint, mirror: "z" }),
        box("Rear endplate stripe", s(680), s(70), s(20), [s(-2330), s(1000), s(490)], P0, { ...white, mirror: "z" }),
        box("Beam wing", s(230), s(24), s(960), [s(-2360), s(470), 0], [0, 0, -6], dark),
        box("Rear wing pillars", s(70), s(430), s(26), [s(-2330), s(600), s(120)], P0, { ...dark, mirror: "z" }),
        ...wish("Front upper wishbone", xf, s(445), s(190), Rf + s(90), zf - Wf * 0.42, s(13)),
        ...wish("Front lower wishbone", xf, s(240), s(170), Rf - s(110), zf - Wf * 0.42, s(13)),
        rod("Front pushrods", [xf + s(40), s(470), s(170)], [xf, Rf - s(90), zf - Wf * 0.5], s(11), { ...dark, mirror: "z" }),
        rod("Steering arms", [xf + s(330), s(360), s(200)], [xf + s(110), Rf, zf - Wf * 0.42], s(9), { material: "steel", mirror: "z" }),
        ...wish("Rear upper wishbone", xr, s(450), s(170), Rr + s(90), zr - Wr * 0.42, s(14)),
        ...wish("Rear lower wishbone", xr, s(250), s(150), Rr - s(110), zr - Wr * 0.42, s(14)),
        rod("Drive shafts", [xr, Rr, s(140)], [xr, Rr, zr - Wr * 0.4], s(24), { material: "steel", mirror: "z" }),
        rod("Exhaust pipes", [s(-2050), s(430), s(95)], [s(-2420), s(440), s(95)], s(42), { material: "steel", mirror: "z" }),
        ...wheelAt("Front right ", Rf, Wf, xf, Rf, zf, wo), ...wheelAt("Front left ", Rf, Wf, xf, Rf, -zf, wo),
        ...wheelAt("Rear right ", Rr, Wr, xr, Rr, zr, wo), ...wheelAt("Rear left ", Rr, Wr, xr, Rr, -zr, wo),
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
      return { name: "Racing Go-Kart", material: "steel", rider: { pose: "kart", helmet: "moto", seat: [s(-150), s(165), 0], bars: [s(190), s(400), s(115)], feet: [s(560), s(115), s(110)] }, massKg: Math.round(75 * k ** 3), parts: [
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
    id: "fueltank", title: "Fuel tank", keys: ["fuel tank", "propellant tank", "oxidizer tank", "pressure vessel", "gas tank", "lox tank"],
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
        parts.push(...spinning(inFrame(roverWheel(nm + " right wheel ", R, W), [x, R, zw], [90, 0, 0]), "wheel"));
        parts.push(...spinning(inFrame(roverWheel(nm + " left wheel ", R, W), [x, R, -zw], [-90, 0, 0]), "wheel"));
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
    id: "jet", title: "Jet engine (turbofan)", keys: ["jet engine", "turbofan", "turbine", "turbojet", "airplane engine", "aircraft engine", "gas turbine"],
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
      return { name: "6-Axis Robot Arm", material: "aluminum", anchors: { hand: [tip[0] + r * 0.045, tip[1] - r * 0.1, 0] }, massKg: Math.round(120 * (r / 900) ** 3), parts: [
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
  /* ===================== more vehicles ===================== */
  {
    id: "motorcycle", title: "Motorcycle", keys: ["motorcycle", "motorbike", "moter cycle", "motor cycle", "bike", "superbike", "sportbike", "harley", "cruiser", "chopper", "dirt bike", "dirtbike", "ducati", "yamaha", "kawasaki", "ninja", "scooter", "moped", "vespa"],
    about: "A motorcycle: frame, front fork, swingarm and shock, engine, exhaust, fuel tank, seat, handlebars, two wheels with tires and brake discs. Styles: sport (fairing, clip-on bars), cruiser (V-twin, high bars, chrome), dirt (long suspension, knobby tires).",
    params: { style: [["sport", "cruiser", "dirt"], "motorcycle style"], length: [2100, 1200, 2800, "overall length mm"], color: ["#d8262f", "paint colour hex"] },
    make(P) {
      const k = P.length / 2100, s = (v) => v * k, st = P.style, paint = { material: "paint", color: P.color }, dark = { material: "plastic", color: "#17181c" }, chrome = { material: "steel", color: "#dfe3e8" };
      const C = { sport: { Rf: 300, Rr: 300, xf: 700, xr: -720, head: [470, 930], fz: 75 }, cruiser: { Rf: 330, Rr: 320, xf: 840, xr: -760, head: [520, 960], fz: 90 }, dirt: { Rf: 360, Rr: 330, xf: 760, xr: -720, head: [440, 1080], fz: 80 } }[st];
      const Rf = s(C.Rf), Rr = s(C.Rr), xf = s(C.xf), xr = s(C.xr), hx = s(C.head[0]), hy = s(C.head[1]), fz = s(C.fz), wo = { spokes: st === "sport" ? 5 : 0, lugs: 0, brake: true, rimRatio: st === "sport" ? 0.72 : 0.78, tread: st === "dirt" ? 30 : 0, rimColor: st === "cruiser" ? "#dfe3e8" : st === "dirt" ? "#c9ced6" : "#1b1d22" };
      const fender = (n, R, x, y, w, col) => inFrame([tor(n, R * 1.06, w, P0, [0, 145, 0], col, 110)], [x, y, 0], [90, 0, 0]);
      const parts = [
        ...wheelAt("Front ", Rf, s(st === "sport" ? 120 : 110), xf, Rf, 0, { ...wo, caliper: "#d0a020" }),
        ...wheelAt("Rear ", Rr, s(st === "sport" ? 180 : st === "cruiser" ? 170 : 130), xr, Rr, 0, wo),
        rod("Fork tubes", [hx - s(20), hy + s(30), fz], [xf, Rf, fz], s(24), { ...chrome, mirror: "z" }),
        rod("Fork lowers", [xf - (xf - hx) * 0.38, Rf + (hy - Rf) * 0.38, fz], [xf, Rf, fz], s(32), { material: "aluminum", color: "#2b2e34", mirror: "z" }),
        rod("Front axle", [xf, Rf, -fz - s(10)], [xf, Rf, fz + s(10)], s(12), { material: "steel" }),
        rod("Steering head", [hx - s(15), hy + s(30), 0], [hx + s(25), hy - s(90), 0], s(38), { material: "aluminum", color: "#3a3d44" }),
        box("Top triple clamp", s(80), s(28), fz * 2 + s(60), [hx - s(18), hy + s(30), 0], P0, { material: "aluminum" }),
        beam("Frame spars", [hx, hy - s(40), s(80)], [s(-130), s(500), s(100)], s(70), s(40), { material: "aluminum", color: st === "sport" ? "#c9ced6" : "#1b1d22", mirror: "z" }),
        beam("Swingarm", [s(-130), s(480), s(100)], [xr, Rr, s(100)], s(55), s(35), { material: "aluminum", color: st === "cruiser" ? "#1b1d22" : "#c9ced6", mirror: "z" }),
        rod("Rear axle", [xr, Rr, s(-115)], [xr, Rr, s(115)], s(13), { material: "steel" }),
        rod("Rear shock", [s(-120), s(720), 0], [s(-330), s(430), 0], s(26), { material: "steel", color: "#e0b21a" }),
      ];
      if (st === "cruiser") {
        parts.push(box("Crankcase", s(380), s(260), s(260), [s(60), s(400), 0], P0, chrome));
        parts.push(cyl("Front cylinder", s(85), s(280), [s(170), s(640), 0], [0, 0, -30], chrome));
        parts.push(cyl("Rear cylinder", s(85), s(280), [s(-60), s(640), 0], [0, 0, 30], chrome));
        parts.push(tor("Cooling fins", s(88), s(6), [s(170), s(640), 0], [0, 0, -30], { ...chrome, array: { count: 5, step: [s(22) * 0.5, s(22) * 0.866, 0] } }));
        parts.push(rod("Exhaust pipe (upper)", [s(220), s(560), s(140)], [s(-900), s(420), s(170)], s(32), { ...chrome }));
        parts.push(rod("Exhaust pipe (lower)", [s(150), s(330), s(150)], [s(-900), s(330), s(180)], s(32), { ...chrome }));
        parts.push(side("Fuel tank", [[s(-40), s(760)], [s(130), s(860)], [s(400), s(880)], [s(500), s(820)], [s(430), s(740)], [0, s(720)]], s(340), s(60), P0, P0, paint));
        parts.push(side("Seat", [[s(-470), s(700)], [s(-60), s(690)], [s(-40), s(750)], [s(-280), s(770)], [s(-480), s(800)]], s(300), s(40), P0, P0, dark));
        parts.push(rod("Handlebar risers", [hx, hy + s(30), s(60)], [hx - s(40), hy + s(160), s(120)], s(16), { ...chrome, mirror: "z" }));
        parts.push(rod("Handlebar", [hx - s(40), hy + s(160), s(-420)], [hx - s(40), hy + s(160), s(420)], s(16), chrome));
        parts.push(cyl("Grips", s(20), s(130), [hx - s(40), hy + s(160), s(380)], [90, 0, 0], { ...dark, mirror: "z" }));
        parts.push(cyl("Headlight", s(95), s(110), [hx + s(110), hy - s(40), 0], [0, 0, -90], { material: "glass", color: "#fff4cf" }));
        parts.push(...fender("Rear fender", Rr, xr, Rr, s(55), paint), ...fender("Front fender", Rf, xf, Rf, s(45), paint));
      } else {
        parts.push(box("Engine block", s(360), s(300), s(300), [s(60), s(430), 0], P0, { material: "aluminum", color: "#3a3d44" }));
        parts.push(box("Cylinder head", s(260), s(180), s(270), [s(170), s(640), 0], [0, 0, -20], { material: "aluminum", color: "#9aa1ab" }));
        parts.push(cyl("Clutch cover", s(110), s(40), [0, s(380), s(170)], [90, 0, 0], { material: "aluminum", color: "#c9ced6" }));
        parts.push(rod("Header pipe", [s(260), s(560), s(40)], [s(220), s(200), s(60)], s(26), { material: "steel", color: "#a87a52" }));
        parts.push(rod("Link pipe", [s(220), s(200), s(60)], [s(-350), s(300), s(140)], s(28), { material: "steel" }));
        parts.push(rod("Muffler", [s(-330), s(310), s(150)], st === "dirt" ? [s(-760), s(700), s(150)] : [s(-700), s(560), s(150)], s(58), { material: "titanium", color: "#8f96a3" }));
        parts.push(side("Fuel tank", [[s(-60), s(760)], [s(120), s(870)], [s(380), s(890)], [s(470), s(840)], [s(430), s(720)], [0, s(700)]], s(330), s(60), P0, P0, paint));
        parts.push(side("Seat", st === "dirt" ? [[s(-560), s(930)], [s(260), s(900)], [s(260), s(960)], [s(-560), s(990)]] : [[s(-480), s(800)], [s(-60), s(780)], [s(-40), s(830)], [s(-300), s(860)], [s(-480), s(880)]], s(260), s(40), P0, P0, dark));
        parts.push(side("Tail section", [[s(-480), s(770)], [s(-480), s(900)], [s(-800), s(990)], [s(-830), s(940)], [s(-560), s(760)]], s(220), s(40), P0, P0, paint));
        parts.push(box("Tail light", s(30), s(40), s(110), [s(-832), s(960), 0], P0, { material: "plastic", color: "#c3121e" }));
        if (st === "sport") {
          parts.push(side("Front fairing", [[s(380), s(560)], [s(470), s(960)], [s(620), s(1080)], [s(720), s(960)], [s(745), s(700)], [s(600), s(520)]], s(440), s(70), P0, P0, paint));
          parts.push(side("Windscreen", [[s(560), s(1040)], [s(600), s(1180)], [s(650), s(1170)], [s(660), s(1050)]], s(300), s(20), P0, P0, { material: "glass", color: "#2b3a4a" }));
          parts.push(box("Headlights", s(30), s(50), s(110), [s(742), s(830), s(90)], [0, 0, 10], { material: "plastic", color: "#fff4cf", mirror: "z" }));
          parts.push(rod("Clip-on bars", [hx - s(10), hy + s(10), fz + s(20)], [hx - s(50), hy + s(5), s(330)], s(14), { ...dark, mirror: "z" }));
          parts.push(...fender("Front fender", Rf, xf, Rf, s(28), paint));
        } else {
          parts.push(rod("Handlebar", [hx - s(20), hy + s(110), s(-400)], [hx - s(20), hy + s(110), s(400)], s(14), { material: "aluminum" }));
          parts.push(rod("Bar risers", [hx - s(15), hy + s(30), s(40)], [hx - s(20), hy + s(110), s(40)], s(15), { material: "aluminum", mirror: "z" }));
          parts.push(cyl("Grips", s(18), s(120), [hx - s(20), hy + s(110), s(360)], [90, 0, 0], { ...dark, mirror: "z" }));
          parts.push(box("Number plate", s(30), s(220), s(260), [hx + s(70), hy - s(40), 0], [0, 0, -18], { material: "plastic", color: "#f2f2f4" }));
          parts.push(side("Front fender (high)", [[hx - s(120), hy - s(160)], [xf + s(330), hy - s(240)], [xf + s(330), hy - s(200)], [hx - s(120), hy - s(120)]], s(150), s(20), P0, P0, paint));
        }
      }
      const RID = { sport: { seat: [-230, 860], bars: [hx / k - 45, hy / k + 5, 300], feet: [-120, 430, 170] }, cruiser: { seat: [-250, 775], bars: [hx / k - 40, hy / k + 160, 390], feet: [330, 400, 230] }, dirt: { seat: [-120, 990], bars: [hx / k - 20, hy / k + 110, 350], feet: [-60, 520, 175] } }[st];
      const rider = { pose: "sit", helmet: "moto", seat: [s(RID.seat[0]), s(RID.seat[1]), 0], bars: RID.bars.map(s), feet: RID.feet.map(s) };
      return { name: { sport: "Sport Motorcycle", cruiser: "Cruiser Motorcycle", dirt: "Dirt Bike" }[st], material: "aluminum", rider, massKg: Math.round({ sport: 200, cruiser: 300, dirt: 110 }[st] * k ** 3), parts };
    },
  },
  {
    id: "bicycle", title: "Bicycle", keys: ["bicycle", "bicycles", "cycle", "push bike", "road bike", "mountain bike", "mtb", "bmx"],
    about: "A bicycle: diamond frame, fork, two spoked wheels, crankset with chainring, chain, saddle, handlebars. Styles: road (drop bars, thin tires) or mountain (flat bars, knobby tires).",
    params: { style: [["road", "mountain"], "bicycle style"], length: [1750, 1000, 2200, "overall length mm"], color: ["#1f7ae0", "frame colour hex"] },
    make(P) {
      const k = P.length / 1750, s = (v) => v * k, mtb = P.style === "mountain", R = s(mtb ? 360 : 340), t = s(mtb ? 28 : 15), paint = { material: "paint", color: P.color };
      const BB = [0, s(300)], ST = [s(-150), s(800)], HT = [s(560), s(820)], HB = [s(600), s(690)], RA = [s(-420), R], FA = [s(640), R];
      const wheel = (n, x) => inFrame([
        tor(n + "tire", R - t, t, P0, P0, { material: "rubber" }),
        tube(n + "rim", R - t * 1.6, R - t * 1.6 - s(18), s(22), P0, P0, { material: "aluminum", color: "#1b1d22" }),
        box(n + "spokes", R - t * 1.6 - s(40), s(2.4), s(2.4), P0, P0, { material: "steel", repeat: { count: 32, radius: s(22) + (R - t * 1.6 - s(40)) / 2 } }),
        cyl(n + "hub", s(24), s(110), P0, P0, { material: "aluminum" }),
        ...(mtb ? [box(n + "knobs", t * 0.5, t * 1.4, t * 0.7, P0, P0, { material: "rubber", repeat: { count: 44, radius: R - t * 0.25 } })] : []),
      ], [x, R, 0], [90, 0, 0]).map((p) => ({ ...p, spin: "wheel" }));
      const parts = [
        ...wheel("Front ", FA[0]), ...wheel("Rear ", RA[0]),
        rod("Top tube", [ST[0] + s(10), ST[1] - s(30), 0], [HT[0], HT[1] - s(20), 0], s(17), paint),
        rod("Down tube", [BB[0], BB[1], 0], [HB[0], HB[1], 0], s(20), paint),
        rod("Seat tube", [BB[0], BB[1], 0], [ST[0], ST[1], 0], s(17), paint),
        rod("Head tube", [HT[0], HT[1] + s(20), 0], [HB[0], HB[1] - s(10), 0], s(22), paint),
        rod("Chainstays", [BB[0], BB[1], s(30)], [RA[0], RA[1], s(62)], s(11), { ...paint, mirror: "z" }),
        rod("Seatstays", [ST[0] + s(10), ST[1] - s(40), s(25)], [RA[0], RA[1], s(62)], s(10), { ...paint, mirror: "z" }),
        rod("Fork", [HB[0], HB[1], s(45)], [FA[0], FA[1], s(55)], s(14), { ...paint, mirror: "z" }),
        rod("Seatpost", [ST[0], ST[1], 0], [ST[0] - s(25), ST[1] + s(90), 0], s(14), { material: "aluminum" }),
        side("Saddle", [[ST[0] - s(140), ST[1] + s(95)], [ST[0] + s(110), ST[1] + s(95)], [ST[0] + s(130), ST[1] + s(110)], [ST[0] + s(30), ST[1] + s(125)], [ST[0] - s(150), ST[1] + s(122)]], s(140), s(20), P0, P0, { material: "plastic", color: "#17181c" }),
        rod("Stem", [HT[0], HT[1] + s(20), 0], [HT[0] + s(70), HT[1] + s(60), 0], s(15), { material: "aluminum", color: "#2b2e34" }),
        rod("Handlebar", [HT[0] + s(70), HT[1] + s(60), s(mtb ? -370 : -210)], [HT[0] + s(70), HT[1] + s(60), s(mtb ? 370 : 210)], s(13), { material: "aluminum", color: "#2b2e34" }),
        gear("Chainring", s(100), 48, s(7), s(5), s(40), [BB[0], BB[1], s(70)], [90, 0, 0], { material: "aluminum", color: "#c9ced6" }),
        gear("Rear cog", s(45), 18, s(6), s(5), s(15), [RA[0], RA[1], s(70)], [90, 0, 0], { material: "steel" }),
        rod("Chain (top)", [BB[0], BB[1] + s(100), s(70)], [RA[0], RA[1] + s(45), s(70)], s(4), { material: "steel", color: "#55595f" }),
        rod("Chain (bottom)", [BB[0], BB[1] - s(100), s(70)], [RA[0], RA[1] - s(45), s(70)], s(4), { material: "steel", color: "#55595f" }),
        beam("Crank arm (right)", [BB[0], BB[1], s(88)], [BB[0] + s(80), BB[1] - s(155), s(88)], s(22), s(12), { material: "aluminum", color: "#2b2e34" }),
        beam("Crank arm (left)", [BB[0], BB[1], s(-88)], [BB[0] - s(80), BB[1] + s(155), s(-88)], s(22), s(12), { material: "aluminum", color: "#2b2e34" }),
        box("Pedals", s(90), s(20), s(90), [BB[0] + s(80), BB[1] - s(155), s(145)], P0, { material: "plastic", color: "#17181c" }),
        box("Pedal (left)", s(90), s(20), s(90), [BB[0] - s(80), BB[1] + s(155), s(-145)], P0, { material: "plastic", color: "#17181c" }),
      ];
      if (mtb) parts.push(cyl("Grips", s(16), s(110), [HT[0] + s(70), HT[1] + s(60), s(330)], [90, 0, 0], { material: "rubber", mirror: "z" }));
      else parts.push(rod("Drop bars", [HT[0] + s(70), HT[1] + s(60), s(210)], [HT[0] + s(150), HT[1] - s(40), s(210)], s(13), { material: "aluminum", color: "#2b2e34", mirror: "z" }));
      const rider = { pose: "pedal", helmet: "bike", seat: [ST[0] - s(20), ST[1] + s(125), 0], bars: mtb ? [HT[0] + s(70), HT[1] + s(60), s(330)] : [HT[0] + s(130), HT[1] + s(20), s(210)], feet: [BB[0], BB[1], s(130)], crank: s(165) };
      return { name: mtb ? "Mountain Bike" : "Road Bike", material: "aluminum", rider, massKg: +(mtb ? 13 : 8).toFixed(1), parts };
    },
  },
  {
    id: "airplane", title: "Airplane", keys: ["airplane", "aeroplane", "plane", "airliner", "jet", "boeing", "airbus", "747", "737", "a320", "cessna", "propeller plane", "fighter jet", "fighter", "f-16", "f-22", "f-35", "aircraft", "jumbo jet"],
    about: "A complete airplane with landing gear. Styles: airliner (jet engines under swept wings), prop (small high-wing propeller plane like a Cessna), fighter (delta wings, twin tails, canopy).",
    params: { style: [["airliner", "prop", "fighter"], "airplane type"], length: [37600, 4000, 75000, "fuselage length mm (airliner 30000-75000, prop 7000-12000, fighter 14000-20000)"], color: ["#1f5fd0", "tail / stripe colour hex"] },
    make(P) {
      const st = P.style, L = P.length, white = { material: "paint", color: st === "fighter" ? "#8a9099" : "#f2f2f4" }, acc = { material: "paint", color: P.color }, glass = { material: "glass", color: "#1d2a36" };
      const r = L * (st === "airliner" ? 0.053 : st === "prop" ? 0.072 : 0.05), Yc = r * (st === "prop" ? 1.9 : 1.75);
      const prof = st === "fighter" ? [[0, -0.5], [0.55, -0.48], [0.8, -0.4], [1, -0.25], [1, 0.1], [0.8, 0.25], [0.45, 0.4], [0.15, 0.48], [0, 0.5]]
        : [[0, -0.5], [0.15, -0.49], [0.45, -0.45], [0.75, -0.38], [0.95, -0.32], [1, -0.28], [1, 0.36], [0.95, 0.41], [0.8, 0.445], [0.55, 0.473], [0.25, 0.492], [0, 0.5]];
      const fus = inFrame([lathe("Fuselage", prof.map(([a, b]) => [a * r, b * L]), P0, P0, white)], [0, Yc, 0], [0, 0, -90]);
      const parts = [...fus];
      const wheelSm = (n, x, z, R) => inFrame([cyl(n, R, R * 0.7, P0, P0, { material: "rubber" }), cyl(n + " hub", R * 0.5, R * 0.75, P0, P0, { material: "aluminum" })], [x, R, z], [90, 0, 0]);
      if (st === "airliner") {
        const wy = Yc - r * 0.55, span = 0.475 * L;
        parts.push(plate("Wings", [[0.08 * L, 0], [-0.13 * L, 0], [-0.22 * L, span], [-0.17 * L, span]], L * 0.012, [], [0, wy, 0], P0, { ...white, mirror: "z" }));
        parts.push(plate("Winglets", [[-0.165 * L, 0], [-0.22 * L, 0], [-0.235 * L, 0.012 * L], [-0.2 * L, 0.012 * L]], L * 0.004, [], [0, wy + L * 0.03, span - L * 0.006], [90, 0, 0], { ...acc, mirror: "z" }));
        const ez = 0.15 * L, ex = 0.08 * L - 0.3 * L * (0.15 / 0.475) + 0.01 * L, er = L * 0.034;
        parts.push(rod("Engine nacelles", [ex + 0.055 * L, wy - L * 0.045, ez], [ex - 0.055 * L, wy - L * 0.045, ez], er, { ...white, mirror: "z" }));
        parts.push(rod("Fan faces", [ex + 0.0555 * L, wy - L * 0.045, ez], [ex + 0.054 * L, wy - L * 0.045, ez], er * 0.9, { material: "titanium", color: "#3a3d44", mirror: "z" }));
        parts.push(cone("Exhaust cones", 0, er * 0.55, L * 0.02, [ex - 0.065 * L, wy - L * 0.045, ez], [0, 0, 90], { material: "steel", color: "#6b737c", mirror: "z" }));
        parts.push(box("Engine pylons", L * 0.07, L * 0.03, L * 0.006, [ex - 0.01 * L, wy - L * 0.018, ez], P0, { ...white, mirror: "z" }));
        parts.push(side("Tail fin", [[-0.33 * L, Yc + r * 0.7], [-0.47 * L, Yc + r * 0.7], [-0.495 * L, Yc + r + 0.165 * L], [-0.445 * L, Yc + r + 0.165 * L]], L * 0.008, L * 0.002, P0, P0, acc));
        parts.push(plate("Tailplanes", [[-0.38 * L, 0], [-0.475 * L, 0], [-0.5 * L, 0.16 * L], [-0.465 * L, 0.16 * L]], L * 0.007, [], [0, Yc + r * 0.15, 0], P0, { ...white, mirror: "z" }));
        parts.push(box("Cabin windows", 0.66 * L, r * 0.11, r * 0.06, [0.04 * L, Yc + r * 0.28, r * 0.955], P0, { ...glass, mirror: "z" }));
        parts.push(box("Belly stripe", 0.7 * L, r * 0.14, r * 0.06, [0.02 * L, Yc - r * 0.1, r * 0.99], P0, { ...acc, mirror: "z" }));
        parts.push(box("Cockpit windows", 0.025 * L, r * 0.22, r * 1.1, [0.44 * L, Yc + r * 0.42, 0], [0, 0, -35], glass));
        parts.push(rod("Nose gear strut", [0.4 * L, Yc - r * 0.8, 0], [0.4 * L, r * 0.25, 0], r * 0.06, { material: "steel" }), ...wheelSm("Nose gear wheels", 0.4 * L, 0, r * 0.22));
        parts.push(rod("Main gear struts", [-0.06 * L, wy, 0.1 * L], [-0.06 * L, r * 0.32, 0.1 * L], r * 0.09, { material: "steel", mirror: "z" }), ...wheelSm("Main gear R", -0.06 * L, 0.1 * L, r * 0.32), ...wheelSm("Main gear L", -0.06 * L, -0.1 * L, r * 0.32));
      } else if (st === "prop") {
        const wy = Yc + r * 0.95, span = 0.66 * L;
        parts.push(plate("Wings", [[0.13 * L, 0], [-0.06 * L, 0], [-0.05 * L, span], [0.12 * L, span]], L * 0.018, [], [0, wy, 0], P0, { ...white, mirror: "z" }));
        parts.push(rod("Wing struts", [0.02 * L, Yc - r * 0.6, r * 0.9], [0.04 * L, wy, 0.3 * L], r * 0.05, { ...white, mirror: "z" }));
        parts.push(box("Cabin windows", 0.16 * L, r * 0.5, r * 1.9, [0.05 * L, Yc + r * 0.45, 0], P0, glass));
        parts.push(side("Tail fin", [[-0.32 * L, Yc + r * 0.5], [-0.49 * L, Yc + r * 0.5], [-0.5 * L, Yc + r + 0.16 * L], [-0.42 * L, Yc + r + 0.16 * L]], L * 0.012, L * 0.003, P0, P0, acc));
        parts.push(plate("Tailplanes", [[-0.38 * L, 0], [-0.5 * L, 0], [-0.5 * L, 0.2 * L], [-0.42 * L, 0.2 * L]], L * 0.01, [], [0, Yc + r * 0.3, 0], P0, { ...white, mirror: "z" }));
        parts.push(box("Side stripe", 0.75 * L, r * 0.12, r * 0.06, [0, Yc - r * 0.15, r * 0.98], P0, { ...acc, mirror: "z" }));
        parts.push(...spinning(inFrame([
          lathe("Spinner", [[r * 0.32, 0], [r * 0.28, r * 0.25], [r * 0.12, r * 0.45], [0, r * 0.5]], P0, P0, { material: "paint", color: "#f2f2f4" }),
          plate("Propeller blades", [[r * 0.2, -r * 0.09], [0.12 * L, -r * 0.07], [0.125 * L, 0], [0.12 * L, r * 0.06], [r * 0.2, r * 0.1]], r * 0.04, [], [0, r * 0.05, 0], [18, 0, 0], { material: "plastic", color: "#1d1f24", repeat: { count: 2, radius: 0 } }),
        ], [0.5 * L, Yc, 0], [0, 0, -90]), "rotor"));
        parts.push(rod("Nose gear", [0.42 * L, Yc - r * 0.8, 0], [0.42 * L, r * 0.28, 0], r * 0.06, { material: "steel" }), ...wheelSm("Nose wheel", 0.42 * L, 0, r * 0.28));
        parts.push(rod("Main gear legs", [0.06 * L, Yc - r * 0.85, r * 0.4], [0.06 * L, r * 0.3, 0.17 * L], r * 0.06, { material: "steel", mirror: "z" }), ...wheelSm("Main wheel R", 0.06 * L, 0.17 * L, r * 0.3), ...wheelSm("Main wheel L", 0.06 * L, -0.17 * L, r * 0.3));
      } else {
        const wy = Yc - r * 0.1;
        parts.push(plate("Delta wings", [[0.12 * L, 0], [-0.36 * L, 0], [-0.42 * L, 0.33 * L], [-0.31 * L, 0.33 * L]], L * 0.012, [], [0, wy, 0], P0, { ...white, mirror: "z" }));
        parts.push(plate("Tailplanes", [[-0.36 * L, 0], [-0.5 * L, 0], [-0.52 * L, 0.2 * L], [-0.45 * L, 0.2 * L]], L * 0.008, [], [0, wy, r * 0.6], P0, { ...white, mirror: "z" }));
        parts.push(side("Tail fin (right)", [[-0.3 * L, 0], [-0.48 * L, 0], [-0.5 * L, 0.2 * L], [-0.42 * L, 0.2 * L]], L * 0.007, L * 0.002, [0, Yc + r * 0.6, r * 0.75], [-14, 0, 0], acc));
        parts.push(side("Tail fin (left)", [[-0.3 * L, 0], [-0.48 * L, 0], [-0.5 * L, 0.2 * L], [-0.42 * L, 0.2 * L]], L * 0.007, L * 0.002, [0, Yc + r * 0.6, -r * 0.75], [14, 0, 0], acc));
        parts.push(box("Air intakes", 0.28 * L, r * 1.1, r * 0.6, [0.02 * L, Yc - r * 0.15, r * 1.05], P0, { ...white, mirror: "z" }));
        parts.push(box("Intake mouths", L * 0.004, r * 0.9, r * 0.45, [0.161 * L, Yc - r * 0.15, r * 1.05], P0, { material: "plastic", color: "#0e0f12", mirror: "z" }));
        parts.push(S("capsule", "Canopy", { radius: r * 0.55, length: 0.12 * L }, [0.27 * L, Yc + r * 0.75, 0], [0, 0, 90], { material: "glass", color: "#7a6a2a" }));
        parts.push(cone("Engine nozzles", r * 0.42, r * 0.5, L * 0.05, [-0.52 * L, Yc, r * 0.45], [0, 0, 90], { material: "titanium", color: "#5b5550", mirror: "z" }));
        parts.push(rod("Nose gear", [0.3 * L, Yc - r * 0.8, 0], [0.3 * L, r * 0.25, 0], r * 0.07, { material: "steel" }), ...wheelSm("Nose wheel", 0.3 * L, 0, r * 0.25));
        parts.push(rod("Main gear legs", [-0.12 * L, wy, r * 1.4], [-0.12 * L, r * 0.33, r * 1.6], r * 0.08, { material: "steel", mirror: "z" }), ...wheelSm("Main wheel R", -0.12 * L, r * 1.6, r * 0.33), ...wheelSm("Main wheel L", -0.12 * L, -r * 1.6, r * 0.33));
      }
      return { name: { airliner: "Passenger Airliner", prop: "Propeller Plane", fighter: "Fighter Jet" }[st], material: "aluminum", massKg: Math.round({ airliner: 42000, prop: 770, fighter: 9000 }[st] * (L / { airliner: 37600, prop: 8300, fighter: 15000 }[st]) ** 3), parts };
    },
  },
  {
    id: "helicopter", title: "Helicopter", keys: ["helicopter", "chopper helicopter", "heli", "copter", "rescue helicopter", "apache", "black hawk"],
    about: "A helicopter: rounded cabin with glass canopy, landing skids, tail boom, vertical fin, tail rotor, main rotor with 4 blades, engine housing.",
    params: { length: [12000, 2000, 20000, "length including tail mm"], color: ["#d8262f", "paint colour hex"] },
    make(P) {
      const k = P.length / 12000, s = (v) => v * k, paint = { material: "paint", color: P.color }, Yc = s(1500);
      return { name: "Helicopter", material: "aluminum", massKg: Math.round(2500 * k ** 3), parts: [
        S("capsule", "Cabin", { radius: s(1100), length: s(2400) }, [s(900), Yc, 0], [0, 0, 90], paint),
        sph("Glass canopy", s(1000), [s(2100), Yc + s(120), 0], { material: "glass", color: "#1d2a36" }),
        side("Engine housing", [[s(-600), Yc + s(700)], [s(1300), Yc + s(700)], [s(1100), Yc + s(1350)], [s(-300), Yc + s(1300)]], s(1100), s(120), P0, P0, paint),
        cone("Tail boom", s(160), s(480), s(5800), [s(-3300), Yc + s(450), 0], [0, 0, 87], paint),
        side("Tail fin", [[s(-5900), Yc + s(400)], [s(-6500), Yc + s(400)], [s(-6700), Yc + s(1700)], [s(-6250), Yc + s(1700)]], s(80), s(20), P0, P0, paint),
        plate("Horizontal stabilizer", [[s(-5000), s(-800)], [s(-5500), s(-800)], [s(-5500), s(800)], [s(-5000), s(800)]], s(60), [], [0, Yc + s(500), 0], P0, paint),
        ...spinning(inFrame([cyl("Tail rotor hub", s(90), s(160), P0, P0, { material: "steel" }), box("Tail rotor blades", s(1300), s(30), s(160), P0, P0, { material: "carbon", repeat: { count: 2, radius: 0 } })], [s(-6400), Yc + s(1300), s(150)], [90, 0, 0]), "rotor"),
        cyl("Rotor mast", s(110), s(600), [s(600), Yc + s(1600), 0], P0, { material: "steel" }),
        ...spinning(inFrame([cyl("Rotor hub", s(280), s(200), P0, P0, { material: "steel", color: "#3a3d44" }), box("Main rotor blades", s(5600), s(70), s(420), [0, s(50), 0], P0, { material: "carbon", color: "#1b1d22", repeat: { count: 4, radius: s(2850) } })], [s(600), Yc + s(1950), 0]), "rotor"),
        rod("Skid struts (front)", [s(1700), Yc - s(900), s(500)], [s(1800), s(150), s(1150)], s(70), { material: "steel", mirror: "z" }),
        rod("Skid struts (rear)", [s(-100), Yc - s(900), s(500)], [s(-200), s(150), s(1150)], s(70), { material: "steel", mirror: "z" }),
        S("capsule", "Landing skids", { radius: s(70), length: s(3800) }, [s(800), s(150), s(1150)], [0, 0, 90], { material: "steel", mirror: "z" }),
        box("Side door", s(1200), s(1000), s(40), [s(700), Yc - s(50), s(1085)], P0, { material: "glass", color: "#1d2a36", mirror: "z" }),
      ] };
    },
  },
  {
    id: "boat", title: "Boat", keys: ["boat", "speedboat", "speed boat", "ship", "yacht", "sailboat", "sail boat", "motorboat", "jet ski", "dinghy", "sailing"],
    about: "A boat: V-shaped hull, deck, and either speedboat details (windshield, seats, outboard motor) or a sailboat (mast, mainsail, jib, keel, rudder).",
    params: { style: [["speedboat", "sailboat"], "boat type"], length: [7000, 2000, 30000, "hull length mm"], color: ["#1f5fd0", "hull colour hex"] },
    make(P) {
      const L = P.length, B = L * 0.34, sail = P.style === "sailboat", hullC = { material: "paint", color: P.color }, white = { material: "paint", color: "#f2f2f4" };
      const top = (f) => [[0.5 * L, 0], [0.3 * L, 0.45 * B * f], [0, 0.5 * B * f], [-0.5 * L, 0.47 * B * f], [-0.5 * L, -0.47 * B * f], [0, -0.5 * B * f], [0.3 * L, -0.45 * B * f]].map(([x, z]) => [x * (0.8 + 0.2 * f), z]);
      const hH = L * 0.13, y0 = sail ? L * 0.22 : 0, layer = hH / 3;
      const parts = [
        plate("Hull (keel line)", top(0.45), layer, [], [0, y0 + layer * 0.5, 0], P0, hullC),
        plate("Hull (chine)", top(0.78), layer, [], [0, y0 + layer * 1.5, 0], P0, hullC),
        plate("Hull (topsides)", top(1), layer, [], [0, y0 + layer * 2.5, 0], P0, hullC),
        plate("Deck", top(0.97), L * 0.012, [], [0, y0 + hH + L * 0.006, 0], P0, white),
      ];
      if (!sail) {
        parts.push(side("Windshield", [[0.12 * L, y0 + hH], [0.06 * L, y0 + hH + L * 0.09], [0.03 * L, y0 + hH + L * 0.09], [0.08 * L, y0 + hH]], B * 0.75, L * 0.004, P0, P0, { material: "glass", color: "#2b3a4a" }));
        parts.push(box("Console", L * 0.08, L * 0.07, B * 0.3, [0.0 * L, y0 + hH + L * 0.035, B * 0.18], P0, white));
        parts.push(tor("Steering wheel", L * 0.025, L * 0.004, [0.03 * L, y0 + hH + L * 0.08, B * 0.18], [0, 0, 60], { material: "plastic", color: "#17181c" }));
        parts.push(box("Seats", L * 0.07, L * 0.05, B * 0.26, [-0.08 * L, y0 + hH + L * 0.025, B * 0.17], P0, { material: "plastic", color: "#e8e1cf", mirror: "z" }));
        parts.push(box("Rear bench", L * 0.08, L * 0.05, B * 0.8, [-0.36 * L, y0 + hH + L * 0.025, 0], P0, { material: "plastic", color: "#e8e1cf" }));
        parts.push(box("Outboard motor cowl", L * 0.07, L * 0.08, B * 0.18, [-0.53 * L, y0 + hH + L * 0.03, 0], P0, { material: "plastic", color: "#1b1d22" }));
        parts.push(box("Outboard leg", L * 0.03, hH * 1.1, B * 0.06, [-0.53 * L, y0 + hH * 0.4, 0], P0, { material: "aluminum", color: "#2b2e34" }));
        parts.push(...inFrame([plate("Boat propeller", [[0, -L * 0.006], [L * 0.03, -L * 0.012], [L * 0.032, L * 0.01], [0, L * 0.008]], L * 0.003, [], P0, [20, 0, 0], { material: "steel", repeat: { count: 3, radius: 0 } })], [-0.56 * L, y0 + layer * 0.3, 0], [0, 0, 90]));
        parts.push(box("Racing stripe", 0.9 * L, L * 0.012, B * 0.02, [0, y0 + hH * 0.8, B * 0.49], P0, { ...white, mirror: "z" }));
      } else {
        const mh = L * 1.25, mx = 0.1 * L;
        parts.push(side("Keel", [[0.12 * L, y0], [-0.05 * L, y0], [-0.02 * L, 0], [0.06 * L, 0]], B * 0.06, L * 0.005, P0, P0, { material: "steel", color: "#2b2e34" }));
        parts.push(side("Rudder", [[-0.42 * L, y0 + layer], [-0.5 * L, y0 + layer], [-0.49 * L, y0 - L * 0.12], [-0.44 * L, y0 - L * 0.12]], B * 0.04, L * 0.003, P0, P0, { material: "plastic", color: "#1b1d22" }));
        parts.push(box("Cabin", L * 0.3, L * 0.07, B * 0.55, [0.02 * L, y0 + hH + L * 0.035, 0], P0, white));
        parts.push(box("Cabin windows", L * 0.2, L * 0.025, B * 0.56, [0.02 * L, y0 + hH + L * 0.045, 0], P0, { material: "glass", color: "#1d2a36" }));
        parts.push(cyl("Mast", L * 0.012, mh, [mx, y0 + hH + mh / 2, 0], P0, { material: "aluminum" }));
        parts.push(rod("Boom", [mx, y0 + hH + L * 0.12, 0], [-0.38 * L, y0 + hH + L * 0.12, 0], L * 0.009, { material: "aluminum" }));
        parts.push(side("Mainsail", [[mx - L * 0.015, y0 + hH + L * 0.13], [-0.37 * L, y0 + hH + L * 0.13], [mx - L * 0.015, y0 + hH + mh * 0.97]], L * 0.003, 0, P0, P0, { material: "plastic", color: "#f7f5ee" }));
        parts.push(side("Jib", [[mx + L * 0.015, y0 + hH + L * 0.05], [0.47 * L, y0 + hH + L * 0.02], [mx + L * 0.015, y0 + hH + mh * 0.85]], L * 0.003, 0, P0, P0, { material: "plastic", color: P.color }));
        parts.push(rod("Forestay", [0.5 * L, y0 + hH, 0], [mx, y0 + hH + mh * 0.95, 0], L * 0.002, { material: "steel" }));
        parts.push(rod("Shrouds", [mx, y0 + hH, B * 0.45], [mx, y0 + hH + mh * 0.9, 0], L * 0.002, { material: "steel", mirror: "z" }));
      }
      return { name: sail ? "Sailboat" : "Speedboat", material: "plastic", massKg: Math.round((sail ? 3500 : 1600) * (L / 7000) ** 3), parts };
    },
  },
  {
    id: "truck", title: "Truck or bus", keys: ["semi", "semi truck", "18 wheeler", "lorry", "big rig", "tractor trailer", "truck", "bus", "school bus", "coach", "fire truck", "firetruck", "delivery truck"],
    about: "A heavy vehicle. Styles: semi (tractor cab with sleeper, exhaust stacks, fuel tanks, dual rear wheels, optional trailer) or bus (long body, window strips, door).",
    params: { style: [["semi", "bus"], "vehicle type"], trailer: [true, "semi: attach a box trailer"], color: ["#c8102e", "paint colour hex"] },
    make(P) {
      const paint = { material: "paint", color: P.color }, chrome = { material: "steel", color: "#dfe3e8" }, W = 2500, Wt = 300;
      const wheels = [], wo = { spokes: 0, lugs: 10, rimColor: "#c9ced6" };
      if (P.style === "bus") {
        const L = 12000, R = 500, xf = 0.32 * L, xr = -0.24 * L;
        const wz = W / 2 - Wt / 2;
        wheels.push(...wheelAt("Front wheel R ", R, Wt, xf, R, wz, wo), ...wheelAt("Front wheel L ", R, Wt, xf, R, -wz, wo), ...wheelAt("Rear wheel R ", R, Wt, xr, R, wz, wo), ...wheelAt("Rear wheel L ", R, Wt, xr, R, -wz, wo));
        const outline = [[-L / 2, 350]];
        for (const a of [{ x: xr, r: R * 1.12 }, { x: xf, r: R * 1.12 }]) { const al = Math.asin((350 - R) / a.r); for (let i = 0; i <= 14; i++) { const t = Math.PI - al + (al - (Math.PI - al)) * (i / 14); outline.push([a.x + a.r * Math.cos(t), R + a.r * Math.sin(t)]); } }
        outline.push([L / 2, 350], [L / 2, 2900], [L / 2 - 250, 3150], [-L / 2, 3150]);
        return { name: "Bus", material: "paint", massKg: 12000, parts: [
          side("Bus body", outline, W, 80, P0, P0, paint),
          box("Side windows", 0.78 * L, 750, 20, [-0.06 * L, 2300, W / 2], P0, { material: "glass", color: "#1d2a36", mirror: "z", position: [-0.06 * L, 2300, W / 2] }),
          box("Windshield", 30, 1300, W * 0.86, [L / 2, 2200, 0], P0, { material: "glass", color: "#1d2a36" }),
          box("Door", 900, 2100, 30, [0.39 * L, 1450, W / 2], P0, { material: "glass", color: "#28323c" }),
          box("Bumpers", 120, 250, W * 1.02, [L / 2 + 20, 520, 0], P0, { material: "plastic", color: "#17181c", mirror: "x" }),
          box("Headlights", 40, 140, 300, [L / 2 + 10, 900, W * 0.33], P0, { material: "plastic", color: "#fff4cf", mirror: "z" }),
          box("Destination sign", 40, 260, W * 0.6, [L / 2 + 5, 2950, 0], P0, { material: "plastic", color: "#f2a900" }),
          ...wheels,
        ] };
      }
      const L = 6500, R = 520, xf = 2300, xr1 = -1700, xr2 = -2950;
      wheels.push(...wheelAt("Front wheel R ", R, Wt, xf, R, W / 2 - Wt / 2, { spokes: 0, lugs: 10, rimColor: "#dfe3e8" }), ...wheelAt("Front wheel L ", R, Wt, xf, R, -W / 2 + Wt / 2, { spokes: 0, lugs: 10, rimColor: "#dfe3e8" }));
      for (const [n, x] of [["Drive axle 1", xr1], ["Drive axle 2", xr2]]) { wheels.push(...wheelAt(n + " outer R ", R, Wt, x, R, W / 2 - Wt / 2, { spokes: 0, lugs: 10 }), ...wheelAt(n + " outer L ", R, Wt, x, R, -W / 2 + Wt / 2, { spokes: 0, lugs: 10 }), ...inFrame([lathe(n + " inner tires", tireProfile(R * 0.66, R, Wt / 2, Wt * 0.25), P0, P0, { material: "rubber" })], [x, R, W / 2 - Wt * 1.55], [90, 0, 0]), ...inFrame([lathe(n + " inner tires (L)", tireProfile(R * 0.66, R, Wt / 2, Wt * 0.25), P0, P0, { material: "rubber" })], [x, R, -W / 2 + Wt * 1.55], [90, 0, 0])); }
      const parts = [
        side("Cab and sleeper", [[3250, 900], [3250, 1950], [3150, 2050], [2050, 2100], [1950, 3300], [1700, 3450], [-500, 3600], [-600, 3500], [-600, 900]], W * 0.96, 90, P0, P0, paint),
        box("Windshield", 50, 1050, W * 0.84, [2010, 2700, 0], [0, 0, 8], { material: "glass", color: "#1d2a36" }),
        box("Side windows", 900, 700, 20, [1350, 2800, W * 0.48], P0, { material: "glass", color: "#1d2a36", mirror: "z" }),
        box("Grille", 40, 800, W * 0.55, [3255, 1450, 0], P0, chrome),
        box("Bumper", 200, 300, W * 1.02, [3330, 900, 0], P0, chrome),
        box("Headlights", 50, 150, 320, [3260, 1250, W * 0.36], P0, { material: "plastic", color: "#fff4cf", mirror: "z" }),
        box("Chassis rails", 6400, 280, 140, [0, 900, 450], P0, { material: "steel", color: "#2b2e34", mirror: "z" }),
        rod("Fuel tanks", [1400, 900, 1050], [100, 900, 1050], 330, { ...chrome, mirror: "z" }),
        cyl("Exhaust stacks", 85, 2600, [-480, 2700, 1180], P0, { ...chrome, mirror: "z" }),
        cyl("Fifth wheel", 600, 80, [-2300, 1180, 0], P0, { material: "steel", color: "#3a3d44" }),
        box("Sun visor", 300, 60, W * 0.9, [2050, 3330, 0], P0, paint),
        box("Mirrors", 120, 450, 60, [2050, 2700, W / 2 + 200], P0, { ...chrome, mirror: "z" }),
        ...wheels,
      ];
      if (P.trailer) {
        const tx0 = -1200, tl = 13600, tc = tx0 - tl / 2;
        parts.push(box("Box trailer", tl, 2700, W, [tc, 2650, 0], P0, { material: "paint", color: "#e8e8ee" }));
        parts.push(box("Trailer stripe", tl * 0.9, 250, 20, [tc, 2200, W / 2 + 5], P0, { material: "paint", color: P.color, mirror: "z" }));
        parts.push(box("Landing legs", 120, 900, 120, [tx0 - 3500, 750, W * 0.38], P0, { material: "steel", color: "#3a3d44", mirror: "z" }));
        parts.push(box("Trailer chassis", tl * 0.4, 260, W * 0.8, [tx0 - tl * 0.8, 1180, 0], P0, { material: "steel", color: "#2b2e34" }));
        for (const [n, x] of [["Trailer axle 1", tx0 - tl + 2400], ["Trailer axle 2", tx0 - tl + 1100]]) parts.push(...wheelAt(n + " R ", R, Wt * 1.6, x, R, W / 2 - Wt * 0.8, { spokes: 0, lugs: 10 }), ...wheelAt(n + " L ", R, Wt * 1.6, x, R, -W / 2 + Wt * 0.8, { spokes: 0, lugs: 10 }));
      }
      return { name: P.trailer ? "Semi Truck & Trailer" : "Semi Truck", material: "paint", massKg: P.trailer ? 15000 : 8000, parts };
    },
  },
  {
    id: "tank", title: "Tank (armoured vehicle)", keys: ["tank", "army tank", "battle tank", "armored vehicle", "armoured vehicle", "abrams", "tiger tank", "panzer"],
    about: "A tracked armoured tank model: sloped hull, two track units with road wheels, drive sprocket and idler, fenders, turret with long barrel, hatch and antenna.",
    params: { length: [7900, 2000, 10000, "hull length mm"], color: ["#5b6236", "paint colour hex"] },
    make(P) {
      const L = P.length, W = L * 0.46, paint = { material: "paint", color: P.color }, rub = { material: "rubber", color: "#1d1e20" }, tw = W * 0.18, tz = W / 2 - tw / 2, rr = L * 0.06;
      const stadium = []; const x0 = -0.47 * L, x1 = 0.45 * L, rad = L * 0.07, cy = rad;
      for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + (i / 12) * Math.PI; stadium.push([x1 - rad + rad * Math.cos(a), cy + rad * Math.sin(a) * 1.0]); }
      stadium.push([x1 - rad * 1.6, L * 0.135]); stadium.push([x0 + rad * 1.4, L * 0.135]);
      for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 + (i / 12) * Math.PI; stadium.push([x0 + rad + rad * Math.cos(a), cy + rad * Math.sin(a)]); }
      return { name: "Battle Tank (model)", material: "steel", massKg: Math.round(60000 * (L / 7900) ** 3), parts: [
        side("Hull", [[-0.5 * L, L * 0.07], [-0.5 * L, L * 0.2], [0.3 * L, L * 0.21], [0.5 * L, L * 0.15], [0.47 * L, L * 0.09], [0.38 * L, L * 0.06]], W - tw * 2 + 20, L * 0.012, P0, P0, paint),
        side("Tracks", stadium, tw, L * 0.006, [0, 0, tz], P0, { ...rub, mirror: "z" }),
        cyl("Road wheels", rr, tw * 0.25, [-0.33 * L, rr + L * 0.005, W / 2 + tw * 0.1], [90, 0, 0], { material: "steel", color: "#3d4228", mirror: "z", array: { count: 7, step: [0.11 * L, 0, 0] } }),
        gear("Drive sprockets", L * 0.06, 13, L * 0.012, tw * 0.3, L * 0.01, [-0.42 * L, L * 0.075, W / 2 + tw * 0.05], [90, 0, 0], { material: "steel", color: "#2b2e34", mirror: "z" }),
        cyl("Idler wheels", L * 0.055, tw * 0.25, [0.4 * L, L * 0.075, W / 2 + tw * 0.1], [90, 0, 0], { material: "steel", color: "#3d4228", mirror: "z" }),
        box("Fenders", 0.95 * L, L * 0.008, tw * 1.05, [-0.01 * L, L * 0.142, tz], P0, { ...paint, mirror: "z" }),
        box("Side skirts", 0.75 * L, L * 0.05, L * 0.006, [0.02 * L, L * 0.115, W / 2 + tw * 0.25], P0, { ...paint, mirror: "z" }),
        plate("Turret", [[0.22 * L, 0], [0.08 * L, 0.24 * W], [-0.22 * L, 0.27 * W], [-0.32 * L, 0.17 * W], [-0.32 * L, -0.17 * W], [-0.22 * L, -0.27 * W], [0.08 * L, -0.24 * W]], L * 0.1, [], [-0.05 * L, L * 0.26, 0], P0, paint),
        box("Gun mantlet", L * 0.06, L * 0.07, W * 0.2, [0.19 * L, L * 0.26, 0], P0, paint),
        rod("Main gun barrel", [0.2 * L, L * 0.265, 0], [0.86 * L, L * 0.27, 0], L * 0.012, paint),
        rod("Thermal sleeve", [0.4 * L, L * 0.266, 0], [0.6 * L, L * 0.268, 0], L * 0.016, paint),
        cyl("Commander hatch", L * 0.035, L * 0.02, [-0.12 * L, L * 0.32, W * 0.12], P0, paint),
        rod("Antenna", [-0.3 * L, L * 0.31, -W * 0.15], [-0.36 * L, L * 0.55, -W * 0.18], L * 0.002, { material: "steel" }),
        box("Engine deck grilles", 0.2 * L, L * 0.006, W * 0.4, [-0.38 * L, L * 0.205, 0], P0, { material: "steel", color: "#2b2e34" }),
      ] };
    },
  },
  /* ===================== more car parts ===================== */
  {
    id: "turbo", title: "Turbocharger", keys: ["turbo", "turbocharger", "turbo charger", "supercharger", "blower"],
    about: "A turbocharger: compressor housing with inlet and outlet, centre bearing section, cast-iron turbine housing with flange, wastegate actuator and oil lines.",
    params: { size: [60, 30, 150, "compressor inducer diameter mm"] },
    make(P) {
      const k = P.size / 60, s = (v) => v * k, alu = { material: "aluminum", color: "#c9ced6" }, iron = { material: "steel", color: "#5a5550" };
      return { name: "Turbocharger", material: "steel", massKg: +(8 * k ** 3).toFixed(1), parts: [
        cyl("Centre bearing housing", s(32), s(70), P0, [0, 0, 90], { material: "steel", color: "#8d959f" }),
        tor("Compressor volute", s(52), s(26), [s(62), 0, 0], [0, 0, 90], alu),
        cyl("Compressor housing", s(56), s(46), [s(62), 0, 0], [0, 0, 90], alu),
        tube("Compressor inlet", s(36), s(30), s(55), [s(112), 0, 0], [0, 0, 90], alu),
        ...inFrame([plate("Compressor wheel", [[s(8), s(-4)], [s(28), s(-2)], [s(28), s(3)], [s(8), s(5)]], s(10), [], P0, [30, 0, 0], { material: "aluminum", color: "#e1e4e8", repeat: { count: 9, radius: 0 } })], [s(108), 0, 0], [0, 0, -90]),
        rod("Compressor outlet", [s(62), s(40), s(36)], [s(62), s(120), s(52)], s(22), alu),
        tor("Turbine volute", s(54), s(30), [s(-68), 0, 0], [0, 0, 90], iron),
        cyl("Turbine housing", s(58), s(50), [s(-68), 0, 0], [0, 0, 90], iron),
        tube("Turbine outlet", s(40), s(33), s(50), [s(-118), 0, 0], [0, 0, 90], iron),
        box("Exhaust inlet flange", s(70), s(18), s(80), [s(-68), s(-92), 0], P0, iron),
        rod("Exhaust inlet", [s(-68), s(-55), 0], [s(-68), s(-85), 0], s(28), iron),
        cyl("Wastegate actuator", s(28), s(30), [0, s(48), s(-70)], [90, 0, 0], { material: "steel", color: "#c7a24a" }),
        rod("Wastegate rod", [0, s(48), s(-55)], [s(-60), s(20), s(-55)], s(3), { material: "steel" }),
        rod("Oil feed line", [0, s(32), 0], [s(10), s(110), s(-20)], s(5), { material: "steel", color: "#c7a24a" }),
        rod("Oil drain", [0, s(-32), 0], [s(5), s(-110), s(10)], s(9), { material: "steel" }),
      ] };
    },
  },
  {
    id: "steeringwheel", title: "Steering wheel", keys: ["steering wheel", "steering", "wheel steering", "racing wheel", "steering column"],
    about: "A car steering wheel with grip rim, three spokes, airbag hub, buttons, paddle shifters and the steering column.",
    params: { diameter: [370, 200, 500, "rim diameter mm"], color: ["#17181c", "rim colour hex"], accent: ["#d8262f", "stitching / accent colour hex"] },
    make(P) {
      const R = P.diameter / 2, t = R * 0.085, rimR = R - t;
      return { name: "Steering Wheel", material: "plastic", massKg: +(2.5 * (P.diameter / 370) ** 2).toFixed(1), assemblyRotation: [62, 0, 0], parts: [
        tor("Grip rim", rimR, t, P0, P0, { material: "rubber", color: P.color }),
        tor("Top stripe", rimR, t * 1.04, P0, [0, 100, 0], { material: "paint", color: P.accent }, 20),
        cyl("Airbag hub", R * 0.3, R * 0.14, [0, R * 0.04, 0], P0, { material: "plastic", color: "#22242a" }),
        cyl("Badge", R * 0.09, R * 0.02, [0, R * 0.12, 0], P0, { material: "steel", color: "#c9ced6" }),
        box("Side spokes", rimR - R * 0.28, R * 0.06, R * 0.16, [0, 0, 0], P0, { material: "aluminum", color: "#3a3d44", repeat: { count: 2, radius: R * 0.28 + (rimR - R * 0.28) / 2 } }),
        box("Lower spoke", rimR - R * 0.28, R * 0.06, R * 0.14, [0, 0, 0], [0, 90, 0], { material: "aluminum", color: "#3a3d44", position: [0, 0, R * 0.28 + (rimR - R * 0.28) / 2] }),
        box("Control buttons", R * 0.12, R * 0.03, R * 0.07, [R * 0.42, R * 0.04, R * 0.04], P0, { material: "plastic", color: "#5b6169", mirror: "x", array: { count: 2, step: [0, 0, -R * 0.1] } }),
        box("Paddle shifters", R * 0.2, R * 0.02, R * 0.08, [R * 0.55, -R * 0.1, -R * 0.14], P0, { material: "carbon", mirror: "x" }),
        cyl("Steering column", R * 0.1, R * 1.1, [0, -R * 0.6, 0], P0, { material: "plastic", color: "#22242a" }),
      ] };
    },
  },
  {
    id: "crankshaft", title: "Crankshaft", keys: ["crankshaft", "crank shaft", "crank", "camshaft", "cam shaft"],
    about: "An engine crankshaft: main journals, offset rod journals, counterweight webs, front snout with timing gear and the rear flywheel flange.",
    params: { cylinders: [4, 1, 8, "cylinders (inline)"], stroke: [86, 30, 200, "stroke mm"] },
    make(P) {
      const n = P.cylinders, st = P.stroke, k = st / 86, s = (v) => v * k, mj = s(30), rj = s(25), pitch = s(96), len = n * pitch, x0 = -len / 2, parts = [];
      const webPts = (() => { const pts = [], e = st / 2; for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + (i / 12) * Math.PI; pts.push([e + rj * 1.4 * Math.cos(a), rj * 1.4 * Math.sin(a)]); } for (let i = 0; i <= 16; i++) { const a = Math.PI / 2 + 0.25 + (i / 16) * (Math.PI - 0.5); pts.push([st * 0.78 * Math.cos(a), st * 0.78 * Math.sin(a)]); } return pts; })();
      const flat = [1, -1, -1, 1, 1, -1, -1, 1];
      parts.push(cyl("Main journals", mj, s(24), [x0, 0, 0], [0, 0, 90], { material: "steel", color: "#c7ccd3", array: { count: n + 1, step: [pitch, 0, 0] } }));
      for (let i = 0; i < n; i++) {
        const sg = flat[i % 8], cx = x0 + pitch * (i + 0.5), rot = sg > 0 ? [0, 0, 90] : [180, 0, 90];
        parts.push(cyl("Rod journal " + (i + 1), rj, s(30), [cx, sg * st / 2, 0], [0, 0, 90], { material: "steel", color: "#d9dde3" }));
        parts.push(plate("Webs " + (i + 1), webPts, s(16), [], [cx - s(24), 0, 0], rot, { material: "steel", color: "#8d959f" }));
        parts.push(plate("Webs " + (i + 1) + " (b)", webPts, s(16), [], [cx + s(24), 0, 0], rot, { material: "steel", color: "#8d959f" }));
      }
      parts.push(cyl("Front snout", mj * 0.7, s(60), [x0 - s(40), 0, 0], [0, 0, 90], { material: "steel", color: "#c7ccd3" }));
      parts.push(gear("Timing gear", mj * 1.5, 22, s(6), s(16), mj * 0.5, [x0 - s(50), 0, 0], [0, 0, 90], { material: "steel" }));
      parts.push(cyl("Flywheel flange", mj * 2.4, s(18), [x0 + len + s(30), 0, 0], [0, 0, 90], { material: "steel", color: "#8d959f" }));
      parts.push(S("cylinder", "Flange bolts", { radiusTop: s(5), radiusBottom: s(5), height: s(22), sides: 6 }, [0, x0 + len + s(32), 0], P0, { material: "steel", color: "#5b6169", repeat: { count: 6, radius: mj * 1.7 } }));
      parts[parts.length - 1] = { ...parts[parts.length - 1], frame: { position: [0, 0, 0], rotation: [0, 0, 90] }, position: [0, -(x0 + len + s(32)), 0] };
      return { name: n + "-Cylinder Crankshaft", material: "steel", massKg: +(4.5 * n * k ** 3).toFixed(1), parts };
    },
  },
  {
    id: "sparkplug", title: "Spark plug", keys: ["spark plug", "sparkplug", "glow plug"],
    about: "A spark plug: terminal nut, ribbed ceramic insulator, steel hex, sealing gasket, threads, centre and ground electrodes.",
    params: { thread: [14, 8, 18, "thread diameter mm"] },
    make(P) {
      const d = P.thread, k = d / 14, s = (v) => v * k;
      return { name: "Spark Plug", material: "steel", massKg: +(0.05 * k ** 3).toFixed(3), parts: [
        cyl("Terminal nut", s(4.2), s(8), [0, s(78), 0], P0, { material: "steel", color: "#d9dde3" }),
        lathe("Ceramic insulator", [[s(3.5), s(74)], [s(5.2), s(73)], [s(5.5), s(68)], [s(5.2), s(66)], [s(5.6), s(62)], [s(5.2), s(60)], [s(5.7), s(56)], [s(5.4), s(54)], [s(6.2), s(48)], [s(6.6), s(36)], [s(3.6), s(33)]], P0, P0, { material: "plastic", color: "#f3efe6" }),
        hex("Hex", s(9.2), s(12), [0, s(28), 0], P0, { material: "steel", color: "#c7ccd3" }),
        tube("Crush gasket", s(9.5), s(7), s(1.6), [0, s(21.2), 0], P0, { material: "copper" }),
        cyl("Shell", s(6.6), s(19), [0, s(11), 0], P0, { material: "steel", color: "#b4bac3" }),
        coil("Threads", s(6.8), s(0.55), 13, s(18), [0, s(11), 0], P0, { material: "steel", color: "#b4bac3" }),
        lathe("Insulator tip", [[s(4.2), s(2)], [s(2.2), s(-2)], [s(1.2), s(-2.2)]], P0, P0, { material: "plastic", color: "#e8dfcf" }),
        cyl("Centre electrode", s(1.1), s(3), [0, s(-3.3), 0], P0, { material: "copper", color: "#d6b07a" }),
        box("Ground electrode", s(2.6), s(7), s(1.3), [s(5.6), s(-1.8), 0], P0, { material: "steel" }),
        box("Ground electrode tip", s(6.2), s(1.3), s(2.6), [s(3.1), s(-5.4), 0], P0, { material: "steel" }),
      ] };
    },
  },
  {
    id: "exhaust", title: "Exhaust system / muffler", keys: ["exhaust", "muffler", "silencer exhaust", "exhaust pipe", "tailpipe", "catalytic converter", "resonator", "headers"],
    about: "A car cat-back exhaust: catalytic converter, mid-pipe, resonator, rear muffler box and polished dual tips, with hangers.",
    params: { pipe: [63, 35, 120, "pipe diameter mm"], tips: [2, 1, 4, "exhaust tips"] },
    make(P) {
      const r = P.pipe / 2, k = P.pipe / 63, s = (v) => v * k, steel = { material: "steel", color: "#b4bac3" }, chrome = { material: "steel", color: "#e6e9ed" };
      const tz = P.tips === 1 ? [0] : P.tips === 2 ? [-s(80), s(80)] : P.tips === 3 ? [-s(120), 0, s(120)] : [-s(150), -s(55), s(55), s(150)];
      const parts = [
        rod("Downpipe", [s(1200), s(200), 0], [s(950), 0, 0], r, steel),
        S("capsule", "Catalytic converter", { radius: r * 2.1, length: s(260) }, [s(780), 0, 0], [0, 0, 90], { material: "steel", color: "#8d959f" }),
        rod("Mid pipe", [s(620), 0, 0], [s(-150), 0, 0], r, steel),
        S("capsule", "Resonator", { radius: r * 1.6, length: s(320) }, [s(150), 0, 0], [0, 0, 90], steel),
        rod("Over-axle pipe", [s(-150), 0, 0], [s(-450), s(90), 0], r, steel),
        box("Rear muffler", s(420), r * 3.6, s(380), [s(-680), s(90), 0], P0, { material: "steel", color: "#9aa1ab" }),
        rod("Muffler inlet", [s(-450), s(90), 0], [s(-480), s(90), 0], r, steel),
      ];
      tz.forEach((z, i) => { parts.push(rod("Tail pipe " + (i + 1), [s(-880), s(90), z], [s(-1000), s(80), z], r * 0.9, steel)); parts.push(tube("Tip " + (i + 1), r * 1.25, r * 1.1, s(140), [s(-1060), s(80), z], [0, 0, 90], chrome)); });
      parts.push(rod("Hangers", [s(150), r * 1.6, 0], [s(150), s(180), 0], s(5), { material: "rubber", array: { count: 3, step: [s(-400), 0, 0] } }));
      return { name: "Cat-Back Exhaust System", material: "steel", massKg: +(18 * k).toFixed(1), parts };
    },
  },
  {
    id: "radiator", title: "Radiator", keys: ["radiator", "intercooler", "cooling fan", "heat exchanger", "cooler"],
    about: "A car radiator with finned core, side tanks, filler cap, hose necks and an electric cooling fan in a shroud behind it.",
    params: { width: [680, 200, 1200, "core width mm"], fan: [true, "add the cooling fan and shroud"] },
    make(P) {
      const W = P.width, H = W * 0.62, D = W * 0.05, k = W / 680, s = (v) => v * k;
      const parts = [
        box("Radiator core", D, H, W, [0, H / 2 + s(30), 0], P0, { material: "aluminum", color: "#8f96a3" }),
        box("Cooling fins", D * 1.05, H * 0.98, s(1.2), [0, H / 2 + s(30), -W / 2 + s(6)], P0, { material: "aluminum", color: "#c9ced6", array: { count: Math.round(W / s(12)), step: [0, 0, s(12)] } }),
        box("Side tanks", D * 1.6, H * 1.06, s(60), [0, H / 2 + s(30), W / 2 + s(30)], P0, { material: "plastic", color: "#1b1d22", mirror: "z" }),
        cyl("Filler neck", s(22), s(40), [0, H + s(80), W / 2 + s(30)], P0, { material: "aluminum" }),
        cyl("Radiator cap", s(27), s(14), [0, H + s(105), W / 2 + s(30)], P0, { material: "steel", color: "#d0262f" }),
        rod("Upper hose neck", [0, H * 0.85, W / 2 + s(55)], [s(-60), H * 0.85, W / 2 + s(130)], s(19), { material: "aluminum" }),
        rod("Lower hose neck", [0, H * 0.2, -W / 2 - s(55)], [s(-60), H * 0.2, -W / 2 - s(130)], s(19), { material: "aluminum" }),
        box("Mounting feet", D, s(30), s(40), [0, s(15), W * 0.35], P0, { material: "rubber", mirror: "z" }),
      ];
      if (P.fan) {
        const fr = Math.min(H, W) * 0.44;
        parts.push(...inFrame([
          tube("Fan shroud", fr * 1.08, fr * 1.02, D * 1.2, P0, P0, { material: "plastic", color: "#22242a" }),
          plate("Fan blades", [[fr * 0.25, -fr * 0.12], [fr * 0.98, -fr * 0.2], [fr * 0.98, fr * 0.16], [fr * 0.25, fr * 0.12]], s(4), [], P0, [22, 0, 0], { material: "plastic", color: "#2b2e34", repeat: { count: 7, radius: 0 } }),
          cyl("Fan motor", fr * 0.24, D * 2, [0, -D, 0], P0, { material: "steel", color: "#3a3d44" }),
        ], [-D * 1.3, H / 2 + s(30), 0], [0, 0, 90]));
      }
      return { name: "Radiator & Cooling Fan", material: "aluminum", massKg: +(7 * k ** 2).toFixed(1), parts };
    },
  },
  {
    id: "battery", title: "Car battery", keys: ["car battery", "battery", "12v battery", "lead acid battery", "ev battery"],
    about: "A 12 V car battery: case, lid with cell caps, positive and negative terminals with covers, carry handle and label.",
    params: { length: [278, 150, 400, "case length mm"], color: ["#1b1d22", "case colour hex"] },
    make(P) {
      const L = P.length, k = L / 278, s = (v) => v * k, Wd = s(175), H = s(175);
      return { name: "12V Car Battery", material: "plastic", massKg: +(18 * k ** 3).toFixed(1), parts: [
        box("Battery case", L, H, Wd, [0, H / 2, 0], P0, { material: "plastic", color: P.color }),
        box("Lid", L * 1.01, s(18), Wd * 1.01, [0, H + s(9), 0], P0, { material: "plastic", color: "#2b2e34" }),
        box("Label", L * 0.7, H * 0.45, s(2), [0, H * 0.5, Wd / 2 + s(1)], P0, { material: "plastic", color: "#f2b600" }),
        cyl("Cell caps", s(11), s(6), [-L * 0.3, H + s(21), 0], P0, { material: "plastic", color: "#5b6169", array: { count: 6, step: [L * 0.12, 0, 0] } }),
        cone("Positive terminal", s(8.5), s(9.5), s(18), [L * 0.38, H + s(27), Wd * 0.3], P0, { material: "copper", color: "#9a9a9a" }),
        cone("Negative terminal", s(7.5), s(8.5), s(18), [-L * 0.38, H + s(27), Wd * 0.3], P0, { material: "copper", color: "#9a9a9a" }),
        cyl("Positive cover", s(14), s(6), [L * 0.38, H + s(21), Wd * 0.3], P0, { material: "plastic", color: "#d0262f" }),
        cyl("Negative cover", s(14), s(6), [-L * 0.38, H + s(21), Wd * 0.3], P0, { material: "plastic", color: "#1f5fd0" }),
        tor("Carry handle", s(80), s(6), [0, H + s(18), -Wd * 0.25], [90, 180, 0], { material: "plastic", color: "#17181c" }, 180),
      ] };
    },
  },
  {
    id: "gearbox", title: "Gearbox / transmission", keys: ["gearbox", "transmission", "gear box", "manual transmission", "differential", "diff", "clutch"],
    about: "A manual car transmission: bell housing, ribbed main case, tail housing with output flange, shifter with knob, and a cut-away window showing the gear train.",
    params: { size: [600, 250, 1200, "overall length mm"] },
    make(P) {
      const k = P.size / 600, s = (v) => v * k, alu = { material: "aluminum", color: "#b4bac3" };
      return { name: "Manual Transmission", material: "aluminum", massKg: Math.round(45 * k ** 3), parts: [
        ...inFrame([lathe("Bell housing", [[s(70), 0], [s(120), s(30)], [s(165), s(110)], [s(170), s(150)]], P0, P0, alu)], [s(150), 0, 0], [0, 0, -90]),
        box("Main case", s(260), s(200), s(180), [0, 0, 0], P0, alu),
        box("Case ribs", s(8), s(205), s(185), [s(-100), 0, 0], P0, { ...alu, array: { count: 5, step: [s(50), 0, 0] } }),
        cone("Tail housing", s(45), s(80), s(200), [s(-230), 0, 0], [0, 0, 90], alu),
        cyl("Output flange", s(55), s(20), [s(-340), 0, 0], [0, 0, 90], { material: "steel" }),
        S("cylinder", "Flange bolts", { radiusTop: s(5), radiusBottom: s(5), height: s(24), sides: 6 }, [0, 0, 0], P0, { material: "steel", color: "#5b6169", repeat: { count: 4, radius: s(38) }, frame: { position: [s(-352), 0, 0], rotation: [0, 0, 90] } }),
        cyl("Input shaft", s(15), s(80), [s(300), 0, 0], [0, 0, 90], { material: "steel", color: "#d9dde3" }),
        box("Shifter base", s(70), s(30), s(70), [s(-120), s(115), 0], P0, { material: "rubber" }),
        rod("Shift lever", [s(-120), s(125), 0], [s(-140), s(330), 0], s(8), { material: "steel" }),
        sph("Shift knob", s(28), [s(-140), s(345), 0], { material: "plastic", color: "#17181c" }),
        box("Cut-away window", s(200), s(140), s(4), [0, 0, s(91)], P0, { material: "glass", color: "#9fd8ff" }),
        gear("Gear train", s(55), 26, s(7), s(28), s(10), [s(-60), 0, s(60)], [90, 0, 0], { material: "steel", color: "#c7a24a", array: { count: 3, step: [s(62), 0, 0] } }),
      ] };
    },
  },
  /* ===================== fantasy and sci-fi prop weapons (display props, not real weapons) ===================== */
  {
    id: "sword", title: "Sword (prop)", keys: ["sword", "longsword", "katana", "blade", "excalibur", "broadsword", "sabre", "saber", "lightsaber", "light saber", "dagger", "knife"],
    about: "A fantasy/display sword prop: tapered blade with a raised fuller, crossguard (or round tsuba for a katana), wrapped grip and pommel. Styles: longsword, katana, laser (glowing sci-fi blade).",
    params: { style: [["longsword", "katana", "laser"], "sword style"], length: [1000, 200, 1600, "overall length mm"], color: ["#c9ced6", "blade colour hex (laser: glow colour)"] },
    make(P) {
      const L = P.length, k = L / 1000, s = (v) => v * k, st = P.style, grip = st === "katana" ? s(260) : s(190), Lb = L - grip - s(40), w = s(st === "katana" ? 32 : 48);
      const blade = st === "katana" ? (() => { const pts = [], N = 16, xc = (u) => -s(40) * u * u, hw = (u) => (w / 2) * (1 - 0.2 * u); for (let i = 0; i <= N; i++) { const u = (i / N) * 0.93; pts.push([xc(u) + hw(u), u * Lb]); } pts.push([xc(1) - w * 0.15, Lb]); for (let i = N; i >= 0; i--) { const u = (i / N) * 0.97; pts.push([xc(u) - hw(u), u * Lb]); } return pts; })()
        : [[-w / 2, 0], [w / 2, 0], [w * 0.36, Lb * 0.86], [0, Lb], [-w * 0.36, Lb * 0.86]];
      const parts = [];
      if (st === "laser") {
        parts.push(cyl("Energy blade", s(18), Lb, [0, Lb / 2 + s(10), 0], P0, { material: "glass", color: P.color }));
        parts.push(sph("Blade tip", s(18), [0, Lb + s(10), 0], { material: "glass", color: P.color }));
        parts.push(cyl("Emitter", s(24), s(40), [0, s(-5), 0], P0, { material: "steel", color: "#dfe3e8" }));
        parts.push(cyl("Hilt", s(19), grip, [0, -grip / 2 - s(25), 0], P0, { material: "steel", color: "#8d959f" }));
        parts.push(box("Grip ridges", s(42), s(10), s(6), [0, -s(80), 0], P0, { material: "rubber", repeat: { count: 6, radius: 0 }, array: { count: 5, step: [0, -s(22), 0] } }));
        parts.push(box("Activation switch", s(14), s(26), s(10), [s(19), -s(50), 0], P0, { material: "plastic", color: "#d0262f" }));
        parts.push(cyl("Pommel cap", s(22), s(20), [0, -grip - s(32), 0], P0, { material: "steel", color: "#dfe3e8" }));
        return { name: "Laser Sword (prop)", material: "steel", massKg: +(0.8 * k).toFixed(2), parts };
      }
      parts.push(side("Blade", blade, s(6), s(2.4), [0, 0, 0], P0, { material: "steel", color: P.color }));
      if (st !== "katana") parts.push(box("Fuller", s(10), Lb * 0.7, s(6.6), [0, Lb * 0.36, 0], P0, { material: "steel", color: "#8d959f" }));
      if (st === "katana") { parts.push(cyl("Tsuba (guard)", s(42), s(8), [0, -s(4), 0], P0, { material: "steel", color: "#2b2620" })); parts.push(box("Habaki (collar)", w * 1.1, s(30), s(12), [0, s(15), 0], P0, { material: "gold" })); }
      else parts.push(S("capsule", "Crossguard", { radius: s(13), length: s(190) }, [0, -s(12), 0], [0, 0, 90], { material: "steel", color: "#a68a4a" }));
      parts.push(cyl("Grip", s(st === "katana" ? 16 : 15), grip, [0, -grip / 2 - s(20), 0], P0, { material: "rubber", color: st === "katana" ? "#1b1d22" : "#5a3a22" }));
      parts.push(tor("Grip wrap", s(st === "katana" ? 16.5 : 15.5), s(2.5), [0, -s(40), 0], P0, { material: "plastic", color: st === "katana" ? "#e8e1cf" : "#3d2616", array: { count: Math.round(grip / s(24)), step: [0, -s(22), 0] } }));
      if (st === "katana") parts.push(cyl("Kashira (end cap)", s(17), s(14), [0, -grip - s(26), 0], P0, { material: "steel", color: "#2b2620" }));
      else parts.push(sph("Pommel", s(26), [0, -grip - s(40), 0], { material: "steel", color: "#a68a4a" }));
      return { name: st === "katana" ? "Katana (prop)" : "Longsword (prop)", material: "steel", massKg: +(1.3 * k).toFixed(2), parts };
    },
  },
  {
    id: "axe", title: "Battle axe (prop)", keys: ["axe", "battle axe", "battleaxe", "hatchet", "war axe", "viking axe", "hammer", "war hammer", "warhammer", "mace"],
    about: "A fantasy battle axe or war hammer prop: long handle with grip wrap, metal head (single or double blade, or hammer), langets and an end cap.",
    params: { style: [["single", "double", "hammer"], "head type"], length: [900, 300, 1800, "overall length mm"] },
    make(P) {
      const L = P.length, k = L / 900, s = (v) => v * k, top = L * 0.42, head = { material: "steel", color: "#b4bac3" };
      const blade = [[s(20), s(-45)], [s(60), s(-70)], [s(170), s(-130)], [s(185), s(-40)], [s(190), s(40)], [s(170), s(120)], [s(70), s(60)], [s(20), s(45)]];
      const parts = [
        cyl("Handle", s(17), L * 0.92, [0, top - L * 0.46, 0], P0, { material: "plastic", color: "#6b4a2a" }),
        tor("Grip wrap", s(18), s(3), [0, -L * 0.3, 0], P0, { material: "rubber", color: "#2b1d12", array: { count: 9, step: [0, -s(22), 0] } }),
        cyl("End cap", s(22), s(30), [0, top - L * 0.92 - s(10), 0], P0, head),
        box("Langets", s(46), s(160), s(40), [0, top - s(60), 0], P0, head),
      ];
      if (P.style === "hammer") { parts.push(box("Hammer head", s(240), s(110), s(110), [0, top + s(10), 0], P0, head)); parts.push(box("Striking faces", s(20), s(124), s(124), [s(120), top + s(10), 0], P0, { ...head, mirror: "x" })); parts.push(cone("Top spike", 0, s(28), s(90), [0, top + s(110), 0], P0, head)); }
      else {
        parts.push(side("Axe blade", blade, s(16), s(5), [0, top, 0], P0, head));
        if (P.style === "double") parts.push(side("Axe blade (back)", blade.map(([x, y]) => [-x, y]), s(16), s(5), [0, top, 0], P0, head));
        else parts.push(box("Back spike", s(90), s(36), s(30), [-s(60), top, 0], [0, 0, 8], head));
        parts.push(cyl("Socket", s(26), s(120), [0, top, 0], P0, head));
      }
      return { name: P.style === "hammer" ? "War Hammer (prop)" : P.style === "double" ? "Double Battle Axe (prop)" : "Battle Axe (prop)", material: "steel", massKg: +(1.8 * k ** 2).toFixed(1), parts };
    },
  },
  {
    id: "shield", title: "Shield (prop)", keys: ["shield", "round shield", "viking shield", "knight shield", "kite shield", "heater shield", "buckler"],
    about: "A fantasy shield prop: round (planked dome, iron rim, centre boss) or knight (heater shape with a painted cross emblem and rim).",
    params: { style: [["round", "knight"], "shield style"], diameter: [760, 200, 1400, "width mm"], color: ["#a3222a", "paint colour hex"], accent: ["#e8c75a", "emblem / trim colour hex"] },
    make(P) {
      const R = P.diameter / 2, paint = { material: "paint", color: P.color }, trim = { material: "steel", color: P.accent };
      if (P.style === "round") return { name: "Round Shield (prop)", material: "plastic", massKg: +(5 * (P.diameter / 760) ** 2).toFixed(1), assemblyRotation: [75, 0, 0], parts: [
        lathe("Shield face", [[0, R * 0.09], [R * 0.4, R * 0.08], [R * 0.75, R * 0.05], [R, 0]], P0, P0, paint),
        tor("Iron rim", R, R * 0.03, P0, P0, { material: "steel", color: "#5b6169" }),
        lathe("Centre boss", [[R * 0.24, R * 0.08], [R * 0.22, R * 0.14], [R * 0.14, R * 0.2], [0, R * 0.22]], P0, P0, { material: "steel", color: "#8d959f" }),
        box("Plank lines", R * 1.9, R * 0.01, R * 0.008, [0, R * 0.06, -R * 0.45], P0, { material: "plastic", color: "#2b1d12", array: { count: 4, step: [0, 0, R * 0.3] } }),
        S("cylinder", "Rivets", { radiusTop: R * 0.025, radiusBottom: R * 0.025, height: R * 0.04, sides: 12 }, [0, R * 0.04, 0], P0, { ...trim, repeat: { count: 16, radius: R * 0.88 } }),
      ] };
      const W = P.diameter, H = W * 1.25, pts = [[-W / 2, H * 0.25], [W / 2, H * 0.25]];
      for (let i = 0; i <= 12; i++) { const t = (i / 12) * Math.PI / 2; pts.push([W / 2 * Math.cos(t), -H * 0.75 * Math.sin(t) * 1]); }
      for (let i = 11; i >= 0; i--) { const t = (i / 12) * Math.PI / 2; pts.push([-W / 2 * Math.cos(t), -H * 0.75 * Math.sin(t)]); }
      return { name: "Knight Shield (prop)", material: "plastic", massKg: +(6 * (W / 760) ** 2).toFixed(1), parts: [
        side("Shield face", pts, R * 0.08, R * 0.03, P0, P0, paint),
        box("Cross (upright)", W * 0.14, H * 0.8, R * 0.1, [0, -H * 0.12, 0], P0, trim),
        box("Cross (bar)", W * 0.8, W * 0.14, R * 0.1, [0, H * 0.02, 0], P0, trim),
        box("Top trim", W * 1.0, R * 0.05, R * 0.1, [0, H * 0.25, 0], P0, trim),
      ] };
    },
  },
  {
    id: "bow", title: "Bow and arrow (prop)", keys: ["bow", "bow and arrow", "longbow", "recurve bow", "crossbow", "arrow", "archery"],
    about: "A longbow prop with curved limbs, leather grip, string and a nocked arrow with fletching.",
    params: { length: [1700, 400, 2200, "bow length mm"], color: ["#7a4a24", "wood colour hex"] },
    make(P) {
      const L = P.length, A = 110, R = L / 2 / Math.sin((A / 2) * Math.PI / 180), sx = R * Math.cos((A / 2) * Math.PI / 180), cx = -R + L * 0.08;
      const al = L * 0.82;
      return { name: "Longbow & Arrow (prop)", material: "plastic", massKg: +(0.7 * L / 1700).toFixed(2), parts: [
        tor("Bow limbs", R, L * 0.012, [cx, 0, 0], [90, A / 2, 0], { material: "plastic", color: P.color }, A),
        box("Leather grip", L * 0.035, L * 0.1, L * 0.03, [cx + R, 0, 0], P0, { material: "rubber", color: "#3d2616" }),
        rod("Bow string", [cx + sx, L / 2, 0], [cx + sx, -L / 2, 0], L * 0.0018, { material: "plastic", color: "#f2ead8" }),
        rod("Arrow shaft", [cx + sx, 0, L * 0.025], [cx + sx + al, 0, L * 0.025], L * 0.0045, { material: "plastic", color: "#c9a26a" }),
        cone("Arrowhead", 0, L * 0.012, L * 0.04, [cx + sx + al + L * 0.02, 0, L * 0.025], [0, 0, -90], { material: "steel" }),
        side("Fletching", [[0, 0], [L * 0.08, 0], [L * 0.07, L * 0.018], [L * 0.01, L * 0.022]], L * 0.002, 0, [cx + sx + L * 0.02, L * 0.004, L * 0.025], P0, { material: "plastic", color: "#d0262f" }),
        side("Fletching (lower)", [[0, 0], [L * 0.08, 0], [L * 0.07, -L * 0.018], [L * 0.01, -L * 0.022]], L * 0.002, 0, [cx + sx + L * 0.02, -L * 0.004, L * 0.025], P0, { material: "plastic", color: "#f2f2f4" }),
      ] };
    },
  },
  {
    id: "blaster", title: "Sci-fi blaster (toy prop)", keys: ["blaster", "ray gun", "raygun", "laser gun", "laser pistol", "phaser", "plasma rifle", "plasma gun", "sci-fi gun", "space gun", "nerf"],
    about: "A brightly coloured sci-fi blaster toy prop: rounded body, emitter rings, glowing energy cell, top sight, grip and trigger guard. Clearly fictional.",
    params: { size: [320, 120, 900, "length mm"], color: ["#f28c1b", "body colour hex"], glow: ["#45f0ff", "energy glow colour hex"] },
    make(P) {
      const k = P.size / 320, s = (v) => v * k, body = { material: "plastic", color: P.color }, glow = { material: "glass", color: P.glow }, dark = { material: "plastic", color: "#22242a" };
      return { name: "Sci-Fi Blaster (toy prop)", material: "plastic", massKg: +(0.45 * k ** 3).toFixed(2), parts: [
        S("capsule", "Body", { radius: s(38), length: s(150) }, [0, s(120), 0], [0, 0, 90], body),
        tube("Emitter rings", s(30), s(18), s(12), [s(110), s(120), 0], [0, 0, 90], { material: "steel", color: "#dfe3e8", array: { count: 3, step: [s(22), 0, 0] } }),
        cyl("Emitter core", s(16), s(80), [s(140), s(120), 0], [0, 0, 90], glow),
        sph("Muzzle orb", s(20), [s(182), s(120), 0], glow),
        S("capsule", "Energy cell", { radius: s(14), length: s(70) }, [s(-20), s(170), 0], [0, 0, 90], glow),
        box("Top sight", s(60), s(16), s(14), [s(20), s(200), 0], P0, dark),
        side("Grip", [[s(-70), s(95)], [s(-25), s(95)], [s(-45), s(-10)], [s(-95), s(-10)]], s(40), s(10), P0, P0, dark),
        tor("Trigger guard", s(26), s(5), [s(-5), s(90), 0], [90, 0, 0], dark, 180),
        box("Trigger", s(8), s(24), s(10), [s(-8), s(78), 0], [0, 0, 10], { material: "plastic", color: P.glow }),
        box("Fins", s(50), s(40), s(6), [s(-70), s(140), s(36)], [0, 0, 20], { ...body, mirror: "z" }),
      ] };
    },
  },
  {
    id: "turret", title: "Space laser turret (prop)", keys: ["turret", "laser cannon", "space cannon", "cannon", "laser turret", "railgun", "plasma cannon", "defense turret", "artillery"],
    about: "A sci-fi space station laser turret: armoured base, rotating ring, yoke, twin glowing barrels with energy coils, sensor dome. Clearly fictional.",
    params: { size: [3000, 300, 20000, "height mm"], color: ["#c9ced6", "armour colour hex"], glow: ["#ff4f5e", "energy glow colour hex"] },
    make(P) {
      const k = P.size / 3000, s = (v) => v * k, arm = { material: "paint", color: P.color }, dark = { material: "steel", color: "#3a3d44" }, glow = { material: "glass", color: P.glow };
      return { name: "Space Laser Turret (prop)", material: "steel", massKg: Math.round(9000 * k ** 3), parts: [
        cone("Armoured base", s(700), s(1000), s(500), [0, s(250), 0], P0, arm),
        tube("Rotation ring", s(750), s(500), s(120), [0, s(560), 0], P0, dark),
        cyl("Turret body", s(650), s(400), [0, s(820), 0], P0, arm),
        box("Yoke arms", s(500), s(800), s(160), [0, s(1300), s(520)], P0, { ...arm, mirror: "z" }),
        rod("Elevation axle", [0, s(1500), s(-620)], [0, s(1500), s(620)], s(120), dark),
        box("Cannon housing", s(1300), s(500), s(800), [s(250), s(1500), 0], [0, 0, 20], arm),
        rod("Barrels", [s(700), s(1660), s(220)], [s(2100), s(2170), s(220)], s(90), { ...dark, mirror: "z" }),
        tor("Energy coils", s(130), s(30), [s(1100), s(1810), s(220)], [0, 0, -70], { ...glow, mirror: "z", array: { count: 4, step: [s(220) * Math.cos(20 * Math.PI / 180), s(220) * Math.sin(20 * Math.PI / 180), 0] } }),
        sph("Muzzle glow", s(110), [s(2120), s(2178), s(220)], { ...glow, mirror: "z" }),
        sph("Sensor dome", s(200), [s(-300), s(1820), 0], { material: "glass", color: "#1d2a36" }),
      ] };
    },
  },
  {
    id: "broom", title: "Broom", keys: ["broom", "broomstick", "witch broom", "flying broom", "mop", "skateboard", "hoverboard", "surfboard", "snowboard"],
    about: "A long object you can stand on and ride in test-drive mode. Styles: broom (wooden handle, binding, straw bristles), skateboard (deck, trucks, wheels) or surfboard.",
    params: { style: [["broom", "skateboard", "surfboard"], "what it is"], length: [1500, 500, 3000, "length mm"], color: ["#c9a26a", "main colour hex"] },
    make(P) {
      const L = P.length;
      if (P.style === "skateboard") return { name: "Skateboard", material: "plastic", massKg: 3.5, parts: [
        side("Deck", [[-L / 2, 0], [-L / 2 + 120, -20], [L / 2 - 120, -20], [L / 2, 0], [L / 2 - 110, 18], [-L / 2 + 110, 18]].map(([x, y]) => [x, y + 120]), L * 0.27, 10, P0, P0, { material: "plastic", color: P.color }),
        box("Trucks", 70, 45, L * 0.24, [L * 0.3, 80, 0], P0, { material: "aluminum", mirror: "x" }),
        cyl("Wheels", 30, 40, [L * 0.3, 30, L * 0.12], [90, 0, 0], { material: "plastic", color: "#f2e6c8", mirror: "xz" }),
      ] };
      if (P.style === "surfboard") return { name: "Surfboard", material: "plastic", massKg: 4, parts: [
        plate("Board", Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2; return [L / 2 * Math.cos(a), L * 0.13 * Math.sin(a) * (Math.cos(a) > 0 ? 1 - Math.cos(a) * 0.35 : 1)]; }), 60, [], [0, 30, 0], P0, { material: "plastic", color: P.color }),
        box("Stripe", L * 0.8, 62, 30, [0, 30, 0], P0, { material: "plastic", color: "#f2f2f4" }),
        side("Fin", [[0, 0], [140, 0], [40, -150]], 12, 3, [-L * 0.42, 0, 0], P0, { material: "plastic", color: "#17181c" }),
      ] };
      const hl = L * 0.72;
      return { name: "Flying Broom", material: "plastic", massKg: 1.2, parts: [
        rod("Handle", [-L / 2, 60, 0], [-L / 2 + hl, 60, 0], 22, { material: "plastic", color: "#7a4a24" }),
        cone("Bristles", 70, 170, L - hl, [L / 2 - (L - hl) / 2, 60, 0], [0, 0, 90], { material: "plastic", color: P.color }),
        tor("Binding", 75, 14, [L / 2 - (L - hl) + 30, 60, 0], [0, 0, 90], { material: "plastic", color: "#5a3a22", array: { count: 2, step: [40, 0, 0] } }),
      ] };
    },
  },
  /* ===================== everyday objects ===================== */
  {
    id: "creature", title: "Rideable creature", keys: ["ant", "giant ant", "insect", "bug", "beetle", "ladybug", "spider", "tarantula", "scorpion", "horse", "pony", "unicorn", "donkey", "zebra", "dog", "puppy", "wolf", "fox", "cat", "lion", "tiger", "bear", "cow", "bull", "pig", "deer", "dinosaur", "dragon", "animal", "creature", "elephant", "camel", "goat", "sheep"],
    about: "A big creature you sit on and ride, with a saddle and reins: an ant or beetle (six legs, antennae, mandibles), a spider (eight legs) or a four-legged animal such as a horse or a dog.",
    params: { style: [["ant", "spider", "horse", "dog"], "what it is"], length: [1800, 500, 5000, "body length mm"], color: ["#8a2f1c", "body colour hex"] },
    make(P) {
      const quad = P.style === "horse" || P.style === "dog", k = P.length / 1800, s = (v) => v * k, L = (pts) => pts.map(([x, y, w, h, e]) => [s(x), s(y), s(w), s(h), e || 2]);
      const skin = { material: "plastic", color: P.color }, dark = { material: "plastic", color: "#17181c" }, leather = { material: "plastic", color: "#5a371f" }, parts = [];
      let legNo = 0; // every leg swings from its hip when the creature walks; neighbouring pairs step in turn
      const leg = (n, x, y0, zHip, knee, foot, r) => { const sw = { swing: { hip: [s(x), s(y0)], phase: (legNo++ % 2) * Math.PI } }; parts.push(rod(n + " (upper)", [s(x), s(y0), s(zHip)], [s(knee[0]), s(knee[1]), s(knee[2])], s(r), { ...skin, mirror: "z", ...sw })); parts.push(rod(n + " (lower)", [s(knee[0]), s(knee[1]), s(knee[2])], [s(foot[0]), s(foot[1]), s(foot[2])], s(r * 0.75), { ...skin, mirror: "z", ...sw })); parts.push(sph(n + " joint", s(r * 1.15), [s(knee[0]), s(knee[1]), s(knee[2])], { ...skin, mirror: "z", ...sw })); };
      let seatY, barX, barY;
      if (!quad) { const sp = P.style === "spider";
        parts.push(loft("Abdomen", L(sp ? [[-1000, 600, 30, 30], [-820, 660, 260, 240], [-520, 690, 360, 330], [-240, 620, 240, 210], [-130, 560, 70, 70]] : [[-930, 560, 20, 20], [-770, 610, 180, 170], [-490, 630, 270, 250], [-230, 585, 190, 170], [-130, 545, 60, 60]]), P0, skin));
        parts.push(loft("Abdomen stripes", L((sp ? [[-760, 680, 150, 250], [-520, 700, 200, 335], [-300, 650, 140, 230]] : [[-700, 620, 110, 185], [-490, 636, 150, 256], [-300, 600, 110, 190]])), P0, dark));
        parts.push(loft("Thorax", L([[-150, 545, 70, 70], [0, 575, 160, 150], [250, 585, 170, 160], [430, 565, 90, 90]]), P0, skin));
        parts.push(loft("Head", L([[420, 600, 80, 80], [560, 645, 175, 155], [720, 625, 155, 125], [805, 585, 60, 50]]), P0, skin));
        parts.push(sph("Eyes", s(sp ? 30 : 48), [s(700), s(705), s(108)], { material: "glass", color: "#0b0c0f", mirror: "z" })); if (sp) parts.push(sph("Small eyes", s(20), [s(770), s(680), s(50)], { material: "glass", color: "#0b0c0f", mirror: "z" }));
        parts.push(rod("Mandibles", [s(780), s(575), s(60)], [s(915), s(515), s(18)], s(17), { ...dark, mirror: "z" }));
        if (!sp) { parts.push(rod("Antennae", [s(650), s(765), s(70)], [s(830), s(985), s(150)], s(11), { ...dark, mirror: "z" })); parts.push(rod("Antenna tips", [s(830), s(985), s(150)], [s(1000), s(915), s(195)], s(9), { ...dark, mirror: "z" })); }
        const rows = sp ? [[330, 260], [190, 90], [50, -90], [-80, -270]] : [[300, 190], [120, 0], [-60, -210]];
        rows.forEach(([x, dx], i) => leg(["Front", "Second", "Third", "Rear"][sp ? i : i === 2 ? 3 : i] + " legs", x, 560, 120, [x + dx * 0.6, 860, 520], [x + dx * 1.5, 0, 800], 24));
        seatY = 735; barX = 560; barY = 860;
      } else { const dog = P.style === "dog", hb = dog ? 620 : 1150, lg = hb - 190, nk = dog ? 0.75 : 1;
        parts.push(loft("Body", L([[-820, hb, 120, 150], [-620, hb + 30, 250, 290], [0, hb + 10, 245, 280], [480, hb + 40, 255, 295], [760, hb + 90, 160, 200]]), P0, skin));
        parts.push(loft("Neck", L([[560, hb + 120, 150, 190], [760, hb + 330 * nk, 120, 160], [900, hb + 560 * nk, 100, 130]]), P0, skin));
        parts.push(loft("Head", L([[820, hb + 600 * nk, 110, 120], [980, hb + 610 * nk, 125, 130], [1180, hb + 540 * nk, 95, 95], [1300, hb + 490 * nk, 60, 60]]), P0, skin));
        parts.push(sph("Eyes", s(32), [s(1010), s(hb + 665 * nk), s(110)], { material: "glass", color: "#0b0c0f", mirror: "z" })); parts.push(sph("Nose", s(dog ? 40 : 30), [s(1310), s(hb + 490 * nk), 0], dark));
        parts.push(cone("Ears", 0, s(55), s(dog ? 150 : 190), [s(900), s(hb + (dog ? 740 : 780) * nk), s(85)], [0, 0, dog ? -25 : -8], { ...skin, mirror: "z" }));
        if (!dog) parts.push(loft("Mane", L([[620, hb + 330, 40, 150], [780, hb + 560, 40, 130], [900, hb + 700, 40, 90]]), P0, dark));
        parts.push(rod("Tail", [s(-800), s(hb + 60), 0], [s(dog ? -1080 : -1050), s(dog ? hb + 330 : hb - 520), 0], s(dog ? 40 : 70), dog ? skin : dark));
        leg("Front legs", 520, hb - 120, 170, [560, lg * 0.52, 175], [520, 0, 175], dog ? 60 : 75); leg("Rear legs", -600, hb - 120, 170, [-700, lg * 0.55, 175], [-620, 0, 175], dog ? 64 : 82);
        parts.push(box("Hooves", s(130), s(70), s(120), [s(535), s(35), s(175)], P0, { ...dark, mirror: "z", swing: { hip: [s(520), s(hb - 120)], phase: 0 } })); parts.push(box("Rear hooves", s(130), s(70), s(120), [s(-605), s(35), s(175)], P0, { ...dark, mirror: "z", swing: { hip: [s(-600), s(hb - 120)], phase: Math.PI } }));
        parts.push(rod("Tail swish", [s(-800), s(hb + 60), 0], [s(-830), s(hb + 61), 0], s(1), { ...skin, swing: { hip: [s(-800), s(hb + 60)], phase: 0 } }));
        seatY = hb + 300; barX = 620; barY = hb + 520 * nk;
      }
      parts.push(loft("Saddle", L([[-170, seatY - 40, 150, 50, 3], [0, seatY - 20, 190, 60, 3], [180, seatY - 30, 150, 55, 3]]), P0, leather));
      parts.push(rod("Reins", [s(40), s(seatY + 150), s(120)], [s(barX), s(barY), s(110)], s(8), { ...leather, mirror: "z" }));
      const nm = { ant: "Giant Ant", spider: "Giant Spider", horse: "Horse", dog: "Dog" }[P.style];
      return { name: nm, material: "plastic", massKg: Math.round((quad ? 380 : 120) * k ** 3), rider: { pose: "sport", helmet: "moto", seat: [s(0), s(seatY + 20), 0], bars: [s(barX - 260), s(barY - 60), s(120)], feet: [s(120), s(seatY - 330), s(quad ? 290 : 210)] }, parts };
    },
  },
  {
    id: "chair", title: "Chair", keys: ["chair", "office chair", "gaming chair", "dining chair", "stool", "seat"],
    about: "A chair. Styles: office (5-star base with casters, gas lift, padded seat and back, armrests) or dining (four legs, seat, slatted back).",
    params: { style: [["office", "dining"], "chair style"], color: ["#2b2e34", "seat colour hex"] },
    make(P) {
      const c = { material: "plastic", color: P.color }, wood = { material: "plastic", color: "#8a5a32" };
      if (P.style === "dining") return { name: "Dining Chair", material: "plastic", massKg: 5, parts: [
        box("Seat", 450, 40, 450, [0, 460, 0], P0, wood),
        cyl("Legs", 18, 440, [195, 220, 195], P0, { ...wood, mirror: "xz" }),
        cyl("Back posts", 18, 460, [-195, 690, 195], P0, { ...wood, mirror: "z" }),
        box("Back rail", 30, 90, 420, [-195, 870, 0], P0, wood),
        box("Back slats", 20, 220, 40, [-195, 700, -120], P0, { ...wood, array: { count: 4, step: [0, 0, 80] } }),
        box("Seat cushion", 400, 30, 400, [0, 495, 0], P0, c),
      ] };
      return { name: "Office Chair", material: "plastic", massKg: 14, parts: [
        box("Star base legs", 330, 40, 60, [0, 90, 0], P0, { material: "aluminum", color: "#3a3d44", repeat: { count: 5, radius: 165 } }),
        sph("Casters", 30, [0, 30, 0], { material: "plastic", color: "#17181c", repeat: { count: 5, radius: 320 } }),
        cyl("Gas lift", 28, 330, [0, 270, 0], P0, { material: "steel", color: "#c9ced6" }),
        box("Seat mechanism", 180, 40, 180, [0, 445, 0], P0, { material: "steel", color: "#2b2e34" }),
        side("Seat cushion", [[-240, 465], [240, 465], [255, 500], [230, 540], [-230, 540], [-250, 500]], 500, 40, P0, P0, c),
        side("Backrest", [[-260, 560], [-200, 560], [-220, 900], [-245, 1110], [-290, 1100], [-300, 850]], 460, 40, P0, P0, c),
        box("Armrests", 260, 30, 70, [10, 690, 250], P0, { ...c, mirror: "z" }),
        box("Armrest posts", 40, 160, 40, [-20, 600, 250], P0, { material: "steel", color: "#2b2e34", mirror: "z" }),
      ] };
    },
  },
  {
    id: "table", title: "Table or desk", keys: ["table", "desk", "dining table", "coffee table", "workbench", "office desk"],
    about: "A table or desk with a solid top, four legs and aprons. Can be a desk with a drawer unit.",
    params: { length: [1600, 300, 4000, "top length mm"], height: [750, 300, 1200, "height mm"], desk: [false, "desk with a drawer unit"], color: ["#9a6a3c", "wood colour hex"] },
    make(P) {
      const L = P.length, D = L * 0.56, H = P.height, wood = { material: "plastic", color: P.color };
      const parts = [
        box("Table top", L, 40, D, [0, H - 20, 0], P0, wood),
        box("Legs", 60, H - 40, 60, [L / 2 - 70, (H - 40) / 2, D / 2 - 70], P0, { ...wood, mirror: "xz" }),
        box("Long aprons", L - 200, 90, 25, [0, H - 85, D / 2 - 70], P0, { ...wood, mirror: "z" }),
        box("Short aprons", 25, 90, D - 200, [L / 2 - 70, H - 85, 0], P0, { ...wood, mirror: "x" }),
      ];
      if (P.desk) { parts.push(box("Drawer unit", L * 0.28, H * 0.7, D * 0.9, [L * 0.3, H * 0.35, 0], P0, wood)); parts.push(box("Drawer fronts", 6, H * 0.2, D * 0.8, [L * 0.3 + L * 0.14, H * 0.2, 0], P0, { material: "plastic", color: "#5a3a22", array: { count: 3, step: [0, H * 0.22, 0] } })); parts.push(box("Handles", 12, 14, D * 0.25, [L * 0.3 + L * 0.14 + 8, H * 0.2, 0], P0, { material: "steel", array: { count: 3, step: [0, H * 0.22, 0] } })); }
      return { name: P.desk ? "Desk" : "Table", material: "plastic", massKg: Math.round(25 * (L / 1600) ** 2), parts };
    },
  },
  {
    id: "mug", title: "Mug or cup", keys: ["mug", "cup", "coffee mug", "coffee cup", "tea cup", "teacup", "teapot", "kettle"],
    about: "A mug with handle and coffee inside, or a teapot (style).",
    params: { style: [["mug", "teapot"], "object"], diameter: [85, 40, 300, "body diameter mm"], color: ["#e8541e", "glaze colour hex"] },
    make(P) {
      const r = P.diameter / 2, k = P.diameter / 85, glaze = { material: "plastic", color: P.color };
      if (P.style === "teapot") return { name: "Teapot", material: "plastic", massKg: +(0.9 * k ** 3).toFixed(2), parts: [
        lathe("Pot body", [[0, 0], [r * 1.3, 0], [r * 1.75, r * 0.6], [r * 1.8, r * 1.0], [r * 1.55, r * 1.55], [r * 0.9, r * 1.8], [r * 0.85, r * 1.85]], P0, P0, glaze),
        lathe("Lid", [[r * 0.88, r * 1.82], [r * 0.7, r * 2.0], [r * 0.2, r * 2.1], [0, r * 2.12]], P0, P0, glaze),
        sph("Lid knob", r * 0.18, [0, r * 2.2, 0], glaze),
        cone("Spout", r * 0.14, r * 0.36, r * 1.3, [r * 2.05, r * 1.25, 0], [0, 0, -50], glaze),
        tor("Handle", r * 0.62, r * 0.12, [-r * 1.75, r * 1.0, 0], [90, -90, 0], glaze, 220),
      ] };
      return { name: "Coffee Mug", material: "plastic", massKg: +(0.35 * k ** 3).toFixed(2), parts: [
        tube("Mug body", r, r - 4 * k, r * 2.2, [0, r * 1.1, 0], P0, glaze),
        cyl("Mug base", r, 6 * k, [0, 3 * k, 0], P0, glaze),
        cyl("Coffee", r - 4 * k, 2 * k, [0, r * 1.85, 0], P0, { material: "plastic", color: "#3b2416" }),
        tor("Handle", r * 0.62, 6 * k, [r * 1.05, r * 1.15, 0], [90, 100, 0], glaze, 200),
      ] };
    },
  },
  {
    id: "lamp", title: "Desk lamp", keys: ["lamp", "desk lamp", "light", "lantern", "torch", "flashlight"],
    about: "An adjustable desk lamp: weighted base, two arm segments with joints, conical shade and a glowing bulb.",
    params: { height: [500, 150, 2000, "height mm"], color: ["#d8262f", "paint colour hex"] },
    make(P) {
      const k = P.height / 500, s = (v) => v * k, paint = { material: "paint", color: P.color }, j1 = [s(-40), s(30), 0], j2 = [s(60), s(270), 0], j3 = [s(-50), s(470), 0];
      return { name: "Desk Lamp", material: "steel", massKg: +(1.6 * k ** 3).toFixed(1), parts: [
        cyl("Base", s(80), s(24), [s(-40), s(12), 0], P0, paint),
        sph("Joints", s(16), j1, { material: "steel" }), sph("Elbow joint", s(15), j2, { material: "steel" }), sph("Head joint", s(13), j3, { material: "steel" }),
        rod("Lower arm", j1, j2, s(9), paint), rod("Upper arm", j2, j3, s(9), paint),
        lathe("Shade", [[s(18), 0], [s(30), s(-30)], [s(70), s(-95)], [s(74), s(-100)]], [s(30), s(490), 0], [0, 0, 40], paint),
        sph("Bulb", s(24), [s(80), s(440), 0], { material: "glass", color: "#fff2b0" }),
        rod("Spring", [s(-30), s(60), s(14)], [s(55), s(230), s(14)], s(4), { material: "steel", color: "#c9ced6" }),
      ] };
    },
  },
  {
    id: "bottle", title: "Bottle", keys: ["bottle", "water bottle", "soda bottle", "flask", "thermos", "can", "soda can", "wine bottle"],
    about: "A drinks bottle with shaped body, label band, neck and screw cap (or a soda can by style).",
    params: { style: [["bottle", "can"], "container"], height: [250, 60, 600, "height mm"], color: ["#2a9df4", "label / can colour hex"] },
    make(P) {
      const H = P.height, r = H * (P.style === "can" ? 0.27 : 0.15);
      if (P.style === "can") return { name: "Soda Can", material: "aluminum", massKg: 0.37, parts: [
        lathe("Can body", [[0, 0], [r * 0.8, 0], [r, H * 0.05], [r, H * 0.88], [r * 0.82, H * 0.97], [r * 0.82, H]], P0, P0, { material: "aluminum", color: P.color }),
        cyl("Lid", r * 0.8, H * 0.01, [0, H, 0], P0, { material: "aluminum" }),
        box("Pull tab", r * 0.5, H * 0.008, r * 0.25, [r * 0.2, H * 1.008, 0], P0, { material: "aluminum", color: "#c9ced6" }),
      ] };
      return { name: "Water Bottle", material: "plastic", massKg: +(0.55 * (H / 250) ** 3).toFixed(2), parts: [
        lathe("Bottle body", [[0, 0], [r * 0.9, 0], [r, H * 0.04], [r, H * 0.62], [r * 0.95, H * 0.7], [r * 0.45, H * 0.85], [r * 0.4, H * 0.92]], P0, P0, { material: "glass", color: "#bfe6ff" }),
        tube("Label", r * 1.01, r * 0.97, H * 0.28, [0, H * 0.35, 0], P0, { material: "plastic", color: P.color }),
        cyl("Screw cap", r * 0.45, H * 0.08, [0, H * 0.95, 0], P0, { material: "plastic", color: "#17181c" }),
        tor("Cap ridges", r * 0.45, H * 0.006, [0, H * 0.92, 0], P0, { material: "plastic", color: "#17181c", array: { count: 4, step: [0, H * 0.018, 0] } }),
      ] };
    },
  },
  {
    id: "laptop", title: "Laptop", keys: ["laptop", "computer", "notebook computer", "macbook", "pc", "keyboard", "phone", "smartphone", "tablet", "ipad"],
    about: "An open laptop: aluminium base with keyboard and trackpad, hinged lid with a glowing screen.",
    params: { width: [320, 150, 450, "width mm"], color: ["#b4bac3", "body colour hex"] },
    make(P) {
      const W = P.width, k = W / 320, s = (v) => v * k, body = { material: "aluminum", color: P.color }, a = (15 * Math.PI) / 180;
      const lc = [s(-110) - Math.sin(a) * s(105), s(18) + Math.cos(a) * s(105)], nrm = [Math.cos(a), Math.sin(a)];
      return { name: "Laptop", material: "aluminum", massKg: +(1.4 * k ** 2).toFixed(2), parts: [
        box("Base", s(220), s(16), W, [0, s(8), 0], P0, body),
        box("Keyboard", s(110), s(2), W * 0.86, [s(-25), s(17), 0], P0, { material: "plastic", color: "#1b1d22" }),
        box("Trackpad", s(65), s(1.5), s(105), [s(65), s(16.8), 0], P0, { material: "glass", color: "#9aa1ab" }),
        box("Lid", s(7), s(210), W, [lc[0], lc[1], 0], [0, 0, 15], body),
        box("Screen", s(2), s(188), W * 0.92, [lc[0] + nrm[0] * s(4.5), lc[1] + nrm[1] * s(4.5), 0], [0, 0, 15], { material: "glass", color: "#2b6cff" }),
        cyl("Hinge", s(6), W * 0.8, [s(-110), s(16), 0], [90, 0, 0], { material: "steel", color: "#3a3d44" }),
      ] };
    },
  },
];
function capF(n, r, len, p, rot, o) { return S("capsule", n, { radius: r, length: len }, p, rot, o); }

const byId = Object.fromEntries(TEMPLATES.map((t) => [t.id, t]));
export const templateIds = TEMPLATES.map((t) => t.id);
// how each template moves in test-drive mode
const KINDS = { creature: "ground", car: "ground", f1: "ground", kart: "ground", truck: "ground", tank: "ground", rover: "ground", motorcycle: "bike", bicycle: "bike", wheel: "roll", airplane: "plane", helicopter: "heli", drone: "heli", rocket: "rocket", boat: "water" };
export const kindOf = (id) => KINDS[id] || "hover";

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
  // things that turn in real life turn here too: propellers, fans, turbines and meshing gears (rate is a multiplier, negative = the other way)
  const rule = SPIN_RULES[id]; if (rule) for (const p of spec.parts) for (const [re, rate] of rule) if (re.test(p.name) && !p.spin) { p.spin = "rotor"; p.spinRate = typeof rate === "function" ? rate(P) : rate; }
  const first = t.about.split(". ")[0].replace(/\.$/, "") + ".";
  return { assemblyRotation: [0, 0, 0], ...spec, name: meta.name || spec.name, description: meta.description || first, template: id, params: P };
}
const SPIN_RULES = {
  drone: [[/^(Propellers|Prop nuts)$/, 1]], propeller: [[/^(Blades|Hub|Spinner)$/, 0.6]], jet: [[/^(Fan blades|Fan disk|Spinner)$/, 0.8]], turbo: [[/^Compressor wheel$/, 1.4]], radiator: [[/^Fan blades$/, 0.8]], boat: [[/^Boat propeller$/, 1]],
  gear: [[/^(Main gear|Hub|Shaft)$/, 0.12], [/^Pinion (gear|hub|shaft)$/, (P) => -0.12 * P.teeth / P.teeth2]],
};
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
