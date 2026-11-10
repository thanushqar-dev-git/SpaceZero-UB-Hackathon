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
/* ---------- everyday objects: kitchen, clothes, home, tech, music, outdoors, toys, tools, small animals ---------- */
// Fronts face +Z (towards the bench camera), widths run along X. Entries marked win:true beat a template when their word comes first ("teddy bear" over "bear").
const Z = [0, 0, 0], K = "#17181c", W = "#f2f2f4", DG = "#2b2e34", ST = "#c9ced6", WD = "#9a6a3c", DW = "#6b4226";
const sh = (hex, f) => "#" + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f))).toString(16).padStart(2, "0")).join("");
const cap = (n, r, len, p, rot, o) => s(n, "capsule", { radius: r, length: len }, p, rot, o), tb = (n, ro, ri, h, p, rot, o) => s(n, "tube", { outerRadius: ro, innerRadius: ri, height: h }, p, rot, o);
const lo = (n, stations, p, rot, o) => s(n, "loft", { stations }, p, rot, o), pf = (n, points, depth, round, p, rot, o) => s(n, "profile", { points, depth, round }, p, rot, o), ex = (n, points, height, p, rot, o) => s(n, "extrude", { points, height }, p, rot, o);
// part of a ring. Rotation [-90,0,0] = arch over the top, [90,0,0] = hanging loop, [0,90,90] = a "D" bulging to +X
const arc = (n, R, t, deg, p, rot, o) => s(n, "torus", { radius: R, tube: t, arc: deg }, p, rot, o);
const rrect = (w, h, r) => { r = Math.min(r, w / 2, h / 2); const pts = []; for (const [cx, cy0, a0] of [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 90], [-w / 2 + r, -h / 2 + r, 180], [w / 2 - r, -h / 2 + r, 270]]) for (let i = 0; i <= 4; i++) { const a = (a0 + i * 22.5) * Math.PI / 180; pts.push([cx + r * Math.cos(a), cy0 + r * Math.sin(a)]); } return pts; };
const oval = (rx, rz, cx = 0, cz = 0, n = 20) => Array.from({ length: n }, (_, i) => [cx + rx * Math.cos(i / n * 2 * Math.PI), cz + rz * Math.sin(i / n * 2 * Math.PI)]);
const ellip = (r, hy, n = 14) => Array.from({ length: n + 1 }, (_, i) => [r * Math.sin(i / n * Math.PI), -hy * Math.cos(i / n * Math.PI)]);
// egg = a ball squashed or stretched along its axis; rb/rt/rs = soft-cornered blocks whose rounded outline faces the front / the top / the side
const eg = (n, r, hy, p, rot, o) => la(n, ellip(r, hy), p, rot, o);
const rb = (n, w, h, d, r, p, rot, o) => pf(n, rrect(w, h, r), d, Math.min(r * .6, d * .3), p, rot, o);
const rt = (n, w, d, h, r, p, o) => pf(n, rrect(w, d, r), h, Math.min(r * .6, h * .3), p, [-90, 0, 0], o);
const rs = (n, d, h, w, r, p, o) => pf(n, rrect(d, h, r), w, Math.min(r * .6, w * .3), p, [0, 90, 0], o);
const EVERYDAY = [
  /* ----- kitchen ----- */
  { re: /\b(fridge|refrigerator|freezer|icebox)s?\b/, name: "Fridge", material: "paint", description: "A two-door fridge freezer with bar handles and an ice dispenser.", make: (c) => { const b = c || "#dfe3e8"; return [
    bx("Kick plate", 660, 30, 600, [0, 15, 0], Z, { color: DG }), rb("Cabinet", 700, 1750, 640, 30, [0, 905, -10], Z, { color: sh(b, .9) }),
    rb("Freezer door", 692, 545, 44, 24, [0, 1492, 330], Z, { color: b }), rb("Fridge door", 692, 1160, 44, 24, [0, 625, 330], Z, { color: b }),
    cap("Freezer handle", 14, 260, [-285, 1420, 366], Z, { material: "steel" }), cap("Fridge handle", 14, 420, [-285, 920, 366], Z, { material: "steel" }),
    rb("Ice dispenser", 170, 240, 8, 14, [110, 1480, 354], Z, { color: DG }), bx("Dispenser tray", 120, 14, 30, [110, 1385, 362], Z, { material: "steel" }), bx("Badge", 80, 16, 4, [230, 1130, 353], Z, { material: "steel" })]; } },
  { re: /\bmicrowaves?( oven)?\b/, name: "Microwave", material: "plastic", description: "A countertop microwave with a window door, keypad, dial and clock display.", make: (c) => { const b = c || "#d9dde2"; return [
    cy("Foot", 14, 14, 10, [200, 5, 130], Z, { color: K, mirror: "xz" }), rb("Case", 500, 290, 360, 14, [0, 155, 0], Z, { color: b }), rb("Door", 350, 262, 10, 10, [-65, 155, 183], Z, { color: K }),
    rb("Window", 270, 180, 6, 8, [-80, 155, 187], Z, { color: "#3a4a5e" }), cap("Door handle", 7, 190, [90, 155, 196], Z, { material: "steel" }), rb("Control panel", 118, 262, 10, 10, [181, 155, 183], Z, { color: DG }),
    bx("Display", 86, 30, 4, [181, 255, 189], Z, { color: "#39ff88" }), bx("Button row", 22, 16, 5, [155, 210, 189], Z, { color: ST, array: { count: 3, step: [26, 0, 0] } }), bx("Button row 2", 22, 16, 5, [155, 185, 189], Z, { color: ST, array: { count: 3, step: [26, 0, 0] } }),
    bx("Button row 3", 22, 16, 5, [155, 160, 189], Z, { color: ST, array: { count: 3, step: [26, 0, 0] } }), cy("Dial", 26, 26, 16, [181, 85, 194], [90, 0, 0], { material: "steel" })]; } },
  { re: /\b(oven|stove|cooker|hob)s?\b/, name: "Oven", material: "paint", description: "A kitchen stove: four burners, control knobs, an oven door with a window and a drawer.", make: (c) => { const b = c || "#e6e8ec"; return [
    bx("Plinth", 560, 40, 540, [0, 20, 0], Z, { color: DG }), rb("Body", 600, 840, 580, 10, [0, 460, 0], Z, { color: b }), rt("Cooktop", 612, 600, 24, 10, [0, 892, 0], { color: K }),
    tb("Burner", 85, 55, 10, [150, 908, 140], Z, { color: "#5a5f68", mirror: "xz" }), cy("Burner cap", 40, 40, 14, [150, 909, 140], Z, { color: "#3a3d44", mirror: "xz" }), rb("Splashback", 600, 120, 40, 10, [0, 964, -270], Z, { color: b }),
    cy("Knob", 20, 20, 24, [-200, 964, -240], [90, 0, 0], { color: DG, array: { count: 5, step: [100, 0, 0] } }), rb("Oven door", 548, 500, 24, 12, [0, 430, 300], Z, { color: sh(b, .93) }), rb("Oven window", 380, 250, 8, 10, [0, 410, 313], Z, { color: "#1b2230" }),
    cap("Door handle", 12, 400, [0, 630, 326], [0, 0, 90], { material: "steel" }), rb("Drawer", 548, 110, 24, 10, [0, 105, 300], Z, { color: sh(b, .93) }), cap("Drawer handle", 8, 200, [0, 125, 320], [0, 0, 90], { material: "steel" })]; } },
  { re: /\btoasters?\b/, name: "Toaster", material: "paint", description: "A two-slice pop-up toaster with toast in the slots, a lever and a browning dial.", make: (c) => [
    bx("Base", 264, 12, 146, [0, 6, 0], Z, { color: K }), rb("Body", 280, 180, 156, 44, [0, 100, 0], Z, { color: c || "#e2574c" }), bx("Slot", 210, 6, 28, [0, 188.5, 32], Z, { color: K, mirror: "z" }),
    rb("Toast", 124, 124, 16, 22, [0, 205, 32], Z, { color: "#e0a85a", mirror: "z" }), bx("Lever slot", 4, 100, 14, [141, 105, 0], Z, { color: K }), bx("Lever", 24, 16, 40, [151, 140, 0], Z, { color: K }),
    cy("Dial", 15, 15, 10, [143, 75, 40], [0, 0, 90], { material: "steel" })] },
  { re: /\b(blender|smoothie maker|liquidi[sz]er|food processor)s?\b/, name: "Blender", material: "plastic", description: "A jug blender: motor base with a dial, a clear jar of smoothie, lid and handle.", make: (c) => { const b = c || "#d8262f"; return [
    la("Motor base", [[0, 0], [95, 0], [100, 10], [92, 95], [72, 125], [0, 125]], Z, Z, { color: b }), cy("Dial", 20, 20, 14, [0, 55, 97], [90, 0, 0], { material: "steel" }), cy("Collar", 62, 72, 18, [0, 134, 0], Z, { color: K }),
    la("Smoothie", [[0, 0], [53, 0], [70, 150], [0, 150]], [0, 152, 0], Z, { color: "#f47ce8" }), la("Jar", [[56, 0], [60, 4], [86, 236], [90, 244], [85, 244], [56, 6], [0, 6]], [0, 143, 0], Z, { material: "glass", color: "#d6eef7" }),
    cy("Lid", 92, 92, 20, [0, 397, 0], Z, { color: K }), cy("Lid cap", 30, 36, 22, [0, 418, 0], Z, { color: b }), arc("Handle", 62, 11, 180, [80, 275, 0], [0, 90, 90], { color: K })]; } },
  { re: /\b(frying ?pan|skillet|wok|sauce ?pan|pan)s?\b/, name: "Frying Pan", material: "steel", description: "A frying pan with a long handle and a fried egg in it.", make: (c) => [
    la("Pan", [[0, 0], [112, 0], [118, 3], [142, 48], [148, 48], [148, 52], [140, 52], [116, 8], [0, 8]], Z, Z, { color: c || "#33363d" }), bx("Handle bracket", 26, 8, 30, [150, 46, 0], Z, { material: "steel" }),
    lo("Handle", [[146, 46, 13, 7, 3], [200, 52, 12, 8, 3], [310, 58, 15, 9, 3], [345, 59, 13, 8, 3], [356, 59, 6, 4, 2]], Z, Z, { color: K }),
    la("Egg white", [[0, 0], [52, 0], [58, 3], [40, 6], [0, 7]], [-15, 8, 10], Z, { color: "#fbfbf6" }), la("Egg yolk", [[0, 0], [20, 0], [19, 8], [10, 14], [0, 16]], [-22, 12, 14], Z, { color: "#f2a516" })] },
  { re: /\b(cutlery|silverware|utensils?|flatware|place setting|(knife|knives)(,| and)? (and )?(fork|spoon)s?|forks?|spoons?)\b/, win: true, name: "Cutlery Set", material: "steel", description: "A place setting: fork, knife and spoon beside a plate on a placemat.", make: (c) => [
    rt("Placemat", 470, 320, 4, 20, [0, 2, 0], { color: c || "#2f6f8f" }), la("Plate", [[0, 0], [70, 0], [125, 14], [130, 14], [72, 4], [0, 4]], [0, 4, 0], Z, { color: W }),
    ex("Fork", [[-7, 110], [7, 110], [4, -5], [13, -35], [13, -105], [9, -105], [9, -50], [5.5, -50], [5.5, -105], [1.8, -105], [1.8, -50], [-1.8, -50], [-1.8, -105], [-5.5, -105], [-5.5, -50], [-9, -50], [-9, -105], [-13, -105], [-13, -35], [-4, -5]], 3, [-175, 5.5, 0], Z, { material: "steel" }),
    ex("Knife", [[-7, 110], [7, 110], [7, 5], [11, 0], [11, -80], [7, -102], [0, -113], [-7, -106], [-7, 5]], 3, [168, 5.5, 0], Z, { material: "steel" }),
    ex("Spoon handle", [[-6, 110], [6, 110], [3.5, -30], [-3.5, -30]], 3, [208, 5.5, 0], Z, { material: "steel" }), ex("Spoon bowl", oval(19, 30, 0, -56), 4, [208, 6, 0], Z, { material: "steel" })] },
  { re: /\b(dinner |side )?plates?\b/, name: "Plate", material: "plastic", description: "A dinner plate with a raised rim and two painted bands.", make: (c) => [
    la("Plate", [[0, 0], [75, 0], [130, 16], [135, 16], [78, 5], [0, 5]], Z, Z, { color: W }), to("Rim band", 128, 1.8, [0, 15.2, 0], Z, { color: c || "#1f5fd0" }), to("Inner band", 104, 1.4, [0, 10.4, 0], Z, { color: c || "#1f5fd0" }),
    to("Well edge", 78, 1, [0, 5.2, 0], Z, { color: "#d9dde2" })] },
  { re: /\bpizzas?\b/, name: "Pizza", material: "plastic", description: "A pepperoni pizza with olives and basil on a serving board.", make: (c) => [
    cy("Board", 178, 178, 8, [0, 4, 0], Z, { color: c || WD }), la("Crust", [[0, 0], [150, 0], [160, 6], [160, 14], [150, 20], [138, 14], [0, 12]], [0, 8, 0], Z, { color: "#d9a45b" }), cy("Cheese", 139, 139, 3, [0, 21.5, 0], Z, { color: "#f6cf5a" }),
    cy("Pepperoni", 17, 17, 3, [0, 24, 0], Z, { color: "#b5302a", repeat: { count: 6, radius: 98 } }), cy("Pepperoni centre", 17, 17, 3, [0, 24, 22], Z, { color: "#b5302a", repeat: { count: 3, radius: 36 } }),
    tb("Olive", 7, 3, 3, [0, 24, 42], Z, { color: K, repeat: { count: 6, radius: 58 } }), ex("Basil leaf", oval(13, 7), 2, [0, 24, -52], [0, 35, 0], { color: "#3aa052", repeat: { count: 4, radius: 92 } })] },
  { re: /\b(ham|cheese|veggie )?burgers?\b/, name: "Burger", material: "plastic", description: "A cheeseburger: sesame bun, patty, cheese, tomato and lettuce.", make: (c) => [
    la("Bottom bun", [[0, 0], [48, 0], [54, 6], [55, 16], [0, 16]], Z, Z, { color: "#d99a4e" }), la("Patty", [[0, 0], [54, 0], [58, 5], [58, 11], [54, 16], [0, 16]], [0, 16, 0], Z, { color: "#5a3320" }),
    bx("Cheese", 104, 3, 104, [0, 33.5, 0], [0, 45, 0], { color: "#f2b90f" }), cy("Tomato", 52, 52, 6, [0, 38, 0], Z, { color: "#d8262f" }), s("Lettuce", "cylinder", { radiusTop: 62, radiusBottom: 60, height: 5, sides: 9 }, [0, 43.5, 0], Z, { color: "#5fbf3a" }),
    la("Top bun", [[0, 0], [52, 0], [57, 7], [55, 22], [44, 34], [26, 42], [0, 45]], [0, 46, 0], Z, { color: c || "#d99a4e" }), sp("Sesame seed", 2.6, [0, 82.5, 0], { color: "#f7ecd0", repeat: { count: 7, radius: 34 } }),
    sp("Sesame seed inner", 2.6, [0, 89.5, 6], { color: "#f7ecd0", repeat: { count: 4, radius: 14 } })] },
  { re: /\bbananas?\b/, name: "Bananas", material: "plastic", description: "A bunch of three curved bananas joined at the stem.", make: (c) => { const b = c || "#f2d21f", st = [[0, 62, 5, 5, 2], [10, 54, 8, 8, 2.5], [32, 36, 15, 15, 3], [65, 24, 18, 18, 3], [100, 19, 19, 19, 3], [135, 23, 18, 18, 3], [170, 35, 15, 15, 3], [192, 50, 8, 8, 2.5], [200, 58, 4, 4, 2]]; return [
    lo("Banana", st, Z, Z, { color: b }), lo("Banana left", st, Z, [0, 17, 0], { color: sh(b, .94) }), lo("Banana right", st, Z, [0, -17, 0], { color: sh(b, .94) }),
    cy("Stem", 8, 11, 30, [-5, 70, 0], [0, 0, 40], { color: "#7a5a1e" }), sp("Tip", 4.5, [200, 58, 0], { color: "#4a3a1a" }), sp("Side tip", 4.5, [191.3, 58, 58.5], { color: "#4a3a1a", mirror: "z" })]; } },
  { re: /\bapples?\b/, name: "Apple", material: "paint", description: "An apple with a stem and a leaf.", make: (c) => [
    la("Apple", [[0, 9], [12, 3], [28, 0], [39, 9], [44, 28], [43, 48], [36, 64], [24, 73], [11, 72], [0, 65]], Z, Z, { color: c || "#d8262f" }), cy("Stem", 2, 2.6, 24, [2, 76, 0], [0, 0, -12], { color: DW }),
    lo("Leaf", [[0, 0, .6, .6, 2], [10, 2, 6, 1.2, 2], [22, 3, 8, 1.2, 2], [34, 2, 4, 1, 2], [40, 0, .6, .6, 2]], [3, 78, 0], [0, 0, 24], { color: "#3aa052" })] },
  { re: /\b(birthday |wedding |cup)?cakes?\b/, name: "Birthday Cake", material: "plastic", description: "A two-tier birthday cake with piped cream, a cherry and lit candles.", make: (c) => { const f = c || "#f7a8c8"; return [
    la("Cake stand", [[0, 0], [60, 0], [70, 6], [20, 12], [18, 30], [130, 36], [132, 42], [0, 42]], Z, Z, { color: W }), cy("Bottom tier", 105, 105, 70, [0, 77, 0], Z, { color: f }), to("Cream ring", 96, 9, [0, 112, 0], Z, { color: "#fffaf0" }),
    sp("Cream scallop", 12, [0, 104, 0], { color: "#fffaf0", repeat: { count: 16, radius: 105 } }), cy("Top tier", 66, 66, 55, [0, 139.5, 0], Z, { color: f }), to("Top cream ring", 58, 8, [0, 167, 0], Z, { color: "#fffaf0" }),
    sp("Top scallop", 9, [0, 160, 0], { color: "#fffaf0", repeat: { count: 12, radius: 66 } }), cy("Candle", 3.5, 3.5, 40, [0, 187, 0], Z, { color: "#27c7e6", repeat: { count: 5, radius: 34 } }),
    cy("Flame", 0, 4, 14, [0, 214, 0], Z, { color: "#f28c1b", repeat: { count: 5, radius: 34 } }), sp("Cherry", 11, [0, 176, 0], { color: "#c8102e" })]; } },
  { re: /\b(ice ?cream( cone)?|gelato|sundae)s?\b/, name: "Ice Cream Cone", material: "plastic", description: "A waffle cone with two scoops and a cherry on top.", make: (c) => { const f = c || "#f7a8c8"; return [
    cy("Waffle cone", 35, 3, 130, [0, 65, 0], Z, { color: "#d9a45b" }), to("Waffle ring", 13, 1.6, [0, 40, 0], Z, { color: "#b9803e" }), to("Waffle ring 2", 20.5, 1.6, [0, 70, 0], Z, { color: "#b9803e" }), to("Waffle ring 3", 27.5, 1.6, [0, 100, 0], Z, { color: "#b9803e" }),
    to("Cone rim", 35, 3.5, [0, 130, 0], Z, { color: "#c98f48" }), sp("Scoop", 40, [0, 152, 0], { color: f }), sp("Scoop drip", 11, [0, 136, 0], { color: f, repeat: { count: 7, radius: 33 } }),
    sp("Top scoop", 33, [0, 203, 0], { color: "#f8ecd0" }), sp("Cherry", 9, [0, 240, 0], { color: "#c8102e" }), cy("Cherry stem", 1, 1, 18, [3, 254, 0], [0, 0, -18], { color: DW })]; } },
  { re: /\b(donut|doughnut)s?\b/, name: "Donut", material: "plastic", description: "A ring donut with icing and sprinkles.", make: (c) => { const spr = (n, col, r, zz, a, y) => cap(n, 1.3, 5, [0, y, zz], [0, a, 90], { color: col, repeat: { count: 6, radius: r } }); return [
    to("Donut", 34, 19, [0, 19, 0], Z, { color: "#d9a45b" }), to("Icing", 34, 19.2, [0, 22, 0], Z, { color: c || "#f47ce8" }),
    spr("Sprinkle", "#f2f2f4", 34, 0, 20, 41.6), spr("Sprinkle blue", "#27c7e6", 27, 8, 80, 40.4), spr("Sprinkle yellow", "#f2c90f", 41, -9, 130, 40.4), spr("Sprinkle green", "#2ea84a", 31, -14, 50, 41.2)]; } },
  /* ----- clothes ----- */
  { re: /\btop ?hats?\b/, name: "Top Hat", material: "plastic", description: "A tall top hat with a curled brim and a satin band.", make: (c) => [
    la("Brim", [[0, 0], [150, 0], [158, 6], [156, 13], [148, 10], [0, 10]], Z, Z, { color: c || "#1f2026" }), cy("Crown", 104, 97, 172, [0, 96, 0], Z, { color: c || "#1f2026" }), tb("Band", 100, 94, 30, [0, 26, 0], Z, { color: "#b0122a" }),
    cy("Crown top", 106, 106, 5, [0, 183, 0], Z, { color: c ? sh(c, .85) : "#2b2d35" })] },
  { re: /\b((cowboy|western|ten gallon) ?hat|stetson|sombrero)s?\b/, name: "Cowboy Hat", material: "plastic", description: "A cowboy hat with a wide upturned brim, creased crown and a star badge.", make: (c) => { const b = c || "#b98a52"; return [
    la("Brim", [[0, 6], [95, 6], [150, 10], [185, 30], [197, 50], [191, 52], [178, 35], [146, 17], [95, 12], [0, 12]], Z, Z, { color: b }), la("Crown", [[98, 10], [96, 55], [88, 98], [72, 120], [50, 126], [28, 114], [0, 104]], Z, Z, { color: b }),
    tb("Band", 100, 95, 18, [0, 24, 0], Z, { color: "#4a2c17" }), s("Star badge", "cylinder", { radiusTop: 13, radiusBottom: 13, height: 5, sides: 5 }, [0, 24, 101], [90, 0, 0], { material: "gold" })]; } },
  { re: /\b(crown|tiara)s?\b/, name: "Crown", material: "gold", description: "A golden crown with eight points, pearls, jewels and a velvet cap.", make: (c) => { const g = c ? { color: c } : { material: "gold" }; return [
    tb("Band", 100, 92, 50, [0, 25, 0], Z, g), to("Lower rim", 97, 6, [0, 3, 0], Z, g), to("Upper rim", 97, 5, [0, 50, 0], Z, g), cy("Point", 0, 17, 72, [0, 86, 0], Z, { ...g, repeat: { count: 8, radius: 95 } }),
    sp("Pearl", 9, [0, 126, 0], { color: "#fbf7ee", repeat: { count: 8, radius: 95 } }), sp("Ruby", 10, [0, 26, 0], { color: "#d8262f", repeat: { count: 4, radius: 99 } }), sp("Sapphire", 10, [70, 26, -70], { color: "#1f5fd0", repeat: { count: 4, radius: 0 } }),
    la("Velvet cap", [[90, 12], [88, 50], [70, 80], [40, 96], [0, 100]], Z, Z, { color: "#8c1420" })]; } },
  { re: /\b(baseball |ball |snapback |trucker )?caps?\b|\bsnapbacks?\b/, name: "Baseball Cap", material: "plastic", description: "A baseball cap with a curved bill, top button and front patch.", make: (c) => { const b = c || "#1f5fd0"; return [
    la("Crown", [[96, 0], [96, 22], [89, 56], [71, 86], [41, 106], [0, 113]], Z, Z, { color: b }), ex("Bill", Array.from({ length: 21 }, (_, i) => [-94 * Math.cos(i / 20 * Math.PI), 40 + 145 * Math.sin(i / 20 * Math.PI)]).concat(Array.from({ length: 11 }, (_, i) => [90 * Math.cos(i / 10 * Math.PI), 40 + 48 * Math.sin(i / 10 * Math.PI)])), 6, [0, 5, 0], [5, 0, 0], { color: c ? sh(c, .75) : "#d8262f" }),
    sp("Button", 9, [0, 112, 0], { color: c ? sh(c, .75) : "#d8262f" }), to("Sweatband", 96, 3.5, [0, 3, 0], Z, { color: sh(b, .7) }), rb("Patch", 46, 32, 5, 8, [0, 58, 87], [-14, 0, 0], { color: W })]; } },
  { re: /\b((wizard|witch|party|bucket|sun|fedora|bowler|hard) ?hat|hat|fedora|bowler)s?\b/, name: "Hat", material: "plastic", description: "A brimmed hat with a band (say wizard hat for a pointed one).", make: (c, q) => /wizard|witch|party/.test(q) ? [
    la("Brim", [[0, 0], [170, 0], [176, 5], [170, 10], [0, 10]], Z, Z, { color: c || "#3b2a78" }), cy("Cone", 0, 96, 330, [0, 175, 0], Z, { color: c || "#3b2a78" }), tb("Band", 93, 86, 26, [0, 27, 0], Z, { color: K }),
    s("Buckle", "tube", { outerRadius: 22, innerRadius: 13, height: 6 }, [0, 27, 92], [90, 0, 0], { material: "gold" }), sp("Star", 9, [0, 170, 50], { material: "gold" }), sp("Star 2", 7, [38, 110, 62], { material: "gold" }), sp("Star 3", 6, [-30, 220, 30], { material: "gold" })] : [
    la("Brim", [[0, 4], [95, 4], [140, 9], [154, 16], [152, 20], [138, 14], [95, 9], [0, 9]], Z, Z, { color: c || "#7a5a3c" }), la("Crown", [[93, 7], [91, 60], [85, 94], [70, 108], [42, 104], [0, 96]], Z, Z, { color: c || "#7a5a3c" }),
    tb("Band", 95, 89, 24, [0, 24, 0], Z, { color: "#2b1d12" }), bx("Band bow", 12, 26, 40, [96, 24, 0], Z, { color: "#2b1d12" })] },
  { re: /\b(boot|wellie|wellington)s?\b/, name: "Boot", material: "rubber", description: "A tall rain boot with a chunky sole and a rolled top.", make: (c) => { const b = c || "#f2c90f"; return [
    lo("Sole", [[-100, 9, 26, 9, 3.5], [-82, 9, 42, 9, 4], [0, 9, 48, 9, 4], [80, 9, 50, 9, 4], [130, 9, 42, 9, 3], [156, 11, 20, 8, 2.5]], Z, Z, { color: K }), bx("Heel", 62, 14, 84, [-66, 3, 0], Z, { color: K }),
    lo("Foot", [[-97, 46, 24, 30, 3], [-82, 50, 40, 36, 3], [-45, 54, 46, 40, 3], [10, 50, 47, 36, 3], [70, 42, 48, 28, 3], [120, 36, 42, 22, 3], [152, 31, 22, 15, 2.5]], Z, Z, { color: b }),
    cy("Shaft", 54, 46, 240, [-45, 190, 0], Z, { color: b }), to("Top roll", 54, 6, [-45, 310, 0], Z, { color: sh(b, .85) }), cy("Lining", 49, 49, 4, [-45, 310, 0], Z, { color: "#3a3d44" }), bx("Pull tab", 8, 40, 30, [-100, 300, 0], Z, { color: sh(b, .75) })]; } },
  { re: /\b(shoe|sneaker|trainer)s?\b/, name: "Sneaker", material: "plastic", description: "A running shoe with a white sole, laces and side stripes.", make: (c) => { const b = c || "#d8262f"; return [
    lo("Sole", [[-146, 12, 28, 12, 3], [-122, 12, 42, 12, 4], [-40, 12, 45, 12, 4], [60, 12, 53, 12, 4], [122, 13, 47, 12, 3], [150, 17, 22, 9, 2.5]], Z, Z, { color: W }),
    lo("Upper", [[-142, 58, 28, 42, 2.5], [-102, 68, 40, 52, 2.5], [-52, 63, 42, 46, 2.5], [0, 52, 44, 35, 2.5], [60, 40, 48, 23, 2.5], [116, 33, 42, 16, 2.5], [146, 28, 20, 9, 2.5]], Z, Z, { color: b }),
    ex("Opening", oval(36, 25), 4, [-80, 113, 0], [0, 0, 8], { color: DG }), bx("Lace", 7, 5, 54, [-4, 88.5, 0], [0, 0, -22], { color: W, array: { count: 5, step: [17, -6.6, 0] } }),
    bx("Side stripe", 9, 44, 5, [-14, 46, 43], [0, 0, -26], { color: W, mirror: "z", array: { count: 3, step: [22, -3, 0.6] } }), bx("Heel tab", 8, 40, 26, [-136, 70, 0], [0, 0, 8], { color: W })]; } },
  { re: /\b(sun ?glasses|eye ?glasses|glasses|spectacles|shades|goggles)\b/, name: "Glasses", material: "plastic", description: "A pair of glasses with round lenses, a bridge and folding arms.", make: (c, q) => { const sun = /sun|shade/.test(q), f = c || (sun ? K : "#3a2416"); return [
    to("Lens rim", 27, 3.2, [33, 34, 0], [90, 0, 0], { color: f, mirror: "x" }), cy("Lens", 26, 26, 2, [33, 34, 0], [90, 0, 0], { color: sun ? "#22262e" : "#b8e2f5", mirror: "x" }),
    arc("Bridge", 9, 2.6, 180, [0, 38, 0], [-90, 0, 0], { color: f }), bx("Hinge", 7, 9, 8, [62, 38, -2], Z, { color: f, mirror: "x" }), cap("Arm", 2.3, 124, [63, 38, -66], [90, 0, 0], { color: f, mirror: "x" }),
    cap("Ear hook", 2.3, 28, [63, 28, -138], [48, 0, 0], { color: f, mirror: "x" })]; } },
  { re: /\b(back ?pack|rucksack|knapsack|school ?bag|book ?bag)s?\b/, name: "Backpack", material: "plastic", description: "A school backpack with a front pocket, zips, side pockets and a grab handle.", make: (c) => { const b = c || "#1f5fd0"; return [
    rb("Body", 300, 430, 160, 70, [0, 215, 0], Z, { color: b }), rb("Front pocket", 220, 190, 50, 36, [0, 130, 82], Z, { color: sh(b, .82) }), bx("Pocket zip", 170, 5, 5, [0, 196, 108], Z, { color: K }),
    bx("Main zip", 230, 6, 6, [0, 320, 80], Z, { color: K }), sp("Zip pull", 8, [112, 314, 84], { material: "steel" }), rb("Logo patch", 56, 34, 4, 8, [0, 368, 79], Z, { color: W }),
    arc("Grab handle", 34, 7, 180, [0, 424, -30], [-90, 0, 0], { color: K }), rb("Side pocket", 26, 130, 100, 12, [150, 105, 0], Z, { color: sh(b, .7), mirror: "x" }), cap("Shoulder strap", 17, 300, [78, 225, -84], Z, { color: K, mirror: "x" })]; } },
  { re: /\b(umbrella|parasol|brolly)s?\b/, name: "Umbrella", material: "plastic", description: "An open umbrella with eight panels, rib tips and a crook handle.", make: (c) => { const b = c || "#d8262f", o8 = (rt2, rb2, h) => ({ radiusTop: rt2, radiusBottom: rb2, height: h, sides: 8 }); return [
    s("Canopy edge", "cylinder", o8(400, 520, 110), [0, 495, 0], Z, { color: b }), s("Canopy", "cylinder", o8(200, 400, 90), [0, 595, 0], Z, { color: sh(b, 1.08) }), s("Canopy top", "cylinder", o8(0, 200, 40), [0, 660, 0], Z, { color: sh(b, 1.15) }),
    sp("Rib tip", 10, [0, 440, 0], { material: "steel", repeat: { count: 8, radius: 520 } }), cy("Shaft", 7, 7, 720, [0, 310, 0], Z, { material: "steel" }), cy("Ferrule", 2, 7, 60, [0, 705, 0], Z, { material: "steel" }),
    arc("Crook handle", 30, 9, 180, [30, -50, 0], [90, 0, 0], { color: WD }), sp("Handle end", 11, [60, -50, 0], { color: WD })]; } },
  /* ----- home ----- */
  { re: /\b(sofa|couch|settee|loveseat)(e?s)?\b/, win: true, name: "Sofa", material: "plastic", description: "A three-seat sofa with plump cushions, rounded arms and wooden feet.", make: (c) => { const b = c || "#5a7fa8"; return [
    cy("Foot", 30, 22, 100, [900, 50, 340], Z, { color: DW, mirror: "xz" }), rb("Base", 1900, 220, 840, 30, [0, 210, 10], Z, { color: sh(b, .85) }), rb("Back", 1900, 540, 220, 70, [0, 560, -330], Z, { color: b }),
    rs("Arm", 900, 480, 230, 110, [960, 340, 0], { color: b, mirror: "x" }), rt("Seat cushion", 600, 640, 150, 60, [-610, 395, 80], { color: sh(b, 1.1), array: { count: 3, step: [610, 0, 0] } }),
    rb("Back cushion", 590, 380, 170, 80, [-610, 650, -180], [-10, 0, 0], { color: sh(b, 1.1), array: { count: 3, step: [610, 0, 0] } }), rb("Throw pillow", 320, 320, 110, 90, [-640, 600, 60], [-18, 0, 12], { color: "#f2c14e" })]; } },
  { re: /\b(bunk )?beds?\b/, name: "Bed", material: "plastic", description: "A double bed with a headboard, mattress, duvet and two pillows.", make: (c) => { const b = c || "#3f6fb5"; return [
    cy("Leg", 40, 34, 150, [720, 75, 980], Z, { color: DW, mirror: "xz" }), bx("Frame", 1560, 180, 2080, [0, 240, 0], Z, { color: WD }), rb("Headboard", 1620, 950, 80, 70, [0, 575, -1070], Z, { color: WD }),
    rb("Footboard", 1620, 380, 60, 50, [0, 290, 1060], Z, { color: WD }), rt("Mattress", 1500, 1980, 220, 60, [0, 440, 0], { color: "#f6f6f2" }), rt("Duvet", 1560, 1330, 130, 50, [0, 525, 330], { color: b }),
    rt("Duvet fold", 1560, 200, 46, 20, [0, 592, -300], { color: sh(b, 1.25) }), rt("Pillow", 620, 400, 140, 110, [375, 600, -740], { color: "#ffffff", mirror: "x" })]; } },
  { re: /\b(book ?shel(f|ves)|book ?cases?|shel(f|ves)|shelving)\b/, win: true, name: "Bookshelf", material: "plastic", description: "A tall bookshelf with five shelves full of books.", make: (c) => { const w = c || WD, pal = ["#b0122a", "#1f5fd0", "#2ea84a", "#f2a516", "#7a3fd1", "#159a9a", "#e8e2d0", "#5a371f"], out = [
    bx("Side panel", 30, 1800, 300, [385, 900, 0], Z, { color: w, mirror: "x" }), bx("Back panel", 800, 1800, 12, [0, 900, -144], Z, { color: sh(w, .7) }), bx("Shelf", 740, 24, 290, [0, 12, 0], Z, { color: w, array: { count: 6, step: [0, 355, 0] } })];
    let k = 3; for (let i = 0; i < 5; i++) { let x = -362; for (let g = 0; g < 4; g++) { k = (k * 7 + 5) % 23; const n = 3 + (k % 3), bw = 30 + (k % 4) * 5, bh = 215 + ((k * 3) % 5) * 22; if (x + n * (bw + 2) > 362) break;
      out.push(bx("Books " + (i * 4 + g + 1), bw, bh, 195 + (k % 3) * 20, [x + bw / 2, 24 + i * 355 + bh / 2, -30 + (k % 3) * 10], Z, { color: pal[(i * 3 + g * 5 + k) % pal.length], array: { count: n, step: [bw + 2, 0, 0] } })); x += n * (bw + 2) + (g === 1 ? 26 : 4); } }
    return out; } },
  { re: /\b(tv|television|telly|flat ?screen|(computer |pc |gaming )?monitor)s?\b/, win: true, name: "Television", material: "plastic", description: "A flat-screen TV on a stand, showing a sunny landscape.", make: (c) => [
    rt("Stand base", 520, 230, 16, 30, [0, 8, 0], { color: DG }), rb("Stand neck", 100, 130, 34, 8, [0, 75, -8], Z, { color: DG }), rb("Panel", 1240, 720, 44, 16, [0, 490, 0], Z, { color: c || K }),
    rb("Screen", 1196, 660, 6, 6, [0, 502, 22], Z, { color: "#5ab4f5" }), pf("Hills", [[-598, -330], [-598, -150], [-420, -60], [-240, -170], [-40, -40], [200, -190], [380, -90], [598, -200], [598, -330]], 6, 0, [0, 502, 24], Z, { color: "#3aa052" }),
    cy("Sun", 70, 70, 6, [330, 690, 24], [90, 0, 0], { color: "#f2c90f" }), bx("Logo", 90, 12, 4, [0, 150, 23], Z, { color: ST }), sp("Power light", 6, [560, 148, 22], { color: "#ff4f5e" })] },
  { re: /\b((alarm|wall|desk|bedside) )?clocks?\b/, rot: [90, 0, 0], name: "Alarm Clock", material: "paint", description: "A twin-bell alarm clock showing ten past ten.", make: (c) => [
    cy("Case", 100, 100, 60, Z, Z, { color: c || "#d8262f" }), cy("Face", 89, 89, 4, [0, 31, 0], Z, { color: "#fbfbf6" }), to("Bezel", 96, 7, [0, 30, 0], Z, { material: "steel" }),
    bx("Hour mark", 16, 3, 5, [0, 34, 0], Z, { color: K, repeat: { count: 12, radius: 72 } }), bx("Minute hand", 78, 4, 6, [27.7, 37, -16], [0, 30, 0], { color: K }), bx("Hour hand", 54, 4, 9, [-18.2, 36, -10.5], [0, 150, 0], { color: K }),
    cy("Hand cap", 7, 7, 10, [0, 37, 0], Z, { material: "steel" }), sp("Bell", 36, [54, 0, -116], { material: "steel", mirror: "x" }), cy("Bell post", 5, 5, 34, [54, 0, -96], [90, 0, 0], { material: "steel", mirror: "x" }),
    arc("Handle", 30, 4.5, 180, [0, 0, -100], [0, 180, 0], { material: "steel" }), cy("Foot", 8, 6, 56, [62, 0, 106], [90, 0, -22], { material: "steel", mirror: "x" })] },
  { re: /\bfans?\b/, not: /\b(fan blades?|turbo ?fan|jet|engines?|radiator|cooling|computer|pc|cpu|propeller|drone|exhaust|turbine)\b/, win: true, rot: [90, 0, 0], name: "Desk Fan", material: "plastic", description: "An electric fan: three blades inside a wire cage, on a pole and a round base.", make: (c) => { const b = c || "#27c7e6"; return [
    ex("Blade", oval(78, 44), 4, [0, 0, 0], [16, 0, 0], { color: b, repeat: { count: 3, radius: 98 } }), cy("Hub", 34, 34, 50, [0, 5, 0], Z, { color: DG }), tb("Cage band", 208, 203, 84, Z, Z, { material: "steel" }),
    to("Front ring", 205, 5, [0, 42, 0], Z, { material: "steel" }), to("Guard ring", 140, 3, [0, 42, 0], Z, { material: "steel" }), to("Guard ring inner", 75, 3, [0, 42, 0], Z, { material: "steel" }),
    cy("Guard wire", 2, 2, 186, [0, 42, 0], [0, 0, 90], { material: "steel", repeat: { count: 16, radius: 110 } }), cy("Badge", 22, 22, 6, [0, 43, 0], Z, { color: b }), cy("Rear wire", 2, 2, 150, [0, -42, 0], [0, 0, 90], { material: "steel", repeat: { count: 16, radius: 130 } }),
    cy("Motor", 46, 58, 110, [0, -95, 0], Z, { color: W }), cy("Pole", 15, 15, 440, [0, -95, 270], [90, 0, 0], { color: W }), cy("Base", 165, 150, 30, [0, -95, 505], [90, 0, 0], { color: W })]; } },
  { re: /\b(front |wooden )?doors?\b/, name: "Door", material: "paint", description: "A panelled front door in its frame with a brass knob and letter slot.", make: (c) => { const b = c || "#a3352e"; return [
    bx("Threshold", 980, 30, 170, [0, 15, 0], Z, { color: "#8a9099" }), bx("Jamb", 70, 2080, 130, [445, 1070, 0], Z, { color: W, mirror: "x" }), bx("Head", 960, 70, 130, [0, 2145, 0], Z, { color: W }),
    rb("Door", 820, 2040, 44, 4, [0, 1050, 0], Z, { color: b }), rb("Upper panel", 290, 800, 12, 14, [180, 1500, 24], Z, { color: sh(b, .86), mirror: "x" }), rb("Lower panel", 290, 640, 12, 14, [180, 500, 24], Z, { color: sh(b, .86), mirror: "x" }),
    bx("Letter slot", 230, 44, 8, [0, 960, 24], Z, { material: "gold" }), cy("Knob plate", 40, 40, 8, [-345, 1020, 24], [90, 0, 0], { material: "gold" }), sp("Knob", 32, [-345, 1020, 58], { material: "gold" })]; } },
  { re: /\bwindows?\b/, name: "Window", material: "plastic", description: "A four-pane window with a sill and a pair of shutters.", make: (c) => { const f = c || W; return [
    bx("Stile", 60, 1200, 90, [470, 600, 0], Z, { color: f, mirror: "x" }), bx("Rail", 880, 60, 90, [0, 30, 0], Z, { color: f, array: { count: 2, step: [0, 1140, 0] } }), bx("Glass", 880, 1080, 8, [0, 600, 0], Z, { color: "#a8dcf5" }),
    bx("Mullion", 30, 1080, 50, [0, 600, 0], Z, { color: f }), bx("Transom", 880, 30, 50, [0, 600, 0], Z, { color: f }), bx("Sill", 1140, 40, 190, [0, -20, 30], Z, { color: f }),
    rb("Shutter", 300, 1200, 30, 6, [652, 600, 10], Z, { color: "#3f7d5a", mirror: "x" }), bx("Shutter slat", 240, 14, 10, [652, 110, 28], Z, { color: "#33684a", mirror: "x", array: { count: 15, step: [0, 70, 0] } })]; } },
  { re: /\b((house|potted|pot|indoor) ?plant|plant ?pot|flower ?pot|planter|plant|cactus|cacti|succulent|flower|daisy|sunflower|tulip)s?\b/, win: true, name: "Potted Plant", material: "plastic", description: "A plant in a terracotta pot on a saucer (try cactus or flower too).", make: (c, q) => { const pot = [
    la("Saucer", [[0, 0], [88, 0], [100, 14], [94, 14], [84, 5], [0, 5]], Z, Z, { color: sh(c || "#c4713a", .85) }), la("Pot", [[0, 0], [70, 0], [96, 130], [104, 130], [104, 152], [93, 152], [89, 136], [0, 136]], [0, 5, 0], Z, { color: c || "#c4713a" }), cy("Soil", 90, 90, 6, [0, 146, 0], Z, { color: "#4a3222" })];
    if (/cact|succulent/.test(q)) return pot.concat([cap("Cactus", 46, 190, [0, 290, 0], Z, { color: "#3f9a55" }), cap("Arm", 20, 50, [66, 300, 0], [0, 0, 90], { color: "#3f9a55" }), cap("Arm tip", 20, 60, [96, 340, 0], Z, { color: "#3f9a55" }),
      cap("Left arm", 18, 40, [-62, 250, 0], [0, 0, 90], { color: "#3f9a55" }), cap("Left arm tip", 18, 44, [-86, 282, 0], Z, { color: "#3f9a55" }), sp("Flower", 16, [0, 436, 0], { color: "#ff3f9a" }), cy("Spine", 1.2, 1.2, 14, [0, 300, 0], [0, 0, 90], { color: W, repeat: { count: 10, radius: 50 } })]);
    if (/flower|daisy|sunflower|tulip/.test(q)) { const pet = /sunflower/.test(q) ? "#f2c90f" : "#fbfbf6"; return pot.concat([cy("Stem", 6, 7, 330, [0, 310, 0], Z, { color: "#3f9a55" }), lo("Leaf", [[0, 0, 2, 1, 2], [40, 6, 22, 3, 2], [90, 8, 26, 3, 2], [130, 2, 3, 1, 2]], [0, 230, 0], [0, 0, 38], { color: "#3f9a55", repeat: { count: 2, radius: 4 } }),
      ex("Petal", oval(46, 17), 6, [0, 482, 0], [0, 0, 12], { color: pet, repeat: { count: 12, radius: 62 } }), eg("Flower centre", 34, 16, [0, 486, 0], Z, { color: /sunflower/.test(q) ? "#5a371f" : "#f2c90f" })]); }
    const leaf = (L, wd) => [[0, 0, 4, 3, 2], [L * .25, L * .04, wd * .75, 3, 2], [L * .55, L * .05, wd, 3, 2], [L * .85, L * .02, wd * .55, 2, 2], [L, -L * .03, 2, 1, 2]];
    return pot.concat([lo("Leaf", leaf(260, 36), [0, 150, 0], [0, 0, 50], { color: "#2f8f4a", repeat: { count: 6, radius: 12 } }), lo("Inner leaf", leaf(230, 30), [8, 150, -8], [0, 45, 72], { color: "#3aa85a", repeat: { count: 4, radius: 0 } }),
      lo("Young leaf", leaf(170, 22), [0, 150, 0], [0, 0, 86], { color: "#57c06f", repeat: { count: 3, radius: 5 } })]); } },
  { re: /\b((trash|garbage|rubbish|waste|recycling|dust|wheelie|litter) ?(can|bin|basket|bucket)|bin)s?\b/, win: true, name: "Trash Can", material: "steel", description: "A metal trash can with ribbed sides, two handles and a domed lid.", make: (c) => { const g = c ? { color: c } : { color: "#9aa1ab" }; return [
    cy("Base ring", 156, 156, 12, [0, 6, 0], Z, { color: DG }), cy("Can", 186, 150, 560, [0, 290, 0], Z, g), to("Rib", 159, 6, [0, 150, 0], Z, g), to("Rib 2", 168, 6, [0, 300, 0], Z, g), to("Rib 3", 178, 6, [0, 450, 0], Z, g),
    la("Lid", [[0, 0], [197, 0], [197, 22], [170, 40], [100, 62], [30, 72], [0, 74]], [0, 570, 0], Z, c ? { color: sh(c, .9) } : { color: "#8a9099" }), arc("Lid handle", 36, 7, 180, [0, 638, 0], [-90, 0, 0], { material: "steel" }),
    arc("Side handle", 32, 7, 180, [180, 430, 0], [0, 90, 90], { material: "steel", mirror: "x" })]; } },
  { re: /\b(washing machine|washer dryer|tumble dryer|dryer|laundry machine|dishwasher)s?\b/, name: "Washing Machine", material: "paint", description: "A front-loading washing machine with a porthole door, dial, display and soap drawer.", make: (c) => { const b = c || "#f2f2f4"; return [
    cy("Foot", 22, 22, 20, [250, 10, 240], Z, { color: K, mirror: "xz" }), rb("Body", 600, 830, 580, 16, [0, 435, 0], Z, { color: b }), bx("Kick plate", 580, 70, 6, [0, 60, 291], Z, { color: sh(b, .8) }),
    tb("Door ring", 175, 128, 34, [0, 420, 300], [90, 0, 0], { material: "steel" }), cy("Door glass", 129, 129, 20, [0, 420, 298], [90, 0, 0], { color: "#35557c" }), sp("Glass shine", 22, [-55, 470, 292], { color: "#a8dcf5" }),
    bx("Door handle", 22, 80, 26, [168, 420, 312], Z, { color: DG }), rb("Control panel", 584, 120, 10, 8, [0, 770, 291], Z, { color: sh(b, .88) }), cy("Dial", 34, 34, 30, [160, 770, 306], [90, 0, 0], { material: "steel" }),
    bx("Display", 110, 42, 6, [-10, 770, 297], Z, { color: K }), rb("Soap drawer", 150, 76, 8, 8, [-200, 770, 297], Z, { color: sh(b, .78) }), cy("Button", 9, 9, 8, [70, 770, 298], [90, 0, 0], { color: "#27c7e6", array: { count: 2, step: [26, 0, 0] } })]; } },
  /* ----- tech ----- */
  { re: /\b((android |smart|cell ?|mobile |i)?phone|telephone|mobile)s?\b/, win: true, name: "Smartphone", material: "aluminum", description: "A smartphone with a full screen of app icons, a dock and side buttons.", make: (c) => { const ic = (n, y, col) => rb(n, 12, 12, 1.2, 3, [-24, y, 5.4], Z, { color: col, array: { count: 4, step: [16, 0, 0] } }); return [
    rb("Body", 74, 154, 9, 12, [0, 77, 0], Z, { color: c || "#23252b" }), rb("Screen", 68, 148, 1.4, 9, [0, 77, 4.6], Z, { color: "#16264f" }), rb("Notch", 22, 5, 1, 2.4, [0, 146, 5.3], Z, { color: K }),
    ic("App row", 128, "#f2a516"), ic("App row 2", 110, "#2ea84a"), ic("App row 3", 92, "#27c7e6"), ic("App row 4", 74, "#f47ce8"), ic("App row 5", 56, "#d8262f"),
    rb("Dock", 64, 20, 1, 7, [0, 17, 5.2], Z, { color: "#3d5a9a" }), ic("Dock apps", 17, "#f2f2f4"), bx("Power button", 2, 18, 4, [37.5, 105, 0], Z, { color: ST }), bx("Volume button", 2, 28, 4, [-37.5, 108, 0], Z, { color: ST })]; } },
  { re: /\b(head ?phones|head ?set|ear ?phones|ear ?muffs|ear ?buds)\b/, name: "Headphones", material: "plastic", description: "Over-ear headphones with a padded headband and cushioned cups.", make: (c) => { const b = c || "#d8262f"; return [
    arc("Headband", 86, 7, 180, [0, 112, 0], [-90, 0, 0], { color: K }), arc("Band padding", 86, 11, 70, [0, 112, 0], [-90, -55, 0], { color: DG }), cy("Slider", 5, 5, 46, [86, 96, 0], Z, { material: "steel", mirror: "x" }),
    cy("Ear cup", 44, 44, 30, [90, 58, 0], [0, 0, 90], { color: b, mirror: "x" }), to("Cushion", 33, 12, [70, 58, 0], [0, 0, 90], { color: DG, mirror: "x" }), cy("Cup cap", 34, 38, 8, [108, 58, 0], [0, 0, 90], { color: sh(b, .78), mirror: "x" }),
    cy("Cup badge", 14, 14, 3, [113, 58, 0], [0, 0, 90], { material: "steel", mirror: "x" })]; } },
  { re: /\b(game ?(controller|pad)|controller|joy ?pad|joystick|xbox|playstation|console)s?\b/, name: "Game Controller", material: "plastic", description: "A gamepad with two grips, a D-pad, twin sticks, four face buttons and bumpers.", make: (c) => { const b = c || "#e8eaee", fb = (n, x, zz, col) => cy(n, 5.6, 5.6, 6, [x, 38.5, zz], Z, { color: col }); return [
    lo("Body", [[-90, 22, 16, 10, 2.5], [-80, 22, 31, 15, 2.5], [-52, 22, 38, 17, 3], [0, 22, 33, 15, 3], [52, 22, 38, 17, 3], [80, 22, 31, 15, 2.5], [90, 22, 16, 10, 2.5]], Z, Z, { color: b }),
    lo("Grip", [[0, 0, 20, 15, 2.5], [30, -3, 22, 17, 2.5], [62, -10, 19, 15, 2.5], [84, -16, 11, 9, 2.5]], [60, 22, 12], [0, -90, 0], { color: b, mirror: "x" }),
    bx("D-pad", 30, 6, 10, [-54, 38, -6], Z, { color: K }), bx("D-pad vertical", 10, 6, 30, [-54, 38, -6], Z, { color: K }), fb("Button A", 54, 6, "#2ea84a"), fb("Button B", 66, -6, "#d8262f"), fb("Button X", 42, -6, "#1f5fd0"), fb("Button Y", 54, -18, "#f2c90f"),
    cy("Stick base", 12, 13, 8, [22, 38, 18], Z, { color: DG, mirror: "x" }), cy("Stick", 9.5, 7, 9, [22, 45, 18], Z, { color: K, mirror: "x" }), cap("Menu button", 2.4, 6, [11, 37.6, -10], [0, 0, 90], { color: DG, mirror: "x" }),
    cy("Home button", 6, 6, 4, [0, 37.5, 2], Z, { color: "#27c7e6" }), bx("Bumper", 40, 10, 12, [56, 27, -37], Z, { color: DG, mirror: "x" })]; } },
  { re: /\b(camera|dslr|polaroid|camcorder)s?\b/, name: "Camera", material: "plastic", description: "A DSLR camera with a big lens, hand grip, viewfinder hump and shutter button.", make: (c) => { const b = c || "#26282e"; return [
    rb("Body", 132, 86, 52, 10, [0, 45, 0], Z, { color: b }), rb("Grip", 32, 84, 66, 10, [-52, 44, 8], Z, { color: sh(b, .75) }), pf("Viewfinder hump", [[-27, 0], [27, 0], [17, 24], [-17, 24]], 42, 3, [8, 86, 0], Z, { color: b }),
    cy("Lens mount", 36, 36, 8, [10, 44, 29], [90, 0, 0], { material: "steel" }), cy("Lens barrel", 31, 33, 46, [10, 44, 55], [90, 0, 0], { color: K }), cy("Focus ring", 34, 34, 16, [10, 44, 52], [90, 0, 0], { color: "#3d4048" }),
    cy("Lens front", 33, 31, 6, [10, 44, 80], [90, 0, 0], { color: "#3d4048" }), cy("Lens glass", 25, 25, 3, [10, 44, 83], [90, 0, 0], { color: "#35557c" }), sp("Lens shine", 5, [18, 53, 82], { color: "#bfe6f7" }),
    cy("Shutter button", 6.5, 6.5, 6, [-52, 89, 14], Z, { color: "#d8262f" }), cy("Mode dial", 12, 12, 9, [48, 92, 0], Z, { color: "#3d4048" }), bx("Flash shoe", 20, 4, 18, [8, 111, -4], Z, { material: "steel" })]; } },
  { re: /\b(piano|synth|synthesi[sz]er|organ)s?\b|\b(piano|music|musical|electric) keyboards?\b|\bkeyboard piano\b/, win: true, name: "Piano", material: "paint", description: "An upright piano with 52 white keys, black keys, a music stand and brass pedals.", make: (c) => { const b = c || "#1d1d22", bk = (n, x) => bx(n, 14, 14, 95, [x, 772, 177], Z, { color: K, array: { count: 7, step: [185.5, 0, 0] } }); return [
    bx("Plinth", 1500, 80, 400, [0, 40, -80], Z, { color: b }), bx("Cabinet", 1500, 1140, 280, [0, 650, -140], Z, { color: b }), bx("Lid", 1540, 30, 320, [0, 1235, -140], Z, { color: sh(b, 1.3) }),
    bx("Key bed", 1500, 110, 300, [0, 690, 150], Z, { color: b }), bx("Leg", 70, 600, 70, [700, 335, 250], Z, { color: b, mirror: "x" }), bx("Cheek block", 60, 60, 170, [720, 775, 215], Z, { color: b, mirror: "x" }),
    bx("White key", 25, 22, 150, [-675.75, 756, 205], Z, { color: "#fbfbf6", array: { count: 52, step: [26.5, 0, 0] } }), bk("Black key C#", -662.5), bk("Black key D#", -636), bk("Black key F#", -583), bk("Black key G#", -556.5), bk("Black key A#", -530),
    bx("Fallboard", 1380, 70, 30, [0, 790, 115], Z, { color: sh(b, 1.3) }), bx("Music stand", 700, 220, 16, [0, 950, 12], [-12, 0, 0], { color: sh(b, 1.3) }), bx("Pedal", 30, 12, 110, [-60, 30, 150], Z, { material: "gold", array: { count: 3, step: [60, 0, 0] } })]; } },
  { re: /\b(keyboard|keypad)s?\b/, win: true, name: "Keyboard", material: "plastic", description: "A compact computer keyboard: four rows of keys, a space bar and a red escape key.", make: (c) => { const kc = "#eceef2", row = (n, zz) => bx(n, 16.5, 9, 16.5, [-133, 19.5, zz], Z, { color: kc, array: { count: 15, step: [19, 0, 0] } }); return [
    rt("Case", 300, 112, 15, 9, [0, 7.5, -2], { color: c || DG }), row("Number row", -40), row("Top row", -21), row("Home row", -2), row("Bottom row", 17),
    bx("Left modifier", 21.5, 9, 16.5, [-129.4, 19.5, 36], Z, { color: "#b9bec8", array: { count: 3, step: [23.75, 0, 0] } }), bx("Space bar", 116, 9, 16.5, [-10.6, 19.5, 36], Z, { color: kc }),
    bx("Right modifier", 20.9, 9, 16.5, [60.3, 19.5, 36], Z, { color: "#b9bec8", array: { count: 4, step: [23.125, 0, 0] } }), bx("Escape key", 16.9, 9.6, 16.9, [-133, 19.5, -40], Z, { color: "#d8262f" }), bx("Enter key", 17, 9.6, 35.8, [133, 19.5, -11.5], Z, { color: "#27c7e6" })]; } },
  { re: /\b((computer|gaming|pc|wireless|optical) )?(mouse|mice)\b/, win: true, name: "Computer Mouse", material: "plastic", description: "A computer mouse with two buttons, a scroll wheel and a cable.", make: (c) => [
    lo("Body", [[-58, 10, 8, 8, 2.5], [-50, 14, 24, 13, 2.5], [-25, 19, 31, 19, 2.5], [10, 19, 32, 19, 2.5], [40, 15, 29, 14, 2.6], [55, 11, 22, 9, 2.6], [60, 9, 10, 6, 2.5]], Z, [0, -90, 0], { color: c || "#e8eaee" }),
    cy("Scroll wheel", 8, 8, 7, [0, 28, 30], [0, 0, 90], { color: DG }), bx("Button split", 1.2, 2, 22, [0, 23.5, 49], [24, 0, 0], { color: DG }),
    cap("Cable", 2, 70, [0, 8, 96], [90, 0, 0], { color: K })] },
  { re: /\b((loud|bluetooth |smart |bookshelf )?speaker|subwoofer|boom ?box)s?\b/, name: "Speaker", material: "plastic", description: "A bookshelf speaker with a woofer, tweeter and bass port.", make: (c) => { const b = c || "#2b2e34"; return [
    cy("Foot", 12, 14, 10, [78, 5, 78], Z, { color: K, mirror: "xz" }), rb("Cabinet", 200, 340, 200, 14, [0, 180, 0], Z, { color: b }), cy("Woofer ring", 78, 78, 8, [0, 130, 101], [90, 0, 0], { material: "steel" }),
    to("Woofer surround", 62, 10, [0, 130, 104], [90, 0, 0], { color: K }), cy("Woofer cone", 56, 56, 6, [0, 130, 103], [90, 0, 0], { color: "#4a4f58" }), sp("Dust cap", 24, [0, 130, 92], { color: K }),
    cy("Tweeter ring", 34, 34, 7, [0, 275, 101], [90, 0, 0], { material: "steel" }), sp("Tweeter dome", 20, [0, 275, 92], { color: K }), cy("Bass port", 16, 16, 4, [62, 40, 100], [90, 0, 0], { color: K }), bx("Badge", 36, 8, 3, [-50, 36, 101], Z, { material: "gold" })]; } },
  { re: /\b(robot(ic)? ?vacuum( cleaner)?|vacuum robot|vacuum cleaner|roomba|robovac|hoover)s?\b|^ vacuum $/, win: true, name: "Robot Vacuum", material: "plastic", description: "A robot vacuum: round body, front bumper, lidar turret, start button and side brush.", make: (c) => { const b = c || "#2b2e34"; return [
    cy("Wheel", 30, 30, 22, [112, 30, 0], [0, 0, 90], { material: "rubber", mirror: "x" }), cy("Body", 170, 170, 70, [0, 50, 0], Z, { color: b }), cy("Top plate", 152, 152, 5, [0, 87, 0], Z, { color: sh(b, 1.35) }),
    arc("Bumper", 168, 13, 180, [0, 40, 0], Z, { color: "#6b7078" }), cy("Lidar turret", 46, 46, 22, [0, 100, -50], Z, { color: sh(b, .8) }), cy("Turret cap", 38, 38, 4, [0, 113, -50], Z, { color: "#d8262f" }),
    cy("Start button", 15, 15, 5, [0, 91, 70], Z, { color: W }), to("Button glow", 21, 2.4, [0, 90.5, 70], Z, { color: "#45f0ff" }), s("Side brush", "cylinder", { radiusTop: 42, radiusBottom: 42, height: 3, sides: 3 }, [105, 9, 118], Z, { color: "#f2c90f" })]; } },
  /* ----- music ----- */
  { re: /\b(guitar|ukulele|banjo)s?\b/, name: "Guitar", material: "plastic", description: "An acoustic guitar: curved body, sound hole, fretted neck, six strings and tuners.", make: (c) => { const b = c || "#c98d52", hw = [[0, 70], [10, 120], [45, 165], [100, 192], [165, 196], [230, 180], [285, 148], [325, 128], [365, 130], [410, 146], [455, 142], [490, 108], [508, 50]];
    const fine = []; for (let i = 0; i < hw.length - 1; i++) for (let j = 0; j < 4; j++) { const t = j / 4, a = hw[Math.max(0, i - 1)], p0 = hw[i], p1 = hw[i + 1], e = hw[Math.min(hw.length - 1, i + 2)], cr = (k) => .5 * (2 * p0[k] + (p1[k] - a[k]) * t + (2 * a[k] - 5 * p0[k] + 4 * p1[k] - e[k]) * t * t + (3 * p0[k] - a[k] - 3 * p1[k] + e[k]) * t * t * t); fine.push([cr(0), cr(1)]); } fine.push(hw[hw.length - 1]);
    const out = fine.map(([y, w]) => [w, y]).concat(fine.slice().reverse().map(([y, w]) => [-w, y])); return [
    pf("Body", out, 100, 22, Z, Z, { color: b }), cy("Sound hole", 46, 46, 4, [0, 340, 49], [90, 0, 0], { color: K }), to("Rosette", 52, 3, [0, 340, 50], [90, 0, 0], { color: "#f2e2b8" }),
    bx("Bridge", 120, 20, 10, [0, 150, 54], Z, { color: "#3a2416" }), bx("Neck", 52, 450, 24, [0, 725, 40], Z, { color: "#3a2416" }), bx("Fret", 52, 3, 3, [0, 540, 52], Z, { material: "steel", array: { count: 11, step: [0, 36, 0] } }),
    rb("Headstock", 74, 135, 18, 12, [0, 1010, 36], Z, { color: sh(b, .7) }), cy("Tuner", 6, 6, 16, [44, 975, 36], [0, 0, 90], { material: "steel", mirror: "x", array: { count: 3, step: [0, 32, 0] } }),
    cy("String", .9, .9, 830, [-17.5, 565, 57], Z, { color: "#e8eaee", array: { count: 6, step: [7, 0, 0] } })]; } },
  { re: /\b(drum ?kit|drums?|snare|bongos?)\b/, name: "Drum", material: "paint", description: "A floor tom drum with chrome hoops, lugs, three legs and a pair of sticks.", make: (c) => [
    cy("Leg", 8, 8, 430, [0, 215, 0], Z, { material: "steel", repeat: { count: 3, radius: 216 } }), sp("Rubber foot", 15, [0, 13, 0], { material: "rubber", repeat: { count: 3, radius: 216 } }), cy("Shell", 200, 200, 300, [0, 400, 0], Z, { color: c || "#d8262f" }),
    to("Top hoop", 202, 9, [0, 550, 0], Z, { material: "steel" }), to("Bottom hoop", 202, 9, [0, 250, 0], Z, { material: "steel" }), cy("Drum head", 196, 196, 8, [0, 552, 0], Z, { color: "#f4f1e6" }),
    bx("Lug", 18, 90, 22, [0, 400, 60], Z, { material: "steel", repeat: { count: 8, radius: 204 } }), cap("Drum stick", 7, 380, [0, 566, 34], [0, 24, 90], { color: "#d9b77e" }), cap("Drum stick 2", 7, 380, [0, 566, -34], [0, -24, 90], { color: "#d9b77e" })] },
  /* ----- outdoors ----- */
  { re: /\b(park |garden |wooden )?bench(es)?\b/, win: true, name: "Park Bench", material: "plastic", description: "A park bench with wooden slats on dark iron legs and armrests.", make: (c) => { const w = c || WD; return [
    bx("Front leg", 50, 640, 50, [660, 320, 150], Z, { color: DG, mirror: "x" }), bx("Back post", 50, 880, 50, [660, 440, -150], Z, { color: DG, mirror: "x" }), bx("Seat rail", 50, 40, 300, [660, 420, 0], Z, { color: DG, mirror: "x" }),
    bx("Armrest", 64, 30, 380, [660, 650, 10], Z, { color: DG, mirror: "x" }), bx("Seat slat", 1500, 30, 96, [0, 455, -90], Z, { color: w, array: { count: 3, step: [0, 0, 110] } }),
    bx("Back slat", 1500, 96, 28, [0, 590, -116], Z, { color: w, array: { count: 3, step: [0, 112, 0] } }), bx("Stretcher", 1280, 40, 40, [0, 200, -150], Z, { color: DG })]; } },
  { re: /\b(street ?(lamp|light)|lamp ?post)s?\b/, win: true, name: "Street Lamp", material: "steel", description: "A street lamp: tapered pole, curved arm and a glowing lamp head.", make: (c) => { const b = c || "#3a3f48"; return [
    cy("Base plate", 170, 170, 40, [0, 20, 0], Z, { color: DG }), cy("Base", 105, 135, 320, [0, 200, 0], Z, { color: b }), to("Collar", 100, 16, [0, 360, 0], Z, { color: DG }), cy("Pole", 42, 62, 3000, [0, 1860, 0], Z, { color: b }),
    arc("Arm", 520, 34, 90, [520, 3340, 0], [-90, -90, 0], { color: b }), lo("Lamp head", [[0, 0, 40, 34, 2.5], [110, -6, 125, 50, 3], [330, -12, 135, 44, 3], [450, -8, 60, 20, 2.5]], [500, 3860, 0], Z, { color: b }),
    bx("Lamp lens", 270, 14, 200, [730, 3806, 0], Z, { color: "#fff3b0" }), sp("Finial", 46, [0, 3380, 0], { color: DG })]; } },
  { re: /\b(traffic|stop) ?(light|signal|lamp)s?\b/, win: true, name: "Traffic Light", material: "paint", description: "A traffic light on a pole with red, amber and green lamps under hoods.", make: (c) => { const b = c || "#23252b", L = (n, y, col) => cy(n, 108, 108, 20, [0, y, 138], [90, 0, 0], { color: col }), H = (n, y) => arc(n, 118, 11, 200, [0, y, 190], [-90, 10, 0], { color: K }); return [
    cy("Base", 115, 150, 200, [0, 100, 0], Z, { color: "#5a5f68" }), cy("Pole", 60, 60, 2100, [0, 1250, 0], Z, { color: "#6b7078" }), rb("Back plate", 470, 1120, 20, 70, [0, 2740, -70], Z, { color: "#f2c90f" }),
    rb("Housing", 340, 1000, 270, 50, [0, 2740, 0], Z, { color: b }), L("Red light", 3040, "#ff3b30"), L("Amber light", 2740, "#ffb300"), L("Green light", 2440, "#2fd158"),
    H("Red hood", 3040), H("Amber hood", 2740), H("Green hood", 2440), tb("Hood ring", 122, 106, 110, [0, 2440, 190], [90, 0, 0], { color: K, array: { count: 3, step: [0, 300, 0] } })]; } },
  { re: /\b(mail ?box|post ?box|letter ?box)(es)?\b/, name: "Mailbox", material: "paint", description: "A roadside mailbox on a wooden post with a door and a red flag.", make: (c) => { const b = c || "#3566b8", tun = (r, h) => [[-r, 0], [r, 0]].concat(Array.from({ length: 13 }, (_, i) => [r * Math.cos(i / 12 * Math.PI), h + r * Math.sin(i / 12 * Math.PI)])); return [
    bx("Post", 100, 1100, 100, [0, 550, 0], Z, { color: DW }), bx("Shelf", 150, 30, 430, [0, 1095, 0], Z, { color: DW }), bx("Brace", 60, 300, 60, [0, 960, 120], [-45, 0, 0], { color: DW }),
    pf("Box", tun(95, 130), 480, 6, [0, 1110, 0], Z, { color: b }), pf("Door", tun(88, 124), 10, 3, [0, 1116, 244], Z, { color: sh(b, .8) }), sp("Door knob", 11, [0, 1300, 252], { material: "steel" }),
    bx("Flag pole", 6, 170, 18, [99, 1230, 60], Z, { color: "#d8262f" }), bx("Flag", 6, 56, 80, [99, 1290, 100], Z, { color: "#d8262f" }), cy("Flag pivot", 12, 12, 10, [99, 1150, 60], [0, 0, 90], { material: "steel" })]; } },
  { re: /\b(fire )?hydrants?\b/, name: "Fire Hydrant", material: "paint", description: "A fire hydrant with a domed cap, two side outlets, a front outlet and flange bolts.", make: (c) => { const b = c || "#d8262f", nut = (n, p, r) => s(n, "cylinder", { radiusTop: 24, radiusBottom: 24, height: 26, sides: 5 }, p, r, { material: "steel" }); return [
    la("Body", [[0, 0], [150, 0], [150, 40], [112, 60], [105, 80], [100, 520], [116, 540], [116, 580], [100, 600], [98, 615], [70, 665], [30, 692], [0, 696]], Z, Z, { color: b }), to("Band", 104, 9, [0, 250, 0], Z, { color: sh(b, .8) }),
    cy("Flange bolt", 11, 11, 22, [0, 50, 0], Z, { material: "steel", repeat: { count: 8, radius: 130 } }), nut("Top nut", [0, 712, 0], Z), cy("Side outlet", 55, 55, 90, [135, 410, 0], [0, 0, 90], { color: b, mirror: "x" }),
    cy("Side cap", 63, 63, 30, [190, 410, 0], [0, 0, 90], { color: sh(b, .8), mirror: "x" }), s("Side nut", "cylinder", { radiusTop: 22, radiusBottom: 22, height: 24, sides: 5 }, [214, 410, 0], [0, 0, 90], { material: "steel", mirror: "x" }),
    cy("Front outlet", 72, 72, 90, [0, 380, 130], [90, 0, 0], { color: b }), cy("Front cap", 80, 80, 30, [0, 380, 186], [90, 0, 0], { color: sh(b, .8) }), nut("Front nut", [0, 380, 212], [90, 0, 0])]; } },
  { re: /\b(tent|teepee|tipi)s?\b/, name: "Tent", material: "plastic", description: "A ridge tent on a groundsheet with a door, poles, guy lines and pegs.", make: (c) => { const b = c || "#f28c1b"; return [
    bx("Groundsheet", 2700, 20, 3700, [0, -10, 0], Z, { color: "#4f8a4a" }), s("Tent", "extrude", { points: [[-1100, 0], [1100, 0], [0, 1300]], height: 2200 }, Z, [-90, 0, 0], { color: b }),
    s("Door", "extrude", { points: [[-430, 0], [430, 0], [0, 1010]], height: 20 }, [0, 0, 1104], [-90, 0, 0], { color: "#3a2a1a" }), s("Door flap", "extrude", { points: [[430, 0], [640, 0], [130, 860], [0, 1010]], height: 14 }, [0, 0, 1112], [-90, 0, 0], { color: sh(b, 1.2), mirror: "x" }),
    cy("Ridge pole", 18, 18, 2440, [0, 1300, 0], [90, 0, 0], { material: "steel" }), cy("Upright pole", 20, 20, 1330, [0, 665, 1150], Z, { material: "steel", mirror: "z" }),
    cy("Guy line", 6, 6, 1400, [0, 650, 1450], [-19.1, 0, 0], { color: W, mirror: "z" }), cy("Peg", 14, 6, 120, [0, 40, 1690], [-19.1, 0, 0], { material: "steel", mirror: "z" })]; } },
  { re: /\b(camp ?fire|bonfire|fire ?pit|fire)s?\b/, name: "Campfire", material: "plastic", description: "A campfire: a ring of stones, a stack of logs and tall flames.", make: () => [
    cy("Ash bed", 300, 320, 30, [0, 15, 0], Z, { color: "#2a1c14" }), sp("Stone", 90, [0, 60, 0], { color: "#8a9099", repeat: { count: 6, radius: 400 } }), sp("Stone dark", 82, [346, 55, -200], { color: "#6b7078", repeat: { count: 6, radius: 0 } }),
    cy("Log", 52, 58, 540, [0, 250, 0], [0, 0, 28], { color: DW, repeat: { count: 5, radius: 135 } }), la("Outer flame", [[0, 0], [130, 40], [165, 130], [130, 250], [60, 360], [0, 430]], [0, 60, 0], Z, { color: "#f2541b" }),
    la("Middle flame", [[0, 0], [90, 60], [112, 200], [80, 380], [30, 520], [0, 580]], [0, 70, 0], Z, { color: "#f28c1b" }), la("Flame core", [[0, 0], [50, 80], [60, 300], [36, 520], [0, 700]], [0, 80, 0], Z, { color: "#f2c90f" }),
    la("Side flame", [[0, 0], [40, 40], [48, 120], [24, 220], [0, 290]], [0, 210, 60], [0, 0, 12], { color: "#f2a516", repeat: { count: 3, radius: 150 } })] },
  { re: /\b(suspension |golden gate |rope |foot ?)?bridges?\b/, name: "Suspension Bridge", material: "steel", description: "A suspension bridge: two towers, sweeping main cables, hangers and a road deck.", make: (c) => { const b = c || "#c0362c", cab = (x) => Math.abs(x) <= 3000 ? 2450 + 2650 * (x / 3000) ** 2 : 5100 - (Math.abs(x) - 3000) * (2900 / 3000), top = [];
    for (let x = -6000; x <= 6000; x += 250) top.push([x, cab(x)]); const band = top.map(([x, y]) => [x, y + 45]).concat(top.slice().reverse().map(([x, y]) => [x, y - 45]));
    const hang = (n, x, m) => cy(n, 16, 16, cab(x) - 2100, [x, (cab(x) + 2100) / 2, 600], Z, { material: "steel", mirror: m }); return [
    bx("Pier", 800, 700, 2100, [3000, 350, 0], Z, { color: "#8a9099", mirror: "x" }), bx("Tower leg", 320, 4500, 320, [3000, 2950, 600], Z, { color: b, mirror: "xz" }), bx("Tower beam", 300, 260, 1300, [3000, 3500, 0], Z, { color: b, mirror: "x", array: { count: 2, step: [0, 1450, 0] } }),
    bx("Deck", 12000, 200, 1500, [0, 2000, 0], Z, { color: DG }), bx("Road line", 11800, 8, 50, [0, 2104, 0], Z, { color: "#f2c90f" }), bx("Railing", 12000, 110, 30, [0, 2155, 735], Z, { color: b, mirror: "z" }),
    pf("Main cable", band, 90, 0, [0, 0, 600], Z, { color: b, mirror: "z" }), hang("Centre hanger", 0, "z"), hang("Hanger", 750, "xz"), hang("Hanger 2", 1500, "xz"), hang("Hanger 3", 2250, "xz"), hang("Side hanger", 3900, "xz"), hang("Side hanger 2", 4900, "xz")]; } },
  /* ----- toys and sport ----- */
  { re: /\bsoccer( ?balls?)?\b|\bfutbol\b/, name: "Soccer Ball", material: "plastic", description: "A soccer ball: a white ball with twelve black pentagon patches.", make: (c) => { const pent = (n, p, r, o) => s(n, "cylinder", { radiusTop: 37, radiusBottom: 37, height: 8, sides: 5 }, p, r, { color: K, ...o }); return [
    sp("Ball", 110, [0, 110, 0], { color: c || W }), pent("Top patch", [0, 218, 0], Z), pent("Bottom patch", [0, 2, 0], Z), pent("Upper patch", [96.6, 158.3, 0], [0, 0, -63.435], { repeat: { count: 5, radius: 0 } }),
    pent("Lower patch", [78.15, 61.7, -56.78], [0, 36, -116.565], { repeat: { count: 5, radius: 0 } })]; } },
  { re: /\bbasket ?balls?\b/, name: "Basketball", material: "rubber", description: "A basketball with its black seam lines.", make: (c) => [
    sp("Ball", 120, [0, 120, 0], { color: c || "#e8741e" }), to("Equator seam", 120, 2.6, [0, 120, 0], Z, { color: K }), to("Centre seam", 120, 2.6, [0, 120, 0], [90, 0, 0], { color: K }),
    to("Side seam", 96, 2.6, [72, 120, 0], [0, 0, 90], { color: K, mirror: "x" })] },
  { re: /\b(american )?foot ?balls?\b|\brugby( ball)?s?\b/, name: "Football", material: "rubber", description: "An American football with white laces and end stripes.", make: (c) => { const fr = (y) => 85 * Math.pow(Math.max(0, Math.cos(y / 142 * Math.PI / 2)), .8), prof = []; for (let y = -142; y <= 142; y += 14.2) prof.push([Math.max(.01, fr(y)), y]); return [
    la("Ball", prof, [0, 85, 0], [0, 0, 90], { color: c || "#7a4a24" }), to("End stripe", fr(98) + .5, 4.5, [98, 85, 0], [0, 0, 90], { color: W, mirror: "x" }), bx("Lace strip", 104, 4, 9, [0, 169, 0], Z, { color: W }),
    bx("Lace", 5, 5, 28, [-40, 170, 0], Z, { color: W, array: { count: 6, step: [16, 0, 0] } })]; } },
  { re: /\b(tennis ball|baseball|cricket ball|softball)s?\b/, name: "Ball", material: "rubber", description: "A ball with its two curved seams.", make: (c, q) => { const t = /tennis/.test(q), R = t ? 33 : 37; return [
    sp("Ball", R, [0, R, 0], { color: c || (t ? "#c8e03a" : /cricket/.test(q) ? "#a3222a" : W) }), to("Seam", R * .8, t ? 1.6 : 1.1, [0, R, R * .6], [90, 0, 0], { color: t ? W : "#d8262f", mirror: "z" })]; } },
  { re: /\b(teddy( ?bear)?|(stuffed|plush|toy|cuddly|soft) (bear|animal|toy)|plushie)s?\b/, win: true, name: "Teddy Bear", material: "plastic", description: "A sitting teddy bear with round ears, a snout, a tummy patch and a red bow tie.", make: (c) => { const b = c || "#b9824a", l = sh(b, 1.3); return [
    eg("Body", 76, 86, [0, 96, 0], Z, { color: b }), eg("Tummy", 50, 56, [0, 92, 36], Z, { color: l }), sp("Head", 62, [0, 216, 0], { color: b }), eg("Snout", 28, 22, [0, 202, 48], [90, 0, 0], { color: l }), sp("Nose", 9, [0, 208, 70], { color: K }),
    sp("Eye", 6.5, [22, 230, 55], { color: K, mirror: "x" }), sp("Ear", 24, [46, 264, 0], { color: b, mirror: "x" }), sp("Inner ear", 15, [46, 264, 13], { color: l, mirror: "x" }),
    cap("Arm", 22, 62, [90, 126, 18], [0, 0, 35], { color: b, mirror: "x" }), cap("Leg", 27, 56, [48, 30, 76], [0, 110, 90], { color: b, mirror: "x" }), sp("Foot pad", 20, [63, 30, 118], { color: l, mirror: "x" }),
    cy("Bow tie", 15, 3, 26, [-15, 160, 60], [0, 0, 90], { color: "#d8262f", mirror: "x" }), sp("Bow knot", 8, [0, 160, 62], { color: "#b0122a" })]; } },
  { re: /\b(rubber |bath |toy )?(duck|ducky|duckie|duckling)s?\b/, name: "Rubber Duck", material: "plastic", description: "A rubber duck with an orange beak, little wings and a perky tail.", make: (c) => { const b = c || "#f2c90f"; return [
    lo("Body", [[-74, 58, 6, 8, 2], [-58, 46, 28, 26, 2], [-22, 37, 48, 37, 2.2], [20, 36, 50, 36, 2.2], [50, 40, 38, 30, 2], [68, 44, 12, 12, 2]], Z, Z, { color: b }), sp("Head", 34, [38, 92, 0], { color: b }),
    lo("Beak", [[0, 0, 13, 7, 2.5], [14, -1, 16, 6, 2.5], [28, -2, 9, 3, 2.5]], [66, 88, 0], Z, { color: "#f28c1b" }), sp("Eye", 5, [62, 102, 22], { color: K, mirror: "z" }),
    lo("Wing", [[-32, 8, 3, 6, 2], [-12, 2, 9, 17, 2], [14, 0, 10, 19, 2], [32, -2, 3, 6, 2]], [-6, 50, 44], Z, { color: sh(b, .9), mirror: "z" })]; } },
  { re: /\b(lego|duplo)( ?(brick|block))?s?\b|\b(toy|building|plastic) (brick|block)s?\b/, name: "Toy Bricks", material: "plastic", description: "Two snap-together toy bricks with round studs, stacked.", make: (c) => { const stud = (n, x, y, cnt, col) => cy(n, 2.4, 2.4, 1.8, [x, y, 4], Z, { color: col, mirror: "z", array: { count: cnt, step: [8, 0, 0] } }); return [
    bx("2x4 brick", 31.8, 9.6, 15.8, [0, 4.8, 0], Z, { color: c || "#d8262f" }), stud("Stud", -12, 10.5, 4, c || "#d8262f"), bx("2x2 brick", 15.8, 9.6, 15.8, [-8, 14.4, 0], Z, { color: "#f2c90f" }), stud("Top stud", -12, 20.1, 2, "#f2c90f")]; } },
  { re: /\b(dice|die)\b/, name: "Dice", material: "plastic", description: "A six-sided die with rounded corners and all 21 pips.", make: (c) => { const pip = (n, p, r, o) => cy(n, 9, 9, 3, p, r, { color: c ? W : K, ...o }), X = [0, 0, 90], F = [90, 0, 0]; return [
    rb("Die", 100, 100, 100, 14, [0, 50, 0], Z, { color: c || "#fbfbf6" }), pip("Six", [28, 100, -28], Z, { mirror: "x", array: { count: 3, step: [0, 0, 28] } }), pip("One", [0, 0, 0], Z),
    pip("Two", [28, 22, 50], F), pip("Two b", [-28, 78, 50], F), pip("Five corners", [28, 22, -50], F, { mirror: "x", array: { count: 2, step: [0, 56, 0] } }), pip("Five centre", [0, 50, -50], F),
    pip("Three", [50, 22, -28], X, { array: { count: 3, step: [0, 28, 28] } }), pip("Four", [-50, 22, 28], X, { mirror: "z", array: { count: 2, step: [0, 56, 0] } })]; } },
  { re: /\b(chess ?)?pawns?\b|\bchess( ?pieces?)?\b/, name: "Chess Pawn", material: "plastic", description: "A turned chess pawn with a collar and a felt base.", make: (c) => [
    cy("Felt", 13.5, 13.5, 1, [0, .5, 0], Z, { color: "#2f6f4a" }), la("Pawn", [[0, 0], [14, 0], [14.5, 3], [13, 5.5], [13, 7], [10, 9.5], [8, 13], [5.6, 23], [4.6, 31], [8.4, 32.5], [8.8, 34], [5.2, 35.5], [4, 36.6], [6.5, 39.2], [7.6, 43], [6.5, 46.8], [3.8, 49.6], [0, 50.6]], [0, 1, 0], Z, { color: c || "#f0e6d2" }),
    to("Collar", 8.6, 1.1, [0, 34.4, 0], Z, { color: c ? sh(c, .8) : "#d9c9a8" })] },
  /* ----- tools ----- */
  { re: /\b(claw ?)?hammers?\b/, not: /\b(war|battle|thor|sledge|mace|viking)\b|mjolnir/, win: true, name: "Claw Hammer", material: "steel", description: "A claw hammer with a steel head, a curved nail claw and a rubber grip.", make: (c) => [
    lo("Grip", [[-170, 15, 9, 12, 3], [-156, 15, 14, 18, 3], [-70, 15, 13, 17, 3], [-20, 15, 10, 13, 3], [-8, 15, 9, 11, 3]], Z, Z, { color: c || "#f28c1b" }), lo("Shaft", [[-12, 15, 8, 10, 3], [60, 15, 7, 10, 3], [150, 15, 8, 10, 3]], Z, Z, { color: "#c9a26a" }),
    bx("Head", 36, 28, 34, [150, 15, 0], Z, { material: "steel" }), cy("Neck", 13, 15, 26, [150, 15, -28], [90, 0, 0], { material: "steel" }), cy("Striking face", 18, 18, 12, [150, 15, -46], [90, 0, 0], { material: "steel" }),
    ex("Claw", [[134, 14], [166, 14], [168, 38], [161, 60], [147, 76], [128, 84], [140, 66], [146, 48], [146, 30], [134, 22]], 22, [0, 15, 0], Z, { material: "steel" })] },
  { re: /\b(wrench|spanner)(es|s)?\b/, name: "Wrench", material: "steel", description: "A combination wrench with an open jaw holding a nut and a ring end.", make: (c) => { const g = c ? { color: c } : { material: "steel" }, jaw = []; for (let a = 23; a <= 337; a += 15.7) jaw.push([118 + 27 * Math.cos(a * Math.PI / 180), 27 * Math.sin(a * Math.PI / 180)]); jaw.push([142.8, -10.5], [112, -10.5], [112, 10.5], [142.8, 10.5]); return [
    rt("Shaft", 200, 20, 6, 3, [0, 5, 0], g), ex("Open jaw", jaw, 8, [0, 5, 0], Z, g), tb("Ring end", 21, 12.5, 10, [-112, 5, 0], Z, g),
    s("Nut", "tube", { outerRadius: 12, innerRadius: 6, height: 10 }, [124, 5, 0], Z, { material: "gold" })]; } },
  { re: /\bscrew ?drivers?\b/, name: "Screwdriver", material: "steel", description: "A flat-head screwdriver with a ribbed handle and a steel shaft.", make: (c) => [
    la("Handle", [[0, 0], [10, 0], [14, 4], [16, 20], [15, 50], [16, 80], [13, 95], [9, 104], [8, 110], [0, 110]], [0, 16, 0], [0, 0, -90], { color: c || "#d8262f" }), to("Grip band", 15.6, 2.6, [30, 16, 0], [0, 0, 90], { color: K, array: { count: 3, step: [20, 0, 0] } }),
    cy("Ferrule", 6, 6, 10, [113, 16, 0], [0, 0, 90], { material: "steel" }), cy("Shaft", 3.5, 3.5, 122, [172, 16, 0], [0, 0, 90], { material: "steel" }), lo("Tip", [[0, 0, 3.5, 3.5, 2], [10, 0, 4.6, 2, 3], [20, 0, 4.6, .8, 3]], [230, 16, 0], Z, { material: "steel" })] },
  { re: /\b(hand ?)?saws?\b/, name: "Hand Saw", material: "steel", description: "A hand saw with a toothed steel blade and a wooden handle.", make: (c) => { const teeth = [[0, 150], [440, 62], [440, 0]]; for (let x = 430; x >= 0; x -= 10) teeth.push([x + 5, -9], [x, 0]); return [
    pf("Blade", teeth, 2.4, 0, Z, Z, { material: "steel" }), s("Handle", "profile", { points: [[-135, 25], [-30, -8], [14, 8], [14, 152], [-30, 164], [-122, 126], [-146, 76]], depth: 24, round: 8, holes: [{ x: -66, y: 78, r: 31 }] }, Z, Z, { color: c || WD }),
    cy("Rivet", 6, 6, 27, [-4, 40, 0], [90, 0, 0], { material: "gold", array: { count: 2, step: [0, 76, 0] } })]; } },
  { re: /\b(step ?)?ladders?\b/, name: "Step Ladder", material: "aluminum", description: "An A-frame step ladder with five treads, braces and rubber feet.", make: (c) => { const b = c || "#f28c1b"; return [
    bx("Rubber foot", 76, 30, 70, [250, 15, 372], Z, { color: K, mirror: "xz" }), bx("Front rail", 60, 1800, 26, [250, 895, 187], [-12, 0, 0], { material: "aluminum", mirror: "x" }), bx("Rear rail", 60, 1800, 26, [250, 895, -187], [12, 0, 0], { material: "aluminum", mirror: "x" }),
    bx("Tread", 500, 26, 120, [0, 300, 306], Z, { color: b, array: { count: 5, step: [0, 290, -61.6] } }), bx("Top cap", 580, 56, 210, [0, 1780, 0], Z, { color: b }),
    bx("Rear brace", 500, 44, 16, [0, 520, -266], [12, 0, 0], { material: "aluminum", array: { count: 2, step: [0, 620, 131.8] } }), bx("Spreader", 12, 14, 400, [286, 820, 0], Z, { material: "steel", mirror: "x" })]; } },
  { re: /\b(bucket|pail)s?\b/, name: "Bucket", material: "plastic", description: "A bucket of water with a rolled rim and a carry handle.", make: (c) => { const b = c || "#1f5fd0"; return [
    la("Bucket", [[0, 0], [110, 0], [113, 6], [150, 280], [156, 280], [156, 290], [146, 290], [109, 10], [0, 10]], Z, Z, { color: b }), to("Rim", 153, 6.5, [0, 288, 0], Z, { color: sh(b, .8) }), to("Rib", 137, 3.5, [0, 180, 0], Z, { color: sh(b, .8) }),
    cy("Water", 141, 141, 4, [0, 240, 0], Z, { color: "#5ab4f5" }), cy("Handle lug", 15, 15, 12, [159, 268, 0], [0, 0, 90], { color: sh(b, .8), mirror: "x" }), arc("Handle", 160, 5, 180, [0, 268, 0], [-90, 0, 0], { material: "steel" }),
    cy("Handle grip", 12, 12, 90, [0, 428, 0], [0, 0, 90], { color: W })]; } },
  /* ----- small animals ----- */
  { re: /\b(gold ?|clown ?)?fish(es)?\b/, name: "Fish", material: "plastic", description: "A fish with a forked tail, fins and big round eyes.", make: (c) => { const b = c || "#f28c1b", f = sh(b, .78); return [
    lo("Body", [[-62, 60, 4, 8, 2], [-42, 60, 10, 22, 2], [0, 60, 20, 42, 2], [45, 60, 22, 46, 2], [85, 60, 17, 34, 2], [108, 60, 9, 17, 2], [116, 60, 3, 6, 2]], Z, Z, { color: b }),
    pf("Tail", [[-52, 60], [-116, 108], [-100, 60], [-116, 12]], 5, 2, Z, Z, { color: f }), pf("Dorsal fin", [[-22, 96], [8, 128], [52, 114], [58, 98]], 5, 2, Z, Z, { color: f }), pf("Belly fin", [[22, 24], [4, -4], [38, 16]], 5, 2, Z, Z, { color: f }),
    pf("Side fin", [[40, 56], [6, 40], [12, 64]], 4, 1.5, [0, 0, 21], [0, -18, 0], { color: f, mirror: "z" }), sp("Eye", 7, [84, 70, 14], { color: W, mirror: "z" }), sp("Pupil", 3.6, [86, 70, 18.5], { color: K, mirror: "z" })]; } },
  { re: /\b(bird|parrot|robin|sparrow|canary|bluebird|pigeon|chick)s?\b/, name: "Bird", material: "plastic", description: "A little songbird with a beak, folded wings, a fan tail and thin legs.", make: (c) => { const b = c || "#3b8fe0", d = sh(b, .72); return [
    lo("Body", [[-72, 62, 3, 5, 2], [-52, 64, 16, 16, 2], [-16, 66, 30, 30, 2], [20, 72, 30, 30, 2], [45, 82, 22, 22, 2], [62, 92, 9, 9, 2]], Z, Z, { color: b }), sp("Head", 24, [52, 108, 0], { color: b }),
    cy("Beak", 0, 7, 22, [84, 106, 0], [0, 0, -90], { color: "#f2a516" }), sp("Eye", 4, [64, 114, 19], { color: K, mirror: "z" }), pf("Tail", [[-58, 68], [-128, 54], [-128, 44], [-60, 56]], 34, 2, Z, Z, { color: d }),
    lo("Wing", [[-48, 0, 3, 6, 2], [-22, 2, 7, 17, 2], [14, 4, 8, 21, 2], [36, 6, 3, 8, 2]], [-2, 70, 27], Z, { color: d, mirror: "z" }), eg("Breast", 22, 26, [22, 62, 0], Z, { color: "#f6e9c8" }),
    cy("Leg", 2.2, 2.2, 42, [6, 21, 10], Z, { color: "#f2a516", mirror: "z" }), bx("Foot", 24, 3, 10, [11, 1.5, 10], Z, { color: "#f2a516", mirror: "z" })]; } },
  { re: /\b(snake|serpent|python|cobra|viper)s?\b/, name: "Snake", material: "plastic", description: "A slithering snake with a wavy body, a flat head, eyes and a forked tongue.", make: (c) => { const b = c || "#2ea84a", r = [4, 10, 16, 20, 23, 24, 24, 24, 24, 24, 22, 20, 17], st = r.map((w, i) => [-300 + 50 * i, 60 * Math.cos((-300 + 50 * i) / 300 * 2 * Math.PI) - 60, w, w, 2]); return [
    lo("Body", st, [0, 24, 0], [90, 0, 0], { color: b }), lo("Head", [[-8, 0, 16, 15, 2.5], [18, 2, 30, 19, 2.5], [48, 0, 25, 16, 2.5], [68, -3, 10, 8, 2.5]], [300, 25, 0], Z, { color: sh(b, .85) }),
    sp("Eye", 5.5, [340, 38, 17], { color: "#f2c90f", mirror: "z" }), bx("Tongue", 30, 2, 4, [380, 20, 0], Z, { color: "#d8262f" }), bx("Tongue fork", 14, 2, 3, [398, 20, 4], [0, -24, 0], { color: "#d8262f", mirror: "z" })]; } },
  { re: /\b(turtle|tortoise|terrapin)s?\b/, name: "Turtle", material: "plastic", description: "A turtle with a domed patterned shell, four legs, a head and a little tail.", make: (c) => { const b = c || "#2f7d4a", sk = "#8fbf6a"; return [
    lo("Belly plate", [[-112, 24, 8, 5, 2], [-95, 24, 52, 9, 2.5], [0, 24, 92, 10, 2.5], [95, 24, 52, 9, 2.5], [112, 24, 8, 5, 2]], Z, Z, { color: "#d9c27a" }),
    lo("Shell", [[-106, 30, 6, 6, 2], [-95, 36, 42, 22, 2.2], [-55, 46, 73, 40, 2.2], [0, 50, 82, 46, 2.2], [55, 46, 73, 40, 2.2], [95, 36, 42, 22, 2.2], [106, 30, 6, 6, 2]], Z, Z, { color: b }),
    s("Shell plate", "cylinder", { radiusTop: 22, radiusBottom: 26, height: 6, sides: 6 }, [0, 95, 0], Z, { color: sh(b, .75) }), s("Side plate", "cylinder", { radiusTop: 16, radiusBottom: 19, height: 8, sides: 6 }, [0, 80, 0], [0, 0, -38], { color: sh(b, .75), repeat: { count: 6, radius: 50 } }),
    cap("Neck", 13, 22, [110, 32, 0], [0, 0, 78], { color: sk }), sp("Head", 23, [134, 38, 0], { color: sk }), sp("Eye", 4, [147, 46, 17], { color: K, mirror: "z" }),
    cap("Leg", 14, 30, [72, 15, 74], [0, -45, 90], { color: sk, mirror: "xz" }), cy("Tail", 0, 8, 32, [-122, 24, 0], [0, 0, 90], { color: sk })]; } },
];
OWN.unshift(...EVERYDAY);
function ownDesign(q, prompt) {
  COLOR_RE.lastIndex = 0; const m = COLOR_RE.exec(q), c = m ? (m[1] ? "#" + m[1] : COLORS[m[2]]) : null;
  // the design named earliest in the request wins ("a snowman with a hat" is a snowman); ties go to the first in the list
  let hit = null, at = 1e9;
  for (const d of OWN) { const f = d.re.exec(q); if (f && f.index < at && !(d.not && d.not.test(q))) { hit = d; at = f.index; } }
  if (hit) return { name: hit.name, description: hit.description, material: hit.material, assemblyRotation: hit.rot || [0, 0, 0], parts: hit.make(c, q), win: hit.win ? at : -1 };
  for (const [re, name, make] of SHAPES) if (re.test(q)) { const parts = make(); if (c) parts[0].color = c; return { name, description: "A basic " + name.toLowerCase() + ", ready to print.", material: "plastic", assemblyRotation: [0, 0, 0], parts, win: -1 }; }
  return null;
}
// where in the request the matched template word sits (so "teddy bear" beats "bear", but "car with a fan" stays a car)
function keyAt(q, id) { let at = 1e9, len = 0; for (const k of BY_ID[id].keys.concat(ALIAS[id] || [])) if (has(q, k) && k.length > len) { len = k.length; at = q.indexOf(" " + k) + 1; } return at; }
// nothing matched at all: never fail, hand over a wrapped mystery box named after the request
function mysteryBox(raw) {
  const thing = raw.trim().replace(/\s+/g, " ").slice(0, 40) || "that", pal = ["#d8262f", "#1f5fd0", "#2ea84a", "#7a3fd1", "#f28c1b", "#159a9a"]; let h = 0; for (const ch of thing) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  COLOR_RE.lastIndex = 0; const m = COLOR_RE.exec(norm(raw)), c = m ? (m[1] ? "#" + m[1] : COLORS[m[2]]) : pal[h % pal.length], rib = "#f2c90f";
  return { name: "Mystery Box: " + title(thing).slice(0, 30), description: "The Garage has no design for " + thing + " yet, so here is a mystery box. Try another name for it.", material: "plastic", assemblyRotation: [0, 0, 0], parts: [
    rb("Box", 240, 180, 240, 10, [0, 90, 0], Z, { color: c }), rb("Lid", 256, 50, 256, 8, [0, 200, 0], Z, { color: sh(c, 1.18) }),
    bx("Ribbon", 44, 181, 242, [0, 90, 0], Z, { color: rib }), bx("Ribbon across", 242, 181, 44, [0, 90, 0], Z, { color: rib }), bx("Lid ribbon", 44, 52, 258, [0, 200, 0], Z, { color: rib }), bx("Lid ribbon across", 258, 52, 44, [0, 200, 0], Z, { color: rib }),
    s("Bow loop", "torus", { radius: 34, tube: 11 }, [38, 248, 0], [90, 0, 28], { color: rib, mirror: "x" }), sp("Bow knot", 19, [0, 236, 0], { color: sh(rib, .85) }),
    bx("Ribbon tail", 22, 6, 70, [26, 228, 50], [-12, 24, 0], { color: rib, mirror: "x" }),
    s("Question mark hook", "torus", { radius: 26, tube: 7, arc: 250 }, [70, 112, 122], [90, 180, 0], { color: W }), cy("Question mark stem", 7, 7, 26, [78, 74, 122], Z, { color: W }), sp("Question mark dot", 9, [78, 42, 122], { color: W })] };
}
const strip = (t) => t.replace(/^\s*(please\s+)?(can you\s+)?(make|build|design|create|give|show|generate|print)\s+(me\s+)?/i, "").replace(/^\s*(a|an|the|some|my)\s+/i, "").trim();
function one(text) { const q = norm(text), hit = matchTemplate(q); return hit ? { template: hit.t.id, params: readParams(hit.t, q), typo: hit.typo } : null; }

// Design a whole request. Returns { template, params, extras, name, description } for a template build,
// or { part } for one of the brain's own designs. It never comes back empty-handed: a request nothing matches gets a labelled mystery box (mystery: true).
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
  const own = ownDesign(q, raw), part = own && { ...own }; if (part) delete part.win;
  const ownWins = own && (!main || main.typo || (own.win >= 0 && !extras.length && own.win <= keyAt(q, main.template)) || /\b(planet|humanoid|android|mecha?|astronaut|spaceman|snow ?man)\b/.test(q));
  if (ownWins) return { part: { ...part, name: title(raw) || own.name }, source: "brain", confident: true };
  if (!main) { const box = mysteryBox(raw); return { part: box, source: "brain", confident: false, mystery: true, notice: box.description }; }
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
