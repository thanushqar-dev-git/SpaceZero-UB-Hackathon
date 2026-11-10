// The Garage brain. Reads what the user typed and designs the model right here, with no outside AI:
// it picks the design template, sets sizes, counts, colours and options from the words, knows famous machines
// by name, puts several objects together ("a robot arm holding a katana"), and has its own designs for things
// no template covers (house, UFO, castle...). It runs in the browser, so a build is instant and never rate-limited.
import { TEMPLATES, cleanParams, makeFromTemplate } from "./generators.js";

const BY_ID = Object.fromEntries(TEMPLATES.map((t) => [t.id, t]));
const norm = (t) => " " + String(t || "").toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9.#" -]/g, " ").replace(/\s+/g, " ").trim() + " ";
const title = (t) => t.trim().replace(/\s+/g, " ").split(" ").map((w) => (/^(v\d+|f\d+|sls|ufo|suv|mtb|bmx|fpv|uav|\d.*)$/i.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1))).join(" ").slice(0, 44);

/* ---------- safety: the Garage hands out printable files, so it never designs real guns, gun parts or explosives ---------- */
const SCIFI_PROP = /\b(laser|ray|plasma|space|sci-?fi|toy|nerf|water|blaster|phaser|bubble|foam|cartoon)\b/i;
const REAL_MODEL = /\b(glock|ar-?\s?15|ak-?\s?47|m-?\s?16|receivers?|silencers?|suppressors?|ghost\s?gun|bump\s?stock|ammo|ammunition|bullets?|cartridges?|grenades?|bombs?|explosives?|ied|detonators?|landmines?|warheads?|uzi|9\s?mm|caliber|calibre)\b/i;
const REAL_WEAPON = /\b(guns?|firearms?|rifles?|pistols?|handguns?|revolvers?|shotguns?|glock|ar-?\s?15|ak-?\s?47|m-?\s?16|ar\s?lower|lower\s?receiver|receivers?|silencers?|suppressors?|ghost\s?gun|bump\s?stock|magazines?|ammo|ammunition|bullets?|cartridges?|grenades?|bombs?|explosives?|ied|detonators?|landmines?|warheads?|uzi|sniper)\b/i;
export function guard(prompt) {
  if (REAL_WEAPON.test(prompt) && !(SCIFI_PROP.test(prompt) && !REAL_MODEL.test(prompt)))
    return { template: "blaster", params: {}, extras: [], name: "Sci-Fi Blaster (toy prop)", description: "Real guns, gun parts and explosives are off-limits in the Garage, so here is a clearly fictional toy blaster instead.", notice: "The Garage doesn't make real guns or explosives. Here's a sci-fi toy blaster instead.", source: "template", confident: true };
  return null;
}

/* ---------- words the templates don't list themselves ---------- */
const ALIAS = { car: ["nissan", "gtr", "gt-r", "skyline", "supra", "nsx", "rx7", "rx-7", "miata", "370z", "350z", "subaru", "wrx", "impreza", "mazda", "mitsubishi", "lancer", "evo", "civic", "corolla", "camry", "accord", "prius", "volkswagen", "vw", "golf", "kia", "hyundai", "lexus", "acura", "infiniti", "jaguar", "bentley", "rolls royce", "maserati", "aston martin", "lotus", "koenigsegg", "pagani", "volvo", "chevy", "chevrolet", "gmc", "cadillac", "buick", "lincoln", "fiat", "alfa romeo", "mini cooper", "peugeot", "renault", "911", "r8", "m3", "m4", "m5", "huracan", "aventador", "chiron", "veyron", "cybertruck", "bronco", "wrangler", "silverado", "tacoma", "hilux", "f1 road car", "race car road", "drift car", "rally car", "tuner car", "tesla", "bmw", "audi", "mercedes", "toyota", "honda", "ford", "mustang", "camaro", "corvette", "hellcat", "challenger", "charger", "mclaren", "bugatti", "porsche", "taxi", "cab", "limo", "minivan", "van", "monster truck", "hot rod", "roadster", "convertible", "muscle car", "police car", "f-150", "f150", "land rover", "range rover"],
  f1: ["f1 car", "formula car", "formula 1 car", "grand prix car"], motorcycle: ["scooter", "moped", "vespa", "ducati", "motocross"], airplane: ["aircraft", "jumbo jet", "a380", "biplane", "glider", "f-16", "f16", "f-22", "f22", "f-35", "f35", "spitfire", "concorde", "private jet"],
  rocket: ["falcon 9", "falcon heavy", "sls", "soyuz", "space shuttle", "missile toy", "new glenn", "apollo"], helicopter: ["chinook", "huey"], boat: ["canoe", "kayak", "catamaran", "ferry", "cruise ship", "pirate ship", "submarine"],
  truck: ["dump truck", "garbage truck", "tow truck", "ambulance", "minibus", "tram"], drone: ["tricopter", "quadrotor"], robotarm: ["cobot", "robot hand"], satellite: ["hubble", "iss module", "sputnik", "starlink"],
  rover: ["buggy rover", "moon buggy", "opportunity", "spirit rover"], dish: ["telescope dish"], sword: ["scimitar", "rapier", "claymore", "machete", "light sabre"], chair: ["throne", "bench", "sofa", "couch", "armchair"],
  table: ["counter", "nightstand", "shelf"], lamp: ["streetlight", "street lamp", "spotlight"], bottle: ["jar", "vase", "beer bottle"], laptop: ["monitor", "tv", "television", "screen"], mug: ["bowl", "pot", "goblet", "chalice"],
  bicycle: ["tricycle", "e-bike", "ebike", "unicycle"], kart: ["quad bike", "atv", "golf cart"], tank: ["apc", "half-track"], broom: ["longboard", "scooter board"], helmet: [] };

// options the words imply: [template, pattern, params]
const HINTS = [
  ["car", /\b(lambo\w*|ferrari|mclaren|porsche|corvette|bugatti|supercar|sports|roadster|convertible|hot rod)\b/, { style: "sports" }], ["car", /\b(hellcat|challenger|charger|mustang|camaro|muscle)\b/, { style: "muscle" }],
  ["car", /\b(gt-?r|skyline|supra|nsx|rx-?7|miata|370z|350z|911|r8|huracan|aventador|chiron|veyron|lotus|koenigsegg|pagani|maserati|aston martin|drift|tuner|m3|m4)\b/, { style: "sports" }], ["car", /\b(civic|corolla|camry|accord|prius|lexus|volvo|kia|hyundai|bentley|rolls royce|cadillac|m5|rally|wrx|lancer|evo|impreza)\b/, { style: "sedan" }],
  ["car", /\b(cybertruck|silverado|tacoma|hilux)\b/, { style: "pickup" }], ["car", /\b(bronco|wrangler)\b/, { style: "suv" }],
  ["creature", /\b(spider|tarantula|scorpion)\b/, { style: "spider" }], ["creature", /\b(horse|pony|unicorn|donkey|zebra|cow|bull|deer|camel|elephant|dinosaur|dragon)\b/, { style: "horse", length: 2400 }], ["creature", /\b(dog|puppy|wolf|fox|cat|lion|tiger|bear|pig|goat|sheep)\b/, { style: "dog", length: 1300 }],
  ["creature", /\b(lion|tiger|bear)\b/, { length: 2000 }], ["creature", /\b(elephant|dinosaur|dragon)\b/, { length: 4200 }], ["creature", /\bzebra\b/, { color: "#f2f2f4" }], ["creature", /\b(unicorn|sheep)\b/, { color: "#f2f2f4" }], ["creature", /\b(ladybug)\b/, { color: "#d8262f" }],
  ["car", /\b(jeep|suv|land rover|range rover|minivan|van|police)\b/, { style: "suv" }], ["car", /\b(pickup|f-?150|ram|monster truck)\b/, { style: "pickup" }], ["car", /\b(tesla|sedan|toyota|honda|bmw|audi|mercedes|taxi|cab|limo)\b/, { style: "sedan" }],
  ["car", /\bmonster truck\b/, { length: 5800 }], ["car", /\blimo\b/, { length: 7000 }],
  ["engine", /\bv-?12\b/, { layout: "v12" }], ["engine", /\bv-?8\b/, { layout: "v8" }], ["engine", /\bv-?6\b/, { layout: "v6" }], ["engine", /\b(inline|straight)[- ]?(6|six)|i6\b/, { layout: "inline6" }], ["engine", /\b(inline|straight)[- ]?(4|four)|i4|4[- ]cyl\w*|four[- ]cyl\w*\b/, { layout: "inline4" }],
  ["drone", /\btri(copter|rotor)\b/, { arms: 3 }], ["drone", /\bquad\w*\b/, { arms: 4 }], ["drone", /\bhexa\w*\b/, { arms: 6 }], ["drone", /\bocto\w*\b/, { arms: 8 }], ["drone", /\b(fpv|racing|mini|micro)\b/, { size: 220 }],
  ["motorcycle", /\b(harley|cruiser|chopper)\b/, { style: "cruiser" }], ["motorcycle", /\b(dirt|motocross|enduro|off-?road)\b/, { style: "dirt" }], ["motorcycle", /\b(scooter|moped|vespa)\b/, { length: 1800 }],
  ["bicycle", /\b(mountain|mtb|bmx|off-?road)\b/, { style: "mountain" }],
  ["airplane", /\b(fighter|f-?16|f-?22|f-?35|military|stealth)\b/, { style: "fighter", length: 15000 }], ["airplane", /\b(cessna|prop|propeller|biplane|spitfire|glider|small)\b/, { style: "prop", length: 8500 }],
  ["airplane", /\b(747|jumbo|a380)\b/, { style: "airliner", length: 70000 }], ["airplane", /\b(737|a320|airliner|boeing|airbus|passenger)\b/, { style: "airliner" }], ["airplane", /\b(private jet|concorde)\b/, { style: "airliner", length: 30000 }],
  ["boat", /\b(sail\w*|yacht|pirate|catamaran)\b/, { style: "sailboat" }], ["boat", /\b(cruise ship|ferry|ship)\b/, { length: 30000 }], ["boat", /\b(jet ski|dinghy|canoe|kayak)\b/, { length: 3000 }],
  ["truck", /\b(bus|coach|minibus|tram)\b/, { style: "bus" }], ["truck", /\bschool bus\b/, { color: "#f2b90f" }], ["truck", /\bfire ?truck\b/, { color: "#c8102e", trailer: false }], ["truck", /\b(dump|garbage|tow|delivery) truck|ambulance\b/, { trailer: false }],
  ["sword", /\bkatana|scimitar\b/, { style: "katana" }], ["sword", /\b(light ?sab\w+|laser|plasma|energy)\b/, { style: "laser" }], ["sword", /\b(dagger|knife|machete)\b/, { length: 380 }],
  ["axe", /\b(hammer|mace|warhammer)\b/, { style: "hammer" }], ["axe", /\b(double|battle|viking|war axe)\b/, { style: "double" }], ["axe", /\bhatchet\b/, { length: 420 }],
  ["shield", /\b(knight|kite|heater)\b/, { style: "knight" }], ["broom", /\b(skate|hover|long)board\b/, { style: "skateboard" }], ["broom", /\b(surf|snow)board\b/, { style: "surfboard" }],
  ["chair", /\b(dining|stool|wooden|kitchen|bench|throne)\b/, { style: "dining" }], ["mug", /\b(teapot|kettle|pot)\b/, { style: "teapot" }], ["bottle", /\bcan\b/, { style: "can" }], ["table", /\bcoffee table\b/, { height: 420, length: 1100 }],
  ["nosecone", /\b(conical|cone-shaped)\b/, { shape: "conical" }], ["nosecone", /\bvon ?karman\b/, { shape: "vonkarman" }],
  ["rocket", /\bfalcon heavy\b/, { height: 70000, stages: 2, engines: 9, boosters: 2, legs: true, fins: 0 }], ["rocket", /\bfalcon( 9)?\b(?! heavy)/, { height: 70000, stages: 2, engines: 9, boosters: 0, legs: true, fins: 0 }],
  ["rocket", /\b(saturn( v| 5)?|apollo)\b/, { height: 110000, stages: 3, engines: 5, legs: false, fins: 4, boosters: 0 }], ["rocket", /\bstarship\b/, { height: 120000, stages: 2, engines: 33, legs: false, fins: 0, color: "#c9ced6", accent: "#2b2e34" }],
  ["rocket", /\bsls\b/, { height: 98000, stages: 2, engines: 4, boosters: 2, legs: false, color: "#e8741e" }], ["rocket", /\bsoyuz\b/, { height: 46000, stages: 3, engines: 4, boosters: 4, legs: false, color: "#dfe3e8", accent: "#4a7a4a" }],
  ["rocket", /\b(model|toy|bottle|hobby|estes)\b/, { height: 600, stages: 1, engines: 1, fins: 3, legs: false }], ["rocket", /\bnew glenn\b/, { height: 98000, stages: 2, engines: 7, legs: true }],
  ["satellite", /\b(cubesat|sputnik)\b/, { size: 300, panels: 1 }], ["dish", /\bradio telescope\b/, { diameter: 25000 }], ["jet", /\bturbojet\b/, { fanDiameter: 900 }],
];
// words that switch a true/false option on
const BOOLS = { offroad: /off-?road|chunky|mud|knobby|4x4|all-?terrain/, shock: /shock|coilover|damper/, legs: /landing legs?|reusable|legs/, trailer: /trailer/, desk: /desk|drawers?/, fan: /fan/, pair: /pair|two gears|meshing|gear train|gears\b/, dish: /dish|antenna/, vacuum: /vacuum|space-?optimi[sz]ed/ };
// words that name a count
const COUNTS = { engines: /engines?|motors?(?! cycle)/, stages: /stages?/, boosters: /boosters?/, fins: /fins?/, arms: /arms?|rotors?|props?|propellers?|motors?/, blades: /blades?|bladed/, spokes: /spokes?|spoked/, teeth: /teeth|tooth|toothed/, panels: /panels?/, holes: /holes?/, turns: /turns?|coils?/, tips: /tips?|tailpipes?|pipes?/, cylinders: /cylinders?|cyl/ };
const NUMWORD = { one: 1, single: 1, two: 2, twin: 2, dual: 2, double: 2, three: 3, triple: 3, four: 4, quad: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12 };
const NUM = "(\\d+(?:\\.\\d+)?|" + Object.keys(NUMWORD).join("|") + ")";
const num = (s) => (s in NUMWORD ? NUMWORD[s] : parseFloat(s));
const COLORS = { red: "#d8262f", crimson: "#b0122a", maroon: "#7a1524", orange: "#f28c1b", amber: "#f2a516", yellow: "#f2c90f", gold: "#d9a52b", golden: "#d9a52b", lime: "#8fd93a", green: "#2ea84a", olive: "#6b7a2e", teal: "#159a9a", cyan: "#27c7e6", turquoise: "#2ad1c4", aqua: "#2ad1c4",
  blue: "#1f5fd0", navy: "#16264f", "sky blue": "#5ab4f5", "light blue": "#7ec8f7", "dark blue": "#122a66", "dark green": "#1c5a2e", "dark red": "#8c1420", "hot pink": "#ff3f9a", "neon green": "#39ff14", "neon pink": "#ff2fb3", "neon blue": "#2f7bff", "matte black": "#17181c",
  purple: "#7a3fd1", violet: "#8a4fe0", magenta: "#d42fc0", pink: "#f47ce8", brown: "#7a4a24", tan: "#c9a26a", beige: "#d9c7a0", white: "#f2f2f4", black: "#17181c", grey: "#8a9099", gray: "#8a9099", silver: "#c9ced6", chrome: "#dfe3e8", bronze: "#b0763a", copper: "#c4713a", wood: "#9a6a3c", wooden: "#9a6a3c" };
const COLOR_RE = new RegExp("(?:#([0-9a-f]{6})\\b|\\b(" + Object.keys(COLORS).sort((a, b) => b.length - a.length).join("|") + ")\\b)", "g");
const SECONDARY = /^\s*(stripes?|striped|accents?|trim|glow\w*|rims?|fins?|calipers?|emblem|stitch\w*|details?|bands?|highlights?|energy|blade glow)\b/;
const SIZEWORD = [[/\b(tiny|micro|miniature|pocket)\b/, 0.4], [/\b(small|little|mini|compact|short)\b/, 0.65], [/\b(huge|giant|massive|enormous|gigantic|colossal|mega)\b/, 1.8], [/\b(big|large|long|tall)\b/, 1.35]];
const UNIT = { mm: 1, cm: 10, m: 1000, meter: 1000, meters: 1000, metre: 1000, metres: 1000, ft: 304.8, feet: 304.8, foot: 304.8, in: 25.4, inch: 25.4, inches: 25.4, '"': 25.4 };
const DIM = { length: ["length", "height", "size", "diameter", "reach", "width"], height: ["height", "length", "size"], width: ["width", "diameter", "size", "length"], diameter: ["diameter", "exitDiameter", "fanDiameter", "size", "width"] };

function lev(a, b) { if (Math.abs(a.length - b.length) > 2) return 9; const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }
const has = (q, k) => q.includes(" " + k + " ") || q.includes(" " + k + "s ") || q.includes(" " + k + "es ");

// which template is this text about? Exact words first, then a typo-tolerant pass ("helicoptr", "moterbike").
function matchTemplate(q) {
  let best = null, score = 0;
  for (const t of TEMPLATES) for (const k of t.keys.concat(ALIAS[t.id] || [])) if (has(q, k) && k.length > score) { best = t; score = k.length; }
  if (best) return { t: best, sure: true };
  const words = q.trim().split(" ").filter((w) => w.length >= 5); let bd = 9;
  for (const t of TEMPLATES) for (const k of t.keys) { if (k.includes(" ") || k.length < 5) continue; for (const w of words) { const d = lev(w, k); if (d < bd && d <= (k.length >= 8 ? 2 : 1)) { bd = d; best = t; } } }
  return best ? { t: best, sure: true, typo: true } : null;
}

// read sizes, counts, colours and options for one template out of the text
function readParams(t, q) {
  const P = {}, keys = Object.keys(t.params), isNum = (k) => typeof t.params[k][0] === "number", isHex = (k) => typeof t.params[k][0] === "string" && !Array.isArray(t.params[k][0]);
  for (const [id, re, p] of HINTS) if (id === t.id && re.test(q)) for (const k in p) if (!(k in P)) P[k] = p[k];
  for (const k of keys) { const def = t.params[k][0];
    if (Array.isArray(def)) { if (!(k in P)) for (const opt of def) if (has(q, opt)) { P[k] = opt; break; } }
    else if (typeof def === "boolean") { const re = BOOLS[k] || new RegExp(k); if (new RegExp("\\b(no|without|minus|w/o)\\s+(?:a |an |the |any )?(?:" + re.source + ")").test(q)) P[k] = false; else if (new RegExp("\\b(?:" + re.source + ")").test(q) && !def) P[k] = true; }
    else if (isNum(k) && COUNTS[k]) { const m = q.match(new RegExp("\\b" + NUM + "[- ]?(?:" + COUNTS[k].source + ")\\b")); if (m) P[k] = num(m[1]); else if (new RegExp("\\b(no|without)\\s+(?:" + COUNTS[k].source + ")\\b").test(q) && t.params[k][1] === 0) P[k] = 0; }
  }
  // real measurements: "2 m long", "30cm", "12 inch diameter"
  let sized = false; const dimRe = /(\d+(?:\.\d+)?)\s?(mm|cm|meters?|metres?|m|ft|feet|foot|inch(?:es)?|")(?:\s+(long|length|tall|high|height|wide|width|diameter|across|dia))?(?= )/g; let m;
  while ((m = dimRe.exec(q))) { const mm = parseFloat(m[1]) * UNIT[m[2]], w = m[3] || "", axis = /tall|high|height/.test(w) ? "height" : /wide|width/.test(w) ? "width" : /dia|across/.test(w) ? "diameter" : "length";
    const k = DIM[axis].find((c) => keys.includes(c) && isNum(c)) || keys.find((c) => isNum(c) && /mm/.test(String(t.params[c][3] || ""))); if (k) { P[k] = mm; sized = true; } }
  if (!sized) for (const [re, f] of SIZEWORD) if (re.test(q)) { const k = keys.find((c) => isNum(c) && /mm/.test(String(t.params[c][3] || "")) && !COUNTS[c]); if (k) P[k] = (P[k] || t.params[k][0]) * f; break; }
  // colours: the first goes on the body, "with green stripes / glow / rims" goes on the second colour
  const hexes = keys.filter(isHex), used = new Set(); COLOR_RE.lastIndex = 0;
  while ((m = COLOR_RE.exec(q))) { const c = m[1] ? "#" + m[1] : COLORS[m[2]], second = SECONDARY.test(q.slice(COLOR_RE.lastIndex));
    const k = (second && hexes.slice(1).find((h) => !used.has(h))) || hexes.find((h) => !used.has(h)); if (k) { P[k] = c; used.add(k); } }
  return cleanParams(t, P);
}

/* ---------- the brain's own designs, for things no template covers ---------- */
const s = (name, shape, dims, position = [0, 0, 0], rotation = [0, 0, 0], o = {}) => ({ name, shape, dims, position, rotation, ...o });
const bx = (n, w, h, d, p, r, o) => s(n, "box", { width: w, height: h, depth: d }, p, r, o), cy = (n, rt, rb, h, p, r, o) => s(n, "cylinder", { radiusTop: rt, radiusBottom: rb, height: h }, p, r, o);
const sp = (n, r, p, o) => s(n, "sphere", { radius: r }, p, [0, 0, 0], o), to = (n, R, t, p, r, o) => s(n, "torus", { radius: R, tube: t }, p, r, o), la = (n, profile, p, r, o) => s(n, "lathe", { profile }, p, r, o);
const OWN = [
  { re: /\b(house|home|cottage|cabin|hut|barn)\b/, name: "Little House", material: "plastic", description: "A small house with a pitched roof, door, windows and a chimney.", make: (c) => [
    bx("Walls", 6000, 2800, 4600, [0, 1400, 0], [0, 0, 0], { color: c || "#e9dcc3" }), bx("Foundation", 6400, 240, 5000, [0, 120, 0], [0, 0, 0], { color: "#8a9099" }),
    s("Roof", "extrude", { points: [[-3400, 0], [3400, 0], [0, 2100]], height: 5000 }, [0, 2800, 0], [-90, 0, 0], { color: "#a3352e" }), bx("Chimney", 620, 1700, 620, [1700, 4200, -900], [0, 0, 0], { color: "#8c5a44" }),
    bx("Door", 950, 2000, 90, [0, 1000, 2330], [0, 0, 0], { color: "#6b4226" }), sp("Door knob", 55, [320, 1000, 2400], { material: "gold" }), bx("Window", 1000, 1000, 90, [1900, 1650, 2330], [0, 0, 0], { material: "glass", mirror: "x" }),
    bx("Window sill", 1200, 90, 200, [1900, 1100, 2380], [0, 0, 0], { color: "#f2f2f4", mirror: "x" }), bx("Side window", 90, 1000, 1200, [3030, 1650, 0], [0, 0, 0], { material: "glass", mirror: "x" }), bx("Step", 1500, 180, 600, [0, 90, 2700], [0, 0, 0], { color: "#8a9099" })] },
  { re: /\b(tree|pine|oak|christmas tree|fir)\b/, name: "Tree", material: "plastic", description: "A tree with a tapered trunk and layered foliage.", make: (c, q) => /pine|fir|christmas/.test(q) ? [
    cy("Trunk", 160, 220, 1400, [0, 700, 0], [0, 0, 0], { color: "#6b4226" }), cy("Lower boughs", 0, 1500, 1900, [0, 1900, 0], [0, 0, 0], { color: c || "#1c5a2e" }), cy("Middle boughs", 0, 1150, 1600, [0, 2900, 0], [0, 0, 0], { color: c || "#237038" }),
    cy("Top boughs", 0, 800, 1400, [0, 3800, 0], [0, 0, 0], { color: c || "#2b8443" }), sp("Star", 150, [0, 4560, 0], { material: "gold" })] : [
    cy("Trunk", 220, 340, 2600, [0, 1300, 0], [0, 0, 0], { color: "#6b4226" }), cy("Branch", 90, 130, 1300, [500, 2700, 0], [0, 0, -50], { color: "#6b4226", repeat: { count: 3, radius: 0 } }), sp("Crown", 1500, [0, 3900, 0], { color: c || "#2ea84a" }),
    sp("Crown lobe", 1000, [1100, 3400, 300], { color: c || "#278f40" }), sp("Crown lobe 2", 950, [-1000, 3500, -400], { color: c || "#34b455" }), sp("Crown lobe 3", 900, [100, 3300, -1100], { color: c || "#278f40" }), cy("Root flare", 340, 520, 300, [0, 150, 0], [0, 0, 0], { color: "#5a371f" })] },
  { re: /\bsnow ?man\b/, name: "Snowman", material: "plastic", description: "Three snowballs, a carrot nose, coal buttons and a top hat.", make: () => [
    sp("Base ball", 520, [0, 480, 0], { color: "#f4f6fa" }), sp("Middle ball", 380, [0, 1180, 0], { color: "#f4f6fa" }), sp("Head", 270, [0, 1720, 0], { color: "#f4f6fa" }), cy("Carrot nose", 0, 45, 260, [0, 1720, 370], [90, 0, 0], { color: "#f28c1b" }),
    sp("Eye", 34, [90, 1800, 240], { color: "#17181c", mirror: "x" }), sp("Button", 40, [0, 1300, 365], { color: "#17181c" }), sp("Button 2", 40, [0, 1120, 378], { color: "#17181c" }), cy("Hat brim", 300, 300, 30, [0, 1950, 0], [0, 0, 0], { color: "#17181c" }),
    cy("Hat", 190, 200, 300, [0, 2110, 0], [0, 0, 0], { color: "#17181c" }), to("Scarf", 250, 60, [0, 1500, 0], [0, 0, 0], { color: "#d8262f" }), cy("Stick arm", 18, 24, 700, [560, 1300, 0], [0, 0, -65], { color: "#6b4226", mirror: "x" })] },
  { re: /\b(ufo|flying saucer|alien ship|saucer)\b/, name: "Flying Saucer", material: "aluminum", description: "A classic flying saucer with a glass dome, light ring and landing legs.", make: (c) => [
    la("Saucer hull", [[0, -420], [900, -400], [2600, -120], [3000, 0], [2600, 140], [1300, 420], [0, 480]], [0, 1500, 0], [0, 0, 0], { color: c || "#c9ced6" }), sp("Glass dome", 1050, [0, 1850, 0], { material: "glass" }),
    to("Rim band", 3000, 90, [0, 1500, 0], [0, 0, 0], { color: "#2b2e34" }), sp("Running light", 120, [0, 1500, 0], { color: "#45f0ff", repeat: { count: 12, radius: 2700 } }), cy("Tractor beam emitter", 520, 700, 240, [0, 1010, 0], [0, 0, 0], { color: "#45f0ff" }),
    cy("Landing leg", 50, 70, 1300, [0, 620, 0], [0, 0, 22], { material: "steel", repeat: { count: 3, radius: 1700 } }), sp("Foot pad", 150, [0, 60, 0], { material: "steel", repeat: { count: 3, radius: 1950 } }), cy("Antenna", 14, 14, 500, [0, 3100, 0], [0, 0, 0], { material: "steel" }), sp("Antenna tip", 60, [0, 3360, 0], { color: "#ff4f5e" })] },
  { re: /\b(humanoid|android|mech|mecha|robot man|walking robot|astronaut|spaceman|person|human|figure|action figure)\b/, name: "Humanoid Robot", material: "aluminum", description: "A standing humanoid robot with jointed arms and legs, visor and antenna.", make: (c, q) => { const body = c || (/astronaut|spaceman/.test(q) ? "#f2f2f4" : "#c9ced6"), jt = "#2b2e34"; return [
    bx("Torso", 520, 620, 300, [0, 1250, 0], [0, 0, 0], { color: body }), bx("Chest panel", 300, 220, 40, [0, 1340, 160], [0, 0, 0], { color: "#27c7e6" }), bx("Pelvis", 420, 200, 260, [0, 860, 0], [0, 0, 0], { color: jt }),
    sp("Head", 190, [0, 1790, 0], { color: body }), bx("Visor", 250, 90, 60, [0, 1810, 160], [0, 0, 0], { color: /astronaut|spaceman/.test(q) ? "#d9a52b" : "#45f0ff" }), cy("Neck", 70, 70, 100, [0, 1600, 0], [0, 0, 0], { color: jt }), cy("Antenna", 10, 10, 200, [120, 2040, 0], [0, 0, 0], { material: "steel" }),
    sp("Shoulder", 110, [340, 1480, 0], { color: jt, mirror: "x" }), s("Upper arm", "capsule", { radius: 70, length: 300 }, [360, 1270, 0], [0, 0, 0], { color: body, mirror: "x" }), sp("Elbow", 75, [360, 1060, 0], { color: jt, mirror: "x" }),
    s("Forearm", "capsule", { radius: 62, length: 280 }, [360, 860, 40], [12, 0, 0], { color: body, mirror: "x" }), sp("Hand", 80, [360, 660, 80], { color: jt, mirror: "x" }), s("Thigh", "capsule", { radius: 90, length: 300 }, [130, 600, 0], [0, 0, 0], { color: body, mirror: "x" }),
    sp("Knee", 85, [130, 390, 0], { color: jt, mirror: "x" }), s("Shin", "capsule", { radius: 78, length: 260 }, [130, 200, 0], [0, 0, 0], { color: body, mirror: "x" }), bx("Foot", 170, 80, 320, [130, 40, 50], [0, 0, 0], { color: jt, mirror: "x" }), bx("Backpack", 380, 440, 160, [0, 1300, -220], [0, 0, 0], { color: jt })]; } },
  { re: /\b(space station|orbital station|iss|station zero)\b/, name: "Space Station", material: "aluminum", description: "An orbital station: spinning habitat ring, central hub, solar wings and a docking port.", make: (c) => [
    cy("Central hub", 900, 900, 5200, [0, 0, 0], [0, 0, 0], { color: c || "#dfe3e8" }), to("Habitat ring", 5200, 620, [0, 0, 0], [0, 0, 0], { color: c || "#c9ced6" }), bx("Ring spoke", 4300, 260, 260, [0, 0, 0], [0, 0, 0], { material: "steel", repeat: { count: 4, radius: 2900 } }),
    bx("Ring window", 60, 180, 420, [0, 0, 0], [0, 0, 0], { color: "#45f0ff", repeat: { count: 24, radius: 5830 } }), bx("Solar wing", 6500, 40, 1900, [5200, 3300, 0], [0, 0, 0], { color: "#16264f", mirror: "x" }), cy("Wing boom", 110, 110, 4000, [2000, 3300, 0], [0, 0, 90], { material: "steel", mirror: "x" }),
    cy("Truss mast", 240, 240, 2200, [0, 3300, 0], [0, 0, 0], { material: "steel" }), cy("Docking port", 520, 700, 700, [0, -2950, 0], [0, 0, 0], { color: "#2b2e34" }), to("Docking collar", 560, 70, [0, -3300, 0], [0, 0, 0], { material: "gold" }),
    la("Comms dish", [[0, 0], [300, 60], [600, 220], [800, 480]], [0, 4500, 0], [0, 0, 0], { color: "#f2f2f4" }), sp("Core light", 240, [0, 2750, 0], { color: "#f47ce8" })] },
  { re: /\b(castle|fortress|tower|keep)\b/, name: "Castle", material: "plastic", description: "A stone castle: four corner towers, walls with battlements, a gate and a keep.", make: (c) => { const st = c || "#a9a59a"; return [
    bx("Courtyard", 9000, 200, 9000, [0, 100, 0], [0, 0, 0], { color: "#6f8a4a" }), cy("Corner tower", 900, 950, 5200, [3800, 2600, 3800], [0, 0, 0], { color: st, mirror: "xz" }), cy("Tower roof", 0, 1050, 1500, [3800, 5950, 3800], [0, 0, 0], { color: "#a3352e", mirror: "xz" }),
    bx("Front wall", 7600, 3200, 500, [0, 1600, 3800], [0, 0, 0], { color: st, mirror: "z" }), bx("Side wall", 500, 3200, 7600, [3800, 1600, 0], [0, 0, 0], { color: st, mirror: "x" }), bx("Battlement", 420, 420, 560, [-3000, 3410, 3800], [0, 0, 0], { color: st, mirror: "z", array: { count: 9, step: [750, 0, 0] } }),
    bx("Gate", 1300, 2000, 120, [0, 1000, 4080], [0, 0, 0], { color: "#5a371f" }), bx("Keep", 2800, 4600, 2800, [0, 2300, -600], [0, 0, 0], { color: st }), cy("Keep roof", 0, 2100, 1700, [0, 5450, -600], [0, 45, 0], { color: "#a3352e" }), cy("Flag pole", 30, 30, 1500, [0, 7000, -600], [0, 0, 0], { material: "steel" }), bx("Flag", 700, 420, 20, [370, 7500, -600], [0, 0, 0], { color: "#f2c90f" })]; } },
  { re: /\b(planet|saturn planet|ringed planet|globe|earth|moon|mars planet|world)\b/, name: "Ringed Planet", material: "plastic", description: "A planet with cloud bands, a tilted ring system and a small moon.", make: (c, q) => /earth|globe|world/.test(q) ? [
    sp("Ocean", 1000, [0, 1400, 0], { color: "#1f5fd0" }), sp("Continent", 520, [520, 1700, 430], { color: "#2ea84a" }), sp("Continent 2", 480, [-560, 1300, 420], { color: "#3aa052" }), sp("Continent 3", 430, [-100, 1800, -640], { color: "#2ea84a" }), sp("Ice cap", 330, [0, 2110, 0], { color: "#f2f2f4" }),
    cy("Axis", 24, 24, 2600, [0, 1400, 0], [0, 0, 0], { material: "steel" }), to("Stand ring", 1120, 34, [0, 1400, 0], [90, 0, 0], { material: "gold" }), cy("Stand base", 420, 520, 120, [0, 60, 0], [0, 0, 0], { color: "#2b2e34" })] : [
    sp("Planet", 1000, [0, 1500, 0], { color: c || "#d9a56a" }), to("Cloud band", 960, 110, [0, 1700, 0], [0, 0, 0], { color: "#c98d52" }), to("Cloud band 2", 985, 90, [0, 1380, 0], [0, 0, 0], { color: "#e8c08a" }),
    s("Inner ring", "tube", { outerRadius: 1750, innerRadius: 1300, height: 14 }, [0, 1500, 0], [0, 0, 18], { color: "#e8d8b0" }), s("Outer ring", "tube", { outerRadius: 2200, innerRadius: 1850, height: 14 }, [0, 1500, 0], [0, 0, 18], { color: "#b89a6a" }),
    sp("Moon", 170, [2300, 2500, 600], { color: "#c9ced6" }), cy("Stand post", 40, 40, 520, [0, 300, 0], [0, 0, 0], { material: "steel" }), cy("Stand base", 420, 520, 120, [0, 60, 0], [0, 0, 0], { color: "#2b2e34" })] },
  { re: /\b(trophy|cup trophy|award|medal)\b/, name: "Trophy", material: "gold", description: "A winner's cup with two handles on a stepped base.", make: () => [
    la("Cup", [[0, 0], [40, 10], [50, 60], [120, 160], [150, 300], [140, 310], [100, 170], [0, 60]], [0, 190, 0], [0, 0, 0], { material: "gold" }), cy("Stem", 22, 40, 110, [0, 145, 0], [0, 0, 0], { material: "gold" }),
    to("Handle", 70, 12, [165, 380, 0], [90, 0, 0], { material: "gold", mirror: "x" }), cy("Base top", 80, 90, 40, [0, 75, 0], [0, 0, 0], { color: "#17181c" }), bx("Base", 220, 55, 220, [0, 28, 0], [0, 0, 0], { color: "#17181c" }), bx("Plaque", 120, 30, 6, [0, 28, 112], [0, 0, 0], { material: "gold" }), sp("Star", 26, [0, 520, 0], { material: "gold" })] },
  { re: /\b(dumbbell|barbell|weights?|kettlebell)\b/, name: "Dumbbell", material: "steel", description: "A dumbbell with a knurled grip and stacked weight plates.", make: (c) => [
    cy("Grip", 15, 15, 150, [0, 100, 0], [0, 0, 90], { material: "steel" }), cy("Inner plate", 85, 85, 30, [95, 100, 0], [0, 0, 90], { color: c || "#17181c", mirror: "x" }), cy("Outer plate", 100, 100, 34, [130, 100, 0], [0, 0, 90], { color: c || "#17181c", mirror: "x" }),
    cy("Collar", 26, 26, 22, [160, 100, 0], [0, 0, 90], { material: "steel", mirror: "x" }), to("Grip ring", 16, 2.5, [-45, 100, 0], [0, 0, 90], { material: "steel", array: { count: 7, step: [15, 0, 0] } })] },
];
const SHAPES = [[/\b(cube|box|crate|block|brick)\b/, "Cube", () => [bx("Cube", 200, 200, 200, [0, 100, 0])]], [/\b(ball|sphere|orb)\b/, "Sphere", () => [sp("Sphere", 120, [0, 120, 0])]], [/\b(donut|doughnut|ring|torus)\b/, "Ring", () => [to("Ring", 110, 40, [0, 40, 0])]],
  [/\b(pyramid)\b/, "Pyramid", () => [s("Pyramid", "cylinder", { radiusTop: 0, radiusBottom: 160, height: 220, sides: 4 }, [0, 110, 0], [0, 45, 0])]], [/\b(cone)\b/, "Cone", () => [cy("Cone", 0, 110, 240, [0, 120, 0])]], [/\b(cylinder|pipe|tube|rod|pillar|column)\b/, "Cylinder", () => [cy("Cylinder", 70, 70, 260, [0, 130, 0])]]];
function ownDesign(q, prompt) {
  COLOR_RE.lastIndex = 0; const m = COLOR_RE.exec(q), c = m ? (m[1] ? "#" + m[1] : COLORS[m[2]]) : null;
  for (const d of OWN) if (d.re.test(q)) return { name: d.name, description: d.description, material: d.material, assemblyRotation: [0, 0, 0], parts: d.make(c, q) };
  for (const [re, name, make] of SHAPES) if (re.test(q)) { const parts = make(); if (c) parts[0].color = c; return { name, description: "A basic " + name.toLowerCase() + ", ready to print.", material: "plastic", assemblyRotation: [0, 0, 0], parts }; }
  return null;
}

const strip = (t) => t.replace(/^\s*(please\s+)?(can you\s+)?(make|build|design|create|give|show|generate|print)\s+(me\s+)?/i, "").replace(/^\s*(a|an|the|some|my)\s+/i, "").trim();
function one(text) { const q = norm(text), hit = matchTemplate(q); return hit ? { template: hit.t.id, params: readParams(hit.t, q), typo: hit.typo } : null; }

// Design a whole request. Returns { template, params, extras, name, description } for a template build,
// { part } for one of the brain's own designs, or null when it has no idea (the caller can then ask an outside AI or pick the nearest thing).
export function design(prompt) {
  const raw = strip(String(prompt || "")).slice(0, 140), q = norm(raw); if (!q.trim()) return null;
  const g = guard(raw); if (g) return g;
  // several objects: "X holding Y", "X on top of Y", "X next to Y"
  let main = null, extras = [];
  const whole = matchTemplate(q), wholeKey = whole && whole.t.keys.find((k) => has(q, k) && / (and|on|with) /.test(" " + k + " "));
  if (!wholeKey) {
    let m;
    if ((m = raw.match(/^(.*?)\b(?:holding|carrying|wielding|gripping|grabbing)\b(.*)$/i))) { main = one(m[1]); if (main) m[2].split(/\band\b|,/i).forEach((x) => { const e = one(x); if (e) extras.push({ ...e, place: "held" }); }); }
    else if ((m = raw.match(/^(.*?)\b(?:on top of|riding on|sitting on|parked on|standing on|on the back of|on the roof of)\b(.*)$/i))) { const base = one(m[2]), up = one(m[1]); if (base && up) { main = base; extras.push({ ...up, place: "on" }); } }
    else if ((m = raw.match(/^(.*?)\b(?:next to|beside|alongside|and|plus)\b(.*)$/i))) { const a = one(m[1]), b = one(m[2]); if (a && b && (a.template !== b.template || /\band\b/i.test(raw))) { main = a; m[2].split(/\band\b|,|\bplus\b/i).forEach((x) => { const e = one(x); if (e) extras.push({ ...e, place: "beside" }); }); } }
  }
  if (!main) { main = one(raw); extras = []; }
  const own = ownDesign(q, raw);
  if (own && (!main || main.typo || /\b(planet|humanoid|android|mecha?|astronaut|spaceman|snow ?man)\b/.test(q))) return { part: { ...own, name: title(raw) || own.name }, source: "brain", confident: true };
  if (!main) return null;
  return { template: main.template, params: main.params, extras: extras.slice(0, 3).map((e) => ({ template: e.template, params: e.params, place: e.place })), name: title(raw), source: "brain", confident: true };
}

// When nothing matches at all: the closest thing the Garage does know, so the user never gets a random part.
export function nearest(prompt) {
  const words = norm(prompt).trim().split(" ").filter((w) => w.length >= 3); let best = null, bs = 0;
  for (const t of TEMPLATES) { const bag = (t.keys.join(" ") + " " + t.about + " " + t.title).toLowerCase(); let sc = 0; for (const w of words) if (bag.includes(w)) sc += w.length; if (sc > bs) { bs = sc; best = t; } }
  return best ? { template: best.id, params: readParams(best, norm(prompt)), extras: [], source: "brain", confident: false } : null;
}
export function buildSpec(d) { // turn a design() result into the spec the bench renders
  if (!d) return null; if (d.part) return d.part;
  const spec = makeFromTemplate(d.template, d.params, d); if (!spec) return null;
  if (d.extras && d.extras.length) spec.attachments = d.extras.map((e) => ({ spec: makeFromTemplate(e.template, e.params, {}), place: e.place })).filter((a) => a.spec);
  return spec;
}
export const knows = (id) => Boolean(BY_ID[id]);
