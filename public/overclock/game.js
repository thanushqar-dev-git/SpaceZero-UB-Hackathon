(function () {
  const $ = (id) => document.getElementById(id);
  const rand = (n) => Math.floor(Math.random() * n);
  const pick = (a) => a[rand(a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ===================== PIXEL ART (original sprites) ===================== */
  const PAL = {
    k: "#14121f", g: "#8e97ad", G: "#c3cadb", w: "#eef1f8", b: "#3b6fd6", c: "#6fe3ff", o: "#ff9a3c", r: "#e63b46", R: "#ff7a6b",
    y: "#ffd43b", p: "#5b33b0", P: "#8d63f0", Q: "#b99bff", d: "#3a3f55", D: "#262a3b", s: "#4a3a2a", e: "#2b8a3e", E: "#56c26a", n: "#7a5532", N: "#9a6c40", x: "#5d6274", X: "#7f8598", m: "#a23585", M: "#e05cc0",
  };
  function sprite(rows) {
    const h = rows.length, w = Math.max(...rows.map((r) => r.length));
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d");
    rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const ch = row[i]; if (ch !== "." && PAL[ch]) { x.fillStyle = PAL[ch]; x.fillRect(i, j, 1, 1); } } });
    return c;
  }
  const DRONE = [sprite([
    "kkkkkk....kkkkkk",
    ".kGGk......kGGk.",
    "...kk..kk..kk...",
    "...kkkkggkkkk...",
    "..kgggGGGGgggk..",
    ".kgGGkccccGGgkkk",
    "kgGGkcwcccckGgok",
    "kgGGkccccckGGgok",
    ".kgGGkkkkkGGgkkk",
    "..kgggggggggk...",
    "...kdk...kdk....",
    "...kk.....kk....",
  ]), sprite([
    ".kkkkk....kkkkk.",
    "..kGGk....kGGk..",
    "...kk..kk..kk...",
    "...kkkkggkkkk...",
    "..kgggGGGGgggk..",
    ".kgGGkccccGGgkkk",
    "kgGGkcwcccckGgyk",
    "kgGGkccccckGGgyk",
    ".kgGGkkkkkGGgkkk",
    "..kgggggggggk...",
    "...kdk...kdk....",
    "...kk.....kk....",
  ])];
  const BOSS_ROWS = [
    "...........kk...........",
    "..........kRRk..........",
    "..........krrk..........",
    "...........kk...........",
    "...........kk...........",
    "...kkkkkkkkkkkkkkkkkk...",
    "..kPPPPPPPPPPPPPPPPPPk..",
    "..kPQQQQQQQQQQQQQQQQPk..",
    "kkkPQkkkkkQQQQkkkkkQPkkk",
    "kpkPQkrrrkQQQQkrrrkQPkpk",
    "kpkPQkrRrkQQQQkrRrkQPkpk",
    "kpkPQkkkkkQQQQkkkkkQPkpk",
    "kkkPQQQQQQQQQQQQQQQQPkkk",
    "..kPQQkwkwkwkwkwkwQQPk..",
    "..kPQQkkkkkkkkkkkkQQPk..",
    "..kPPPPPPPPPPPPPPPPPPk..",
    "...kkkkkkkkkkkkkkkkkk...",
    ".kkk..kxxxxxxxxxxk..kkk.",
    "kxXk.kxXXXXXXXXXXxk.kXxk",
    "kxXkkxXXcccccccXXXxkkXxk",
    "kxXk.kxXXcrrrcXXXxk.kXxk",
    ".kkk..kxXXXXXXXXxk..kkk.",
    "......kxxxxxxxxxxk......",
    "......kxk......kxk......",
    ".....kkkk......kkkk.....",
  ];
  const BOSS = sprite(BOSS_ROWS);
  const BOSS_HURT = sprite(BOSS_ROWS.map((r) => r.replace(/[PQp]/g, "w")));
  const BOSS_ANGRY = sprite(BOSS_ROWS.map((r, j) => (j >= 8 && j <= 11 ? r.replace(/r/g, "y").replace(/R/g, "w") : r).replace(/Q/g, "P")));

  /* ===================== HANGAR: pick your drone and your boss ===================== */
  // Extra bosses: hurt = white flash, angry = eyes go yellow
  const bossSet = (rows) => ({ img: sprite(rows), hurt: sprite(rows.map((r) => r.replace(/[^k.]/g, "w"))), angry: sprite(rows.map((r) => r.replace(/r/g, "y").replace(/R/g, "w"))) });
  const BOSSES = [
    { id: "hex", name: "HEX-9", flavor: "A smug robot that studies every move.", img: BOSS, hurt: BOSS_HURT, angry: BOSS_ANGRY },
    Object.assign({ id: "virux", name: "VIRUX", flavor: "A virus that spreads its spikes everywhere." }, bossSet([
    "........................",
    "........................",
    "........................",
    "........k.......k.......",
    ".......kEk.....kEk......",
    "........kekkkkkek.......",
    "........keEEEEEek.......",
    ".......kEEEEEEEEEk......",
    "...k..kEEEEEEEeEEEk..k..",
    "..kEkkEEEeEEEEEEEEEkkEk.",
    "...keeEErrrEEErrrEEeek..",
    "....kEEErRrEEErRrEEEk...",
    "....kEEErrrEEErrrEEEk...",
    "....kEEEEEEEEEEEEEEek...",
    "....kEEEEEEEEEEEEEeek...",
    "....kEEEEEEEEEEEeeeek...",
    "...keeEEewwwwwwweeeeek..",
    "..kEkkEEEEwEwEweeeekkEk.",
    "...k..kEEEEEEEeeeek..k..",
    ".......kEEEEEeeeek......",
    "........keEEeeeek.......",
    "........kekkkkkek.......",
    ".......kEk.....kEk......",
    "........k.......k.......",
    "........................",
  ])),
    Object.assign({ id: "kraken", name: "KRAKEN.EXE", flavor: "A squid that wraps its tentacles around your network." }, bossSet([
    "............k...........",
    "........kkkkMkkkk.......",
    ".......kMMMMMMMmmk......",
    "......kMMQMMMMMmmmk.....",
    ".....kMMMMMMMMQmmmmk....",
    "....kMMMMMMMMMMmmmmmk...",
    "....kMQMMMMMMMMmmmmmk...",
    "...kMMMMMMMMMMMmmQmmmk..",
    "...kMMMMwwwMMMwwwmmmmk..",
    "...kMMMMwrwMMMwrwmmmmk..",
    "...kMMMMwRwMMMwRwmmmmk..",
    "...kMMMMMMMMMMMmmmmmmk..",
    "....kMMMMMMMMMMmmmmmk...",
    "....kMMMMMpppppmmmmmk...",
    ".....kMMMMMMMMMmmmmk....",
    "...kkmmmmmmmmmmmmmmmk...",
    "..kmMkkmMkkmMkmMkmmMk...",
    "..kmMkkmMkkmMkmMmMmMk...",
    "...kmQkkmQkmQmQmQkmQk...",
    "....kmMkmMmMmMkmMkmMk...",
    "....kmMkmMmMmMkmMkkmMk..",
    "....kmQmQmQkmQkkmQkkmQk.",
    "...kmMmMkmMkmMk.kmMkmMk.",
    "...kmMmMkmMkkmMkkmMkmMk.",
    "....kkkk.kk..kk..kk.kk..",
  ])),
    Object.assign({ id: "skull", name: "SKULLBYTE", flavor: "A circuit skull that never forgets a pattern." }, bossSet([
    ".........kkkkkkk........",
    ".......kkwwwwwwwkk......",
    "......kwwwwwwwwwGGk.....",
    ".....kwGwwwwwwwwGGGk....",
    "....kwGwwwwwwwwwGGGGk...",
    "....kwwwwwwwwwwwGGGGk...",
    "...kwwwwwwwwwwwwGGGGGk..",
    "...kwGwwwwwwwwwwGGGGGk..",
    "..kwwwkkkkkwwwkkkkkGGGk.",
    "..kwwwkkkkkwwwkkkkkGGGk.",
    "..kwwwkrrrkwwwkrrrkGGGk.",
    "..kwwwkkRkkwwwkkRkkGGGk.",
    "..kwwwkkkkkwwwkkkkkGGGk.",
    "...kwwwwwwwwkwwwGGGGGk..",
    "...kwwwwwwwkkkwwGGGGGk..",
    "....kwwwwwwwwwwwGGGGk...",
    "....kwwwwwwwwwwwGGGGk...",
    ".....kGwGwGwGwGwGwGk....",
    ".....kGwGwGwGwGwGwGk....",
    ".....kgggcgggggcgggk....",
    ".....kgcccccccccccgk....",
    ".....kgggcgggggcgggk....",
    ".....kGwGwGwGwGwGwGk....",
    ".....kGGGGGGGGGGGGGk....",
    "......kkkkkkkkkkkkk.....",
  ])),
  ];
  const DRONES = [
    { id: "scout", name: "SCOUT", perk: "E", perkText: "+3 EMP damage", frames: DRONE },
    { id: "blade", name: "BLADE", perk: "L", perkText: "+3 LASER damage", frames: [sprite([
    "................",
    ".....kk.........",
    "....koyk........",
    "....kyyk........",
    ".kkkkyykkkkkkkk.",
    "kynnncywccwwwwwk",
    "kyNNNcyGGGGGGGk.",
    ".kkkkyykkkkkkk..",
    "....kyyk........",
    "....koyk........",
    ".....kk.........",
    "................",
  ]), sprite([
    "................",
    ".....kk.........",
    "....koyk........",
    "....kyyk........",
    ".kkkkyykkkkkkkk.",
    "kynnncywwwwccwwk",
    "kyNNNcyGGGGGGGk.",
    ".kkkkyykkkkkkk..",
    "....kyyk........",
    "....koyk........",
    ".....kk.........",
    "................",
  ])] },
    { id: "rocket", name: "ROCKET", perk: "M", perkText: "+3 MISSILE damage", frames: [sprite([
    ".....kk.........",
    "....krRk........",
    "...krRk.........",
    "..krRkkkkkkkk...",
    "..kGGGGGGGGGrkk.",
    ".koGGGGGGccGrrrk",
    ".koggggggbbgrrrk",
    "..kgggggggggrkk.",
    "..krRkkkkkkkk...",
    "...krRk.........",
    "....krRk........",
    ".....kk.........",
  ]), sprite([
    ".....kk.........",
    "....krRk........",
    "...krRk.........",
    "..krRkkkkkkkk...",
    ".kkGGGGGGGGGrkk.",
    "kyyGGGGGGccGrrrk",
    "koyggggggbbgrrrk",
    ".kkgggggggggrkk.",
    "..krRkkkkkkkk...",
    "...krRk.........",
    "....krRk........",
    ".....kk.........",
  ])] },
  ];
  const HKEY = "overclock.hangar.v1";
  let HANGAR = { drone: "scout", boss: "hex" };
  try { const v = JSON.parse(localStorage.getItem(HKEY)); if (v && DRONES.some((d) => d.id === v.drone) && BOSSES.some((b) => b.id === v.boss)) HANGAR = { drone: v.drone, boss: v.boss }; } catch (e) {}
  /* ===================== CAMPAIGN: planets (each with its own constellation) and difficulty ===================== */
  const PLANETS = [
    { id: "luna", name: "LUNA OUTPOST", boss: "hex", con: "Ori", tint: null, hp: 1, blurb: "Earth's Moon. Under Orion, the hunter." },
    { id: "mars", name: "MARS", boss: "virux", con: "Sco", tint: "#c2462a", hp: 1.1, blurb: "Red dust. Under Scorpius, the scorpion." },
    { id: "europa", name: "EUROPA", boss: "kraken", con: "Cyg", tint: "#5fa8d8", hp: 1.2, blurb: "Jupiter's ice moon. Under Cygnus, the swan." },
    { id: "titan", name: "TITAN", boss: "skull", con: "UMa", tint: "#d0902e", hp: 1.3, blurb: "Saturn's orange moon. Under the Great Bear." },
    { id: "core", name: "THE CORE", boss: "hex", con: "Cas", tint: "#9b6bff", hp: 1.5, blurb: "Final planet. HEX-9 returns, and it remembers you. Under Cassiopeia." },
  ];
  // noise = how often the boss guesses at random (null = the original game); startPhase 2 = it predicts from your very first move
  const DIFFS = {
    easy: { name: "EASY", desc: "Slow attacks. The boss guesses a lot.", noise1: .65, noise: .3, startPhase: 1, hp: .8, pdmg: .7, atk: 1.25, warn: 1.25, retune: null, adapt: .6, wallDown: 1.3 },
    normal: { name: "NORMAL", desc: "The original fight.", noise1: null, noise: null, startPhase: 1, hp: 1, pdmg: 1, atk: 1, warn: 1, retune: null, adapt: 1, wallDown: 1 },
    hard: { name: "HARD", desc: "No random guesses. It re-reads you every shot.", noise1: 0, noise: 0, startPhase: 1, hp: 1.2, pdmg: 1.15, atk: .85, warn: .9, retune: 1.1, adapt: 1.35, wallDown: .8 },
    perfect: { name: "RAGEBAIT", desc: "It reads every move from shot one and trash-talks you nonstop. Stay calm, stay random.", noise1: 0, noise: 0, startPhase: 2, hp: 1.35, pdmg: 1.3, atk: .72, warn: .8, retune: 0, adapt: 1.8, wallDown: .6 },
  };
  const DIFF_ORDER = ["easy", "normal", "hard", "perfect"];
  const CKEY = "overclock.campaign.v1";
  let CAMP = { unlocked: 0, best: {}, diff: "normal" };
  try { const v = JSON.parse(localStorage.getItem(CKEY)); if (v && Number.isInteger(v.unlocked)) CAMP = { unlocked: Math.min(PLANETS.length - 1, Math.max(0, v.unlocked)), best: v.best || {}, diff: DIFFS[v.diff] ? v.diff : "normal" }; } catch (e) {}
  const saveCamp = () => { try { localStorage.setItem(CKEY, JSON.stringify(CAMP)); } catch (e) {} };
  const RUN = { planet: Math.min(CAMP.unlocked, PLANETS.length - 1), diff: CAMP.diff };
  let SKYFOCUS = null; // the constellation behind the current planet
  const DF = () => (DEMO.on ? DIFFS.normal : DIFFS[RUN.diff]);
  const PL = () => (DEMO.on ? { hp: 1, tint: null, con: null } : PLANETS[RUN.planet]);
  const curBoss = () => BOSSES.find((b) => b.id === (DEMO.on ? HANGAR.boss : PLANETS[RUN.planet].boss)) || BOSSES[0];
  const curDrone = () => DRONES.find((d) => d.id === HANGAR.drone) || DRONES[0];
  // DEMO MODE state (defined early because BN() reads it). Everything else for the demo lives near the end of this file.
  const DEMO = { on: false };
  const BN = () => (DEMO.on ? "SENTINEL" : curBoss().name);
  const dmgFor = (m) => (m === "L" ? 9 : m === "M" ? 12 : 10) + (curDrone().perk === m ? 3 : 0);
  function preview(img, w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.imageSmoothingEnabled = false; const k = Math.floor(Math.min(w / img.width, h / img.height)); x.drawImage(img, (w - img.width * k) / 2, (h - img.height * k) / 2, img.width * k, img.height * k); return c.toDataURL(); }
  const MISSILE = sprite(["..kkkkkk..", ".kGGGGGGkk", "kroGGGGGGGk", ".kGGGGGGkk", "..kkkkkk.."]);
  const ICONS = {
    L: sprite(["............", "............", "...........k", "kkkkkkkkkkkc", "cccccccwwwwc", "wwwwwwwwwwwc", "cccccccwwwwc", "kkkkkkkkkkkc", "...........k", "............", "............", "............"]),
    M: sprite(["............", "............", "....kkkkk...", "...kGGGGGkk.", "kokGGGGGGGGk", "kykGGGGGGGGk", "kokGGGGGGGGk", "...kGGGGGkk.", "....kkkkk...", "............", "............", "............"]),
    E: sprite(["....kkkk....", "..kkyyyykk..", ".kyykkkkyyk.", ".kyk....kyk.", "kyk..kk..kyk", "kyk.kyyk.kyk", "kyk.kyyk.kyk", "kyk..kk..kyk", ".kyk....kyk.", ".kyykkkkyyk.", "..kkyyyykk..", "....kkkk...."]),
  };
  // block textures for the asteroid ground
  function blockTex(top) {
    const c = document.createElement("canvas"); c.width = 16; c.height = 16; const x = c.getContext("2d");
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      let col;
      if (top && j < 4) col = pick(["#4f8f3a", "#5ea545", "#447c32"]);
      else if (top && j === 4) col = Math.random() < .5 ? "#447c32" : "#6b4a2c";
      else col = pick(["#5b5f73", "#686d82", "#4f5366", "#5b5f73", "#7b6b8f"]);
      x.fillStyle = col; x.fillRect(i, j, 1, 1);
    }
    x.fillStyle = "#0004"; x.fillRect(0, 15, 16, 1); x.fillRect(15, 0, 1, 16);
    return c;
  }
  const TOPS = [blockTex(true), blockTex(true), blockTex(true)], ROCKS = [blockTex(false), blockTex(false)];
  ICONS.S = sprite(["..kkkkkkkk..", ".kyyyyyyyyk.", "kyywwyyyyyyk", "kywyyyyyyyyk", "kywyyykkyyyk", "kyyyykyykyyk", "kyyyykyykyyk", ".kyyyykkyyk.", ".kyyyyyyyyk.", "..kyyyyyyk..", "...kyyyyk...", "....kkkk...."]);
  ICONS.C = sprite(["kkkk........", "kcck........", "kcck........", "kkkk........", "....kkkk....", "....kook....", "....kook....", "....kkkk....", "........kkkk", "........kyyk", "........kyyk", "........kkkk"]);
  // minions: SPARK (fast, 1 HP) and TANK (slow, 3 HP)
  const SPARK = [sprite([
    "...kkkk...",
    "..kRRRRk..",
    ".kRwkkwRk.",
    "kkRRRRRRkk",
    "k.kPPPPk.k",
    "...kPPk...",
    "....kk....",
  ]), sprite([
    "...kkkk...",
    "..kRRRRk..",
    ".kRwkkwRk.",
    ".kRRRRRRk.",
    "kkkPPPPkkk",
    "...kPPk...",
    "....kk....",
  ])];
  const TANK = sprite([
    "..kkkkkkkk..",
    ".kxXXXXXXxk.",
    "kxXkkXXkkXxk",
    "kxXkrXXkrXxk",
    "kxXXXXXXXXxk",
    "kxPPPPPPPPxk",
    "kxPkkkkkkPxk",
    ".kxxxxxxxxk.",
    "kxk......kxk",
    "kkk......kkk",
  ]);
  const TANK_HIT = sprite(["..kkkkkkkk..", ".kwwwwwwwwk.", "kwwkkwwkkwwk", "kwwkwwwkwwwk", "kwwwwwwwwwwk", "kwwwwwwwwwwk", "kwwkkkkkkwwk", ".kwwwwwwwwk.", "kwk......kwk", "kkk......kkk"]);
  // paint icons on buttons
  [["aL", "L"], ["aM", "M"], ["aE", "E"], ["aS", "S"]].forEach(([id, k]) => { const c = $(id).querySelector("canvas").getContext("2d"); c.drawImage(ICONS[k], 0, 0); });

  /* ===================== PAGE SKY (behind the whole page) ===================== */
  function startPageSky() {
    const page = document.getElementById("sky"), screen = document.getElementById("screenSky");
    const lob = document.getElementById("lobbySky");
    if (lob) mountStarSky(lob, (w, h, dpr) => ({ unit: 260 * dpr, count: 6, top: 20 * dpr, bottom: h - 20 * dpr, density: 1400 * dpr * dpr, speed: 7 * dpr, alpha: .9 }));
    if (page) mountStarSky(page, (w, h, dpr) => ({ unit: 230 * dpr, count: Math.max(2, Math.min(6, Math.round(w / (420 * dpr)))), top: 30 * dpr, bottom: h - 40 * dpr, density: 2600 * dpr * dpr, speed: 5 * dpr, alpha: .55 }));
    if (screen) mountStarSky(screen, (w, h, dpr) => ({ unit: w * .3, count: 6, top: h * .05, bottom: h * .78, density: 900 * dpr * dpr, speed: w * .012, alpha: 1 }));
  }

  /* ===================== WORLD ===================== */
  const cv = $("game"), g = cv.getContext("2d"); g.imageSmoothingEnabled = false;
  const W = 320, H = 180, LANES = [40, 82, 124], DX = 34, BX = 214, BY = 40, BS = 4;
  const stars = Array.from({ length: 70 }, () => ({ x: rand(W), y: rand(140), s: Math.random() < .2 ? 2 : 1, v: .05 + Math.random() * .25 }));

  /* ===================== STAR SKY (smooth, drawn at screen resolution) ===================== */
  // Real constellations. Star = [x, y, magnitude, color?] with x and y in units of the constellation's width,
  // so every shape keeps its true proportions. Lines join star indexes.
  const CONSTELLATIONS = [
    { name: "BIG DIPPER", size: 1, s: [[0, .30, 1.9], [.17, .20, 2.2], [.32, .18, 1.8], [.47, .22, 3.3], [.50, .42, 2.4], [.80, .44, 2.4], [.78, .18, 1.8]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
    { name: "CASSIOPEIA", size: .8, s: [[0, .12, 2.3], [.24, .40, 2.2], [.50, .26, 2.5], [.74, .46, 2.7], [1, .20, 3.4]], l: [[0, 1], [1, 2], [2, 3], [3, 4]] },
    { name: "ORION", size: .62, s: [[.45, 0, 3.4], [.18, .18, .5, "#ffb27a"], [.74, .22, 1.6], [.38, .62, 1.8], [.50, .58, 1.7], [.62, .54, 2.2], [.25, 1.02, 2.1], [.86, .98, .2, "#bcd6ff"]], l: [[0, 1], [0, 2], [1, 3], [2, 5], [3, 4], [4, 5], [3, 6], [5, 7]] },
    { name: "CYGNUS", size: .62, s: [[.5, 0, 1.3], [.5, .36, 2.2], [.12, .44, 2.5], [.86, .28, 2.9], [.52, .95, 3.1, "#ffd27a"]], l: [[0, 1], [1, 4], [2, 1], [1, 3]] },
    { name: "LEO", size: .9, s: [[.12, 0, 3.0], [.24, .10, 3.4], [.20, .30, 2.1], [.12, .62, 1.4], [.72, .30, 2.6], [.72, .52, 3.3], [1, .44, 2.1]], l: [[0, 1], [1, 2], [2, 3], [2, 4], [4, 6], [6, 5], [5, 3]] },
    { name: "LYRA", size: .42, s: [[.30, 0, 0, "#d6e4ff"], [.40, .32, 3.8], [.68, .36, 3.9], [.60, .80, 3.2], [.30, .74, 3.5], [.12, .10, 3.9]], l: [[0, 1], [0, 5], [1, 2], [2, 3], [3, 4], [4, 1]] },
  ];
  function makeStarSky(w, h, opt) {
    const unit = opt.unit, order = CONSTELLATIONS.slice().sort(() => Math.random() - .5);
    let x = w * (.05 + Math.random() * .15);
    const cons = order.slice(0, opt.count).map((c) => {
      const cw = unit * c.size * (.9 + Math.random() * .2), ch = cw * Math.max(...c.s.map((q) => q[1]));
      const k = { c, x, w: cw, h: ch, y: opt.top + Math.random() * Math.max(1, opt.bottom - opt.top - ch), ph: Math.random() * 6 };
      x += cw + unit * (.35 + Math.random() * .45);
      return k;
    });
    const dust = Array.from({ length: Math.round((w * h) / opt.density) }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() < .07 ? 1.1 : .3 + Math.random() * .45, ph: Math.random() * 6, tw: Math.random() < .3, warm: Math.random() < .12 }));
    return { w, h, cons, span: Math.max(x, w + unit), dust, speed: opt.speed, alpha: opt.alpha, shoot: null };
  }
  function drawStarSky(ctx, sky, t, dt, dpr) {
    const A = sky.alpha, mv = STILL ? 0 : dt;
    ctx.clearRect(0, 0, sky.w, sky.h);
    if (window.RealSky) {
      // the real sky above the player's chosen place, right now, slowly drifting past the observation deck
      if (!sky.view) sky.view = { az: 120 + Math.random() * 120, alt: 38, fov: Math.max(70, Math.min(130, sky.w / dpr / 10)), pan: 1.1, alpha: A, labels: A < 1 };
      sky.view.still = STILL;
      if (ctx.canvas.id === "screenSky" && SKYFOCUS && window.RealSky.locate) { // planet background: its constellation, where it really is right now
        if (sky.baseFov == null) sky.baseFov = sky.view.fov;
        if (sky.fAb !== SKYFOCUS || t - (sky.fT || 0) > 3) { const L = window.RealSky.locate(SKYFOCUS); if (L) { sky.fAz = L.az; sky.fAlt = L.alt; } sky.fT = t; sky.fAb = SKYFOCUS; }
        sky.view.focus = SKYFOCUS; sky.view.pan = 0; sky.view.az = sky.fAz + (STILL ? 0 : Math.sin(t * .05) * 3); sky.view.alt = sky.fAlt + 4; sky.view.fov = Math.max(55, Math.min(85, sky.w / dpr / 12));
      } else if (sky.view.focus) { sky.view.focus = null; sky.view.pan = 1.1; if (sky.baseFov != null) sky.view.fov = sky.baseFov; }
      window.RealSky.draw(ctx, sky.w, sky.h, sky.view, t, dt, dpr);
      if (sky.view.focus && PL().tint) { const gr = ctx.createLinearGradient(0, sky.h * .45, 0, sky.h); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, PL().tint + "55"); ctx.fillStyle = gr; ctx.fillRect(0, 0, sky.w, sky.h); }
    } else {
    // background dust
    for (const d of sky.dust) {
      d.x -= mv * sky.speed * .35; if (d.x < 0) d.x += sky.w;
      const a = d.tw && !STILL ? .35 + .4 * (.5 + .5 * Math.sin(t * 1.6 + d.ph)) : .55;
      ctx.globalAlpha = a * A; ctx.fillStyle = d.warm ? "#ffe2bf" : "#cfd8ff";
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r * dpr, 0, 6.283); ctx.fill();
    }
    // constellations
    for (const k of sky.cons) {
      k.x -= mv * sky.speed; if (k.x + k.w < -40 * dpr) k.x += sky.span;
      if (k.x > sky.w + 40 * dpr) continue;
      const pts = k.c.s.map((q) => [k.x + q[0] * k.w, k.y + q[1] * k.w]);
      const pulse = .85 + .15 * Math.sin(t * .6 + k.ph);
      ctx.globalAlpha = 1; ctx.lineWidth = dpr; ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(150,170,255," + (.36 * A * pulse).toFixed(3) + ")";
      ctx.beginPath();
      for (const [a, b] of k.c.l) { // lines stop short of each star, like a star chart
        const [x1, y1] = pts[a], [x2, y2] = pts[b], len = Math.hypot(x2 - x1, y2 - y1), gap = Math.min(5 * dpr, len * .25);
        const ux = (x2 - x1) / len, uy = (y2 - y1) / len;
        ctx.moveTo(x1 + ux * gap, y1 + uy * gap); ctx.lineTo(x2 - ux * gap, y2 - uy * gap);
      }
      ctx.stroke();
      k.c.s.forEach((q, i) => {
        const [x, y] = pts[i], r = Math.max(.7, Math.min(2.4, (4.2 - q[2]) * .62)) * dpr, col = q[3] || "#eef2ff";
        const tw = STILL ? 1 : .8 + .2 * Math.sin(t * 2.4 + k.ph + i * 1.9);
        const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 4.5);
        glow.addColorStop(0, "rgba(190,205,255," + (.32 * A * tw).toFixed(3) + ")"); glow.addColorStop(1, "rgba(190,205,255,0)");
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, r * 4.5, 0, 6.283); ctx.fill();
        ctx.globalAlpha = A * tw; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1;
      });
      ctx.font = Math.round(13 * dpr) + 'px "VT323", monospace'; ctx.fillStyle = "rgba(160,175,255," + (.42 * A).toFixed(3) + ")";
      ctx.fillText(k.c.name, k.x, k.y + k.h + 16 * dpr);
    }
    }
    // a shooting star now and then
    if (!STILL && !sky.shoot && Math.random() < .0025) sky.shoot = { x: sky.w * (.3 + Math.random() * .7), y: sky.h * Math.random() * .4, l: 1 };
    const sh = sky.shoot;
    if (sh) {
      sh.x -= dt * 520 * dpr; sh.y += dt * 210 * dpr; sh.l -= dt * 1.4;
      const tail = ctx.createLinearGradient(sh.x, sh.y, sh.x + 90 * dpr, sh.y - 36 * dpr);
      tail.addColorStop(0, "rgba(255,255,255," + Math.max(0, sh.l * A).toFixed(3) + ")"); tail.addColorStop(1, "rgba(255,255,255,0)");
      ctx.strokeStyle = tail; ctx.lineWidth = 1.4 * dpr; ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.lineTo(sh.x + 90 * dpr, sh.y - 36 * dpr); ctx.stroke();
      if (sh.l <= 0) sky.shoot = null;
    }
  }
  // Mount a star sky on a canvas that tracks its element's size
  function mountStarSky(canvas, opt) {
    const ctx = canvas.getContext("2d"); let sky = null, dpr = 1, t = 0, last = performance.now();
    const size = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (sky && canvas.width === w && canvas.height === h) return;
      canvas.width = w; canvas.height = h;
      const o = opt(w, h, dpr); sky = makeStarSky(w, h, o);
    };
    size(); addEventListener("resize", size);
    const loop = (now) => { const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt; size(); if (DAY) drawDaySky(ctx, sky, t, dt, dpr); else drawStarSky(ctx, sky, t, dt, dpr); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  /* ===================== BACKDROP (pre-rendered once) ===================== */
  const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  const dith = (x, y) => (BAYER[y & 3][x & 3] + .5) / 16;
  const hexRGB = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  function paint(w, h, fn) { // fn(x,y) -> "#rrggbb" or null, written straight into pixels
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d"), im = x.createImageData(w, h), cache = {};
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const col = fn(i, j); if (!col) continue;
      const rgb = cache[col] || (cache[col] = hexRGB(col)), o = (j * w + i) * 4;
      im.data[o] = rgb[0]; im.data[o + 1] = rgb[1]; im.data[o + 2] = rgb[2]; im.data[o + 3] = 255;
    }
    x.putImageData(im, 0, 0); return c;
  }
  function valueNoise(w, h, cell, seed) { // smooth noise that wraps left-right, so it can scroll forever
    const gw = Math.round(w / cell), gh = Math.ceil(h / cell) + 2;
    let s0 = seed; const r = () => ((s0 = (s0 * 16807) % 2147483647) / 2147483647);
    const lat = Array.from({ length: gh }, () => Array.from({ length: gw }, r));
    const sm = (t) => t * t * (3 - 2 * t);
    return (x, y) => {
      const fx = x / cell, fy = y / cell, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = sm(fx - x0), ty = sm(fy - y0);
      const a = lat[y0][((x0 % gw) + gw) % gw], b = lat[y0][((x0 + 1) % gw + gw) % gw], c = lat[y0 + 1][((x0 % gw) + gw) % gw], d = lat[y0 + 1][((x0 + 1) % gw + gw) % gw];
      return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
    };
  }
  // ringed planet
  const PLANET = (() => {
    const R = 15, cx = 26, cy = 20, ring = (x, y) => { const e = ((x - cx) / 25) ** 2 + ((y - cy - (x - cx) * .22) / 5.5) ** 2; return e > .78 && e < 1; };
    return paint(52, 40, (x, y) => {
      const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy), front = dy - dx * .22 > 0;
      if (ring(x, y) && (front || d > R)) return (x + y) % 3 ? "#c9a96b" : "#8f7447";
      if (d > R) return null;
      const light = (-dx * .6 - dy * .8) / R, band = Math.sin(y * .9 + dx * .1) > .55;
      const crater = Math.hypot(dx + 5, dy - 4) < 3 || Math.hypot(dx - 6, dy + 6) < 2;
      let col = light > .35 ? "#8f7bd6" : light > -.05 + dith(x, y) * .25 ? "#6a56b8" : light > -.45 + dith(x, y) * .25 ? "#46368a" : "#2b2160";
      if (band && light > -.3) col = light > .2 ? "#a593e6" : "#5a47a3";
      if (crater) col = light > 0 ? "#5a47a3" : "#241b52";
      return col;
    });
  })();
  // moon-rock ground blocks with glowing crystal ore
  function rockBlock(top, seed) {
    const n = valueNoise(16, 16, 5, seed), ore = seed % 4 === 0, oreCol = seed % 8 === 0 ? "#ff7ad9" : "#6fe3ff";
    return paint(16, 16, (x, y) => {
      if (top && y === 0) return x % 5 === 2 ? "#a7a2c4" : "#8a86a8";
      if (top && y === 1) return "#6d6990";
      if (ore && Math.abs(x - 8) + Math.abs(y - (top ? 9 : 7)) < 3 && (x + y) % 2 === 0) return oreCol;
      if (Math.hypot(x - (seed % 9 + 4), y - (seed % 7 + 6)) < 2.3) return "#2f2c47";
      const v = n(x, y) + dith(x, y) * .3;
      if (x === 15 || y === 15) return "#24223a";
      return v > .85 ? "#5b5878" : v > .55 ? "#46435f" : "#37344f";
    });
  }
  const ROCK_TOP = Array.from({ length: 6 }, (_, i) => rockBlock(true, i * 7 + 3));
  const ROCK_LOW = Array.from({ length: 6 }, (_, i) => rockBlock(false, i * 11 + 5));
  let groundX = 0;
  let skyT = 0, skyLast = performance.now();
  const STILL = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let DAY = false; try { DAY = localStorage.getItem("overclock.day") === "1"; } catch (e) {}

  // Daytime sky: blue gradient, a sun, drifting clouds in two layers, and a few birds
  function makeClouds(w, h, dpr) {
    const mk = (far) => {
      const s = (far ? .55 : 1) * Math.max(h * .09, 22 * dpr), n = 4 + rand(4);
      const puffs = Array.from({ length: n }, (_, i) => [(i - n / 2) * s * .7 + (Math.random() - .5) * s * .3, -Math.random() * s * .45, s * (.55 + Math.random() * .45)]);
      return { far, x: Math.random() * w, y: (far ? .08 : .14) * h + Math.random() * h * (far ? .3 : .42), puffs, v: (far ? 4 : 10) * dpr * (.7 + Math.random() * .6), s };
    };
    return [...Array.from({ length: 5 }, () => mk(true)), ...Array.from({ length: 4 }, () => mk(false))];
  }
  function drawDaySky(ctx, sky, t, dt, dpr) {
    const w = sky.w, h = sky.h, mv = STILL ? 0 : dt;
    if (!sky.clouds) { sky.clouds = makeClouds(w, h, dpr); sky.birds = Array.from({ length: 3 }, (_, i) => ({ x: w * (.3 + i * .25), y: h * (.18 + Math.random() * .2), ph: Math.random() * 6 })); }
    const grd = ctx.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, "#4fa8ec"); grd.addColorStop(.6, "#8fd0fa"); grd.addColorStop(1, "#d8f1ff");
    ctx.globalAlpha = 1; ctx.fillStyle = grd; ctx.fillRect(0, 0, w, h);
    // sun
    const sx = w * .13, sy = h * .17, sr = Math.max(14 * dpr, h * .065);
    const glow = ctx.createRadialGradient(sx, sy, sr * .6, sx, sy, sr * 4);
    glow.addColorStop(0, "rgba(255,244,190,.75)"); glow.addColorStop(1, "rgba(255,244,190,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(sx, sy, sr * 4, 0, 6.283); ctx.fill();
    ctx.fillStyle = "#fff6c7"; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, 6.283); ctx.fill();
    // clouds: far layer first, then near
    for (const c of sky.clouds) {
      c.x -= mv * c.v; if (c.x < -c.s * 4) { c.x = w + c.s * 4; c.y = (c.far ? .08 : .14) * h + Math.random() * h * (c.far ? .3 : .42); }
      ctx.globalAlpha = c.far ? .55 : .95;
      ctx.fillStyle = c.far ? "#e6f4ff" : "#d4e6f6";
      for (const [dx, dy, r] of c.puffs) { ctx.beginPath(); ctx.arc(c.x + dx, c.y + dy + r * .18, r, 0, 6.283); ctx.fill(); }
      ctx.fillStyle = "#ffffff";
      for (const [dx, dy, r] of c.puffs) { ctx.beginPath(); ctx.arc(c.x + dx, c.y + dy, r * .92, 0, 6.283); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    // birds
    ctx.strokeStyle = "rgba(40,50,80,.55)"; ctx.lineWidth = 1.4 * dpr; ctx.lineCap = "round";
    for (const b of sky.birds) {
      b.x -= mv * 18 * dpr; if (b.x < -20 * dpr) { b.x = w + 40 * dpr + Math.random() * w * .5; b.y = h * (.12 + Math.random() * .25); }
      const f = Math.sin(t * 9 + b.ph) * 3 * dpr, s2 = 5 * dpr;
      ctx.beginPath(); ctx.moveTo(b.x - s2, b.y - f); ctx.quadraticCurveTo(b.x - s2 / 2, b.y - s2 * .6, b.x, b.y); ctx.quadraticCurveTo(b.x + s2 / 2, b.y - s2 * .6, b.x + s2, b.y - f); ctx.stroke();
    }
  }
  const ground = Array.from({ length: 22 }, (_, i) => ({ t: pick(TOPS), r: pick(ROCKS) }));
  const NAMES = { L: "LASER", M: "MISSILE", E: "EMP" }, COL = { L: "#6fe3ff", M: "#ff9a3c", E: "#ffd43b" };
  const SHIELD = { L: "MIRROR", M: "FLAK", E: "GROUNDING" };
  /* ===================== COMBO LOADOUT (saved on this device) ===================== */
  const DEFAULT_LOADOUT = [{ name: "DOUBLE TAP", seq: "LLM" }, { name: "BLACKOUT", seq: "MEL" }, { name: "STATIC SANDWICH", seq: "ELE" }];
  const LKEY = "overclock.loadout.v1";
  function loadLoadout() {
    try {
      const v = JSON.parse(localStorage.getItem(LKEY));
      if (Array.isArray(v) && v.length === 3 && v.every((c) => c && /^[LME]{3}$/.test(c.seq) && typeof c.name === "string")) return v.map((c) => ({ name: c.name.slice(0, 16) || "COMBO", seq: c.seq }));
    } catch (e) {}
    return DEFAULT_LOADOUT.map((c) => ({ ...c }));
  }
  function saveLoadout() { try { localStorage.setItem(LKEY, JSON.stringify(LOADOUT)); } catch (e) {} }
  let LOADOUT = loadLoadout();
  const comboBonus = (seq) => 20 + (new Set(seq).size === 3 ? 6 : 0); // mixing all 3 attacks pays extra
  const COMBO_KEYS = [["4", "z"], ["5", "x"], ["6", "c"]];
  const COMBO_CD = 3.5;
  const esc = (t) => String(t).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  let MAXB = 400; // boss health; scaled by planet and difficulty in reset()

  /* ===================== THE LEARNING MODEL ===================== */
  function newBrain() {
    return {
      c1: {}, c2: {}, c3: {}, ctx: {}, f: { L: 0, M: 0, E: 0 }, recent: { L: 1, M: 1, E: 1 }, hist: [], lane: { 0: 0, 1: 0, 2: 0 }, dodge: {},
      guesses: 0, right: 0, comboSeen: {}, custom: {},
      w: { FREQ: 1, RECENT: 1, ORDER1: 1, ORDER2: 1, ORDER3: 1, CONTEXT: 1 }, // how much it trusts each predictor (learned online)
      move: { tries: 0, hits: 0, react: [], dodgeCtx: {} }, // movement model
    };
  }
  // How likely HEX-9 is to read a combo it has seen `seen` times before
  const adaptChance = (seen) => (seen <= 0 ? 0 : Math.min(DF().adapt > 1 ? 0.97 : 0.92, (0.4 * seen + (S.phase - 1) * 0.1) * DF().adapt));
  const comboLabel = (seq) => { const n = LOADOUT.find((c) => c.seq === seq); return n ? n.name : seq.split("").map((k) => NAMES[k]).join("-"); };
  function favCombo() {
    const top = Object.entries(S.brain.custom).sort((a, b) => b[1] - a[1])[0];
    return top ? comboLabel(top[0]) : undefined;
  }
  /* The boss runs six small predictors at once and learns which one reads YOU best.
     Each guesses your next attack. After every attack, predictors that guessed well get more say (the Hedge algorithm). */
  const EXPERTS = {
    FREQ: { name: "Overall habit", phase: 1 },
    RECENT: { name: "Recent streak", phase: 1 },
    ORDER1: { name: "After last move", phase: 2 },
    CONTEXT: { name: "Lane + wall", phase: 2 },
    ORDER2: { name: "Last 2 moves", phase: 3 },
    ORDER3: { name: "Last 3 moves", phase: 3 },
  };
  function norm(t, prior) { // counts -> probabilities, with a small prior so nothing is ever 0
    const s0 = { L: (t && t.L || 0) + prior, M: (t && t.M || 0) + prior, E: (t && t.E || 0) + prior }, n = s0.L + s0.M + s0.E;
    return { L: s0.L / n, M: s0.M / n, E: s0.E / n, n: n - 3 * prior };
  }
  function dist(table, key) { return norm(table[key], 1); }
  const ctxKey = () => S.lane + "|" + (S.shield || "-");
  function expertDists() {
    const B = S.brain, h = B.hist, d = {};
    d.FREQ = norm(B.f, 1); d.RECENT = norm(B.recent, .3);
    if (h.length >= 1) d.ORDER1 = norm(B.c1[h[h.length - 1]], .6);
    d.CONTEXT = norm(B.ctx[ctxKey()], .6);
    if (h.length >= 2) d.ORDER2 = norm(B.c2[h.slice(-2).join("")], .5);
    if (h.length >= 3) d.ORDER3 = norm(B.c3[h.slice(-3).join("")], .5);
    return d;
  }
  function predict() {
    const B = S.brain, d = expertDists(), out = { L: 0, M: 0, E: 0 }; let wsum = 0;
    for (const k in d) {
      if (EXPERTS[k].phase > S.phase || (d[k].n < 1 && k !== "FREQ")) continue; // locked until its phase, or no data yet
      const w = B.w[k]; wsum += w; ["L", "M", "E"].forEach((m) => (out[m] += w * d[k][m]));
    }
    if (!wsum) return norm(null, 1);
    ["L", "M", "E"].forEach((m) => (out[m] /= wsum));
    return out;
  }
  function bestExpert() {
    const B = S.brain; let best = "FREQ";
    for (const k in B.w) if (EXPERTS[k].phase <= S.phase && B.w[k] > B.w[best]) best = k;
    return best;
  }
  function learn(m) {
    const B = S.brain, h = B.hist;
    // 1. score every predictor on what you actually did, then renormalize their weights
    const d = expertDists(); let tot = 0;
    for (const k in d) if (d[k].n >= 1 || k === "FREQ" || k === "RECENT") B.w[k] *= Math.exp(.7 * (d[k][m] - 1 / 3));
    for (const k in B.w) { B.w[k] = Math.max(.05, Math.min(20, B.w[k])); tot += B.w[k]; }
    for (const k in B.w) B.w[k] = .92 * (B.w[k] / tot * 6) + .08; // keep a little trust in every predictor so it can switch when you change style
    // 2. update the counts (old habits fade a little so it keeps up when you change style)
    const bump = (t, key) => { const r = (t[key] = t[key] || { L: 0, M: 0, E: 0 }); ["L", "M", "E"].forEach((x) => (r[x] *= .96)); r[m] += 1; };
    B.f[m]++;
    ["L", "M", "E"].forEach((x) => (B.recent[x] *= .7)); B.recent[m] += 1;
    bump(B.ctx, ctxKey());
    if (h.length >= 1) bump(B.c1, h[h.length - 1]);
    if (h.length >= 2) bump(B.c2, h.slice(-2).join(""));
    if (h.length >= 3) bump(B.c3, h.slice(-3).join(""));
    h.push(m); if (h.length > 60) h.shift();
    maybeShiftWall();
  }
  // When it is confident about your next attack, it re-tunes the wall against it (with a cooldown)
  function maybeShiftWall() {
    if ((S.pow && S.pow.sc > 0) || !S.shield || S.phase < 2 || (S.wallShiftCd || 0) > 0) return;
    const p = predict(), top = ["L", "M", "E"].sort((a, b) => p[b] - p[a])[0];
    if (top !== S.shield && p[top] >= .58) {
      S.shield = top; S.bossShieldFlash = .7; S.wallShiftCd = S.phase === 2 ? 7 : 5;
      banner("WALL SHIFTED: NO " + NAMES[top]); tone(300, .25, "square", .05, 700);
      setMind("I saw that coming. " + Math.round(p[top] * 100) + "% sure your next shot was " + NAMES[top] + ".");
      renderBrain(); renderAttackHints();
    }
  }

  function chooseShield() {
    const p = predict(); S.pred = p;
    let best = "L"; for (const k of ["M", "E"]) if (p[k] > p[best]) best = k;
    const D = DF();
    if (D.noise1 === null) {
      if (S.phase === 1 && Math.random() < .5) best = pick(["L", "M", "E"]); // warming up: half guesses
      else if (Math.random() < (S.phase === 2 ? .1 : .04)) best = pick(["L", "M", "E"]); // a little noise keeps it fair
    } else if (Math.random() < (S.phase === 1 ? D.noise1 : D.noise)) best = pick(["L", "M", "E"]); // difficulty sets how often it guesses
    if (S.lockT > 0 && S.shieldLock) best = S.shieldLock; // SHIELD_TRAP plan: shield stays locked
    if (S.pow && S.pow.sc > 0) best = pick(["L", "M", "E"]); // SCRAMBLER power-up: it can't read you
    S.shieldNext = best; // the type the NEXT wall will be built from
    renderBrain();
  }

  /* ===================== THE WALL: boss shield with its own health ===================== */
  // While the wall is up, every shot hits the wall. Its own type barely scratches it (1), the other two crack it (3).
  // Break it and the boss is open to everything until it rebuilds.
  const WALL_HP = [15, 18, 22], WALL_DOWN = [3.5, 3, 2.5];
  function raiseWall(type, frac, why) {
    chooseShield();
    S.shield = type || S.shieldNext; S.wallMax = WALL_HP[S.phase - 1]; S.wallHp = Math.ceil(S.wallMax * (frac || 1)); S.wallDown = 0;
    S.wallOrder = Array.from({ length: 22 }, (_, i) => i).sort(() => Math.random() - .5); // which blocks fall off first
    S.bossShieldFlash = .7; S.shieldSwap = 0;
    if (why !== "start") { banner(why || "WALL REBUILT"); tone(220, .3, "square", .05, 660); if (DEMO.on) demoEvent("mfa"); }
    renderBrain(); renderAttackHints();
  }
  function damageWall(d, y, resisted) {
    S.wallHp = Math.max(0, S.wallHp - d); S.lastHitT = S.t; S.blocks++;
    S.resistRun = resisted ? (S.resistRun || 0) + 1 : 0;
    if (S.resistRun === 3) { const others = ["L", "M", "E"].filter((k) => k !== S.shield).map((k) => NAMES[k]).join(" or "); coach("<b class=\"no\">" + NAMES[S.shield] + "</b> bounces off this wall. Try <b class=\"yes\">" + others + "</b>.", 3000); }
    (S.shieldHits = S.shieldHits || []).push({ y, t: .3 });
    burst(shieldX(y), y, COL[S.shield], resisted ? 4 : 10);
    pop(shieldX(y) - 4, y - 6, resisted ? (DEMO.on ? "BLOCKED" : "RESIST") : "-" + d, resisted ? (DEMO.on ? "#ffd43b" : "#8f8ab0") : "#ffffff");
    tone(resisted ? 1400 : 700, .06, "square", .04);
    if (S.wallHp <= 0) breakWall(); else renderBrain();
  }
  function breakWall() {
    for (let r = 0; r < WALL.rows; r++) for (let k = 0; k < 2; k++) { // blocks fly apart
      const x = wallRowX(r) + k * 13 + 6, y = WALL.top + r * WALL.rowH + 5;
      for (let q = 0; q < 3; q++) S.parts.push({ x, y, vx: -40 - rand(120), vy: (Math.random() - .7) * 140, l: .8 + Math.random() * .4, c: COL[S.shield] });
    }
    S.shield = null; S.wallDown = WALL_DOWN[S.phase - 1] * DF().wallDown; S.shake = 12; freeze(.09);
    banner("WALL DOWN"); tone(90, .5, "sawtooth", .09, 40); tone(1200, .2, "square", .05, 300);
    setMind("My wall is down. I need " + S.wallDown.toFixed(1) + " seconds to rebuild it.");
    renderBrain(); renderAttackHints(); coach("Wall's down. <b class=\"yes\">Everything hits now.</b>", 2400);
  }
  // Plain-language help: the attack buttons say which ones work right now
  const BTN = { L: "aL", M: "aM", E: "aE" };
  function renderAttackHints() {
    ["L", "M", "E"].forEach((k) => {
      const b = $(BTN[k]); let tag = b.querySelector(".tag");
      if (!tag) { tag = document.createElement("i"); tag.className = "tag"; b.appendChild(tag); }
      const weak = S.mode === "play" && S.shield === k, open = S.mode === "play" && !S.shield;
      b.classList.toggle("weak", weak); b.classList.toggle("strong", S.mode === "play" && !!S.shield && !weak); b.classList.toggle("open", open);
      tag.textContent = weak ? "✕" : "";
    });
  }
  let coachT = null;
  function coach(text, ms, step) {
    if (DEMO.on) return; // demo mode has its own captions
    const c = $("coach");
    c.innerHTML = '<span class="ci">i</span><span class="ct">' + text + "</span>" + (step ? '<span class="dots">' + [1, 2, 3].map((k) => '<i class="' + (k <= step ? "on" : "") + '"></i>').join("") + "</span>" : "");
    c.classList.remove("on"); void c.offsetWidth; c.classList.add("on");
    clearTimeout(coachT); coachT = setTimeout(() => c.classList.remove("on"), ms || 3200);
  }

  let tutorialDone = false;
  function startTutorial() {
    if (tutorialDone) return; tutorialDone = true;
    const n = () => NAMES[S.shield] || "LASER", others = () => ["L", "M", "E"].filter((k) => k !== S.shield).map((k) => NAMES[k]).join(" or ");
    const steps = [
      [0, 1, () => "The boss hides behind a <b>wall</b>. Break it first."],
      [3400, 2, () => S.shield ? "This wall shrugs off <b class=\"no\">" + n() + "</b>. Hit it with <b class=\"yes\">" + others() + "</b>." : null],
      [6800, 3, () => "Once it shatters, <b class=\"yes\">hit the boss</b> before it rebuilds."],
      [10200, 0, () => "Red lanes mean incoming fire. <b>W</b> and <b>S</b> to dodge."],
    ];
    steps.forEach(([at, step, f]) => setTimeout(() => { if (S.mode === "play") { const t = f(); if (t) coach(t, 3200, step); } }, at));
  }
  function pop(x, y, txt, c) { (S.pops = S.pops || []).push({ x, y, txt, c, t: .7 }); }

  /* ===================== POWER-UPS: capsules drift in, fly into one to grab it ===================== */
  const PUPS = {
    od: { name: "OVERDRIVE", col: "#ff9a3c", ch: "O", dur: 7, line: "Fire rate doubled." },
    sc: { name: "SCRAMBLER", col: "#ff7ad9", ch: "?", dur: 8, line: "Its sensors are jammed. It can't read you." },
    pi: { name: "PIERCE", col: "#6fe3ff", ch: "P", dur: 7, line: "Shots crack the wall even when it guessed right." },
    hp: { name: "REPAIR", col: "#63e08b", ch: "+", dur: 0, line: "+30 health." },
    sh: { name: "BUBBLE", col: "#ffd43b", ch: "B", dur: 0, line: "Free 3-second shield." },
  };
  const PUP_KEYS = Object.keys(PUPS);
  function spawnPup() {
    const k = S.you < 45 && Math.random() < .45 ? "hp" : pick(PUP_KEYS), l = rand(3);
    S.pups.push({ k, x: BX - 34, y: LANES[l], t: 0 }); S.pupT = 10 + rand(7); burst(BX - 34, LANES[l], PUPS[k].col, 10);
    [1047, 1319].forEach((f, i) => setTimeout(() => tone(f, .07, "triangle", .04), i * 70));
  }
  function grabPup(u) {
    const P = PUPS[u.k]; audio(); [660, 880, 1320].forEach((f, i) => setTimeout(() => tone(f, .08, "square", .05), i * 60));
    burst(DX + 10, S.laneY, P.col, 26); burst(DX + 10, S.laneY, "#ffffff", 10); banner("POWER-UP: " + P.name);
    if (u.k === "hp") { S.you = Math.min(100, S.you + 30); renderBars(); }
    else if (u.k === "sh") { S.dShield = Math.max(S.dShield, DSHIELD_TIME); S.shieldPop = 0; renderShieldBtn(); }
    else S.pow[u.k] = P.dur;
    if (u.k === "sc") { setMind("My sensors are jammed. For " + P.dur + " seconds I can't read you."); bossSays("counter", "Static? Clever. It won't last."); }
    coach("<b class=\"yes\">" + P.name + "</b>: " + P.line, 2600);
  }
  function updatePups(dt) {
    for (const k in S.pow) if (S.pow[k] > 0) { S.pow[k] -= dt; if (S.pow[k] <= 0) { S.pow[k] = 0; tone(300, .15, "triangle", .04, 150); } }
    S.pupT -= dt; if (S.pupT <= 0) spawnPup();
    S.pups = S.pups.filter((u) => {
      u.x -= 42 * dt; u.t += dt;
      if (u.x < DX + 22 && u.x > DX - 10 && Math.abs(u.y - S.laneY) < 12) { grabPup(u); return false; }
      return u.x > -20;
    });
  }
  function drawPups() {
    for (const u of S.pups) { // a glowing capsule with its letter
      const P = PUPS[u.k], x = Math.round(u.x), y = Math.round(u.y + Math.sin(u.t * 4) * 2);
      g.globalAlpha = .35 + .2 * Math.sin(u.t * 8); g.fillStyle = P.col; g.fillRect(x - 9, y - 9, 18, 18); g.globalAlpha = 1;
      g.fillStyle = "#050410"; g.fillRect(x - 7, y - 6, 14, 12); g.fillRect(x - 6, y - 7, 12, 14);
      g.fillStyle = P.col; g.fillRect(x - 6, y - 5, 12, 10); g.fillRect(x - 5, y - 6, 10, 12);
      g.fillStyle = "#ffffff88"; g.fillRect(x - 4, y - 5, 3, 2);
      g.font = "bold 8px Silkscreen, monospace"; g.textAlign = "center"; g.fillStyle = "#050410"; g.fillText(P.ch, x + 0.5, y + 3); g.textAlign = "left";
    }
    // active power-ups with time bars, top-left of the screen
    let n = 0;
    for (const k in S.pow) {
      if (!(S.pow[k] > 0)) continue; const P = PUPS[k], x = 6, y = 20 + n * 13, w = 64; n++;
      g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(x, y, w, 11); g.fillStyle = P.col; g.fillRect(x, y + 10, Math.round(w * S.pow[k] / P.dur), 1);
      g.font = "bold 8px Silkscreen, monospace"; g.fillStyle = P.col; g.fillText(P.name, x + 3, y + 8);
    }
  }

  /* ===================== STATE ===================== */
  let S;
  function reset() {
    MAXB = Math.round(400 * DF().hp * PL().hp);
    S = {
      mode: "play", t: 0, phase: 1, you: 100, boss: MAXB, lane: 1, laneY: LANES[1],
      brain: newBrain(), pred: { L: 1 / 3, M: 1 / 3, E: 1 / 3 }, shield: null, shieldNext: null, shieldSwap: 0,
      cd: 0, shots: [], parts: [], beams: [], warn: [], bossT: 2.6, shake: 0, hurtT: 0, flash: 0,
      hits: 0, blocks: 0, combosLanded: 0, frame: 0, angry: 0,
      comboCd: 0, queue: [], minions: [], summonT: 7, kills: 0, summonedOnce: false,
      dShield: 0, dShieldCd: 0, shieldOn: false, shieldBlocks: 0, shieldUses: 0, waitNoted: false, shieldSec: -1,
      plan: null, planT: 2.5, planning: false, lastTactics: [], shieldLock: null, lockT: 0, rushCd: 0, minionsSent: 0, beamsUsed: 0, lastHitT: 0, prevBoss: MAXB, repairNoted: false,
      pups: [], pow: {}, pupT: 9, shieldPop: 0, bossShieldFlash: 0, wallHp: 0, wallMax: 15, wallDown: 0, wallOrder: [], pops: [], wallShiftCd: 4, warnStart: 0, ending: null, intro: null, introLive: false, charge: 0, charging: false, beam: 0, beamCd: 0, beamDmg: 0, beamAdaptT: 0, beamSec: -1, streak: 0, killStreak: 0, cheerAt: 0, cheered50: false, cheered25: false,
    };
    if (!DEMO.on && DF().startPhase > 1) { S.phase = DF().startPhase; $("phase").textContent = "PHASE " + S.phase; } else $("phase").textContent = "PHASE 1";
    S.retuneCd = 0; S.expect = null;
    SKYFOCUS = PL().con || null;
    raiseWall(null, 1, "start");
    renderCombos(); renderBars(); renderMemo(); renderShieldBtn(); renderLaserBtn(); beamHum(false); setMind("Phase 1: watching you. Guessing at random.");
  }

  /* ===================== INPUT ===================== */
  function fire(m) {
    if (!S || S.mode !== "play") return;
    audio();
    if (S.cd > 0) return;
    S.cd = S.pow && S.pow.od > 0 ? .2 : .42;
    const y = S.laneY, shot = { m, x: DX + 16, y, vx: m === "L" ? 360 : m === "M" ? 200 : 150, r: 2 };
    if (!(DEMO.on && demoDivert(shot))) S.shots.push(shot);
    sfx(m);
    flashBtn(m);
  }

  /* ===================== COMBO ATTACK ===================== */
  function useCombo(i) {
    if (!S || S.mode !== "play") return;
    audio();
    if (S.comboCd > 0 || S.queue.length) { banner("COMBO RECHARGING"); tone(200, .08, "square", .03); return; }
    launchCombo(LOADOUT[i].seq);
    renderCombos();
  }
  function launchCombo(seq) {
    const B = S.brain, seen = B.custom[seq] || 0;
    const c = { seq, adapt: Math.random() < adaptChance(seen), blocked: 0, lost: 0, n: 0, seen };
    S.comboCd = COMBO_CD;
    seq.split("").forEach((m, i) => S.queue.push({ m, t: i * 0.15, c, i }));
    banner(c.adapt ? BN() + " IS READING YOUR COMBO..." : comboLabel(seq) + "!");
    tune([523, 784, 1047], 60);
  }
  function finishCombo(c) {
    const B = S.brain;
    if (DEMO.on) demoCombo(c);
    B.custom[c.seq] = (B.custom[c.seq] || 0) + 1;
    const label = comboLabel(c.seq);
    if (c.blocked === 0 && c.lost === 0) {
      const bonus = comboBonus(c.seq);
      S.boss = Math.max(0, S.boss - bonus); S.combosLanded++; cheer("combo"); S.shake = 9; S.hurtT = .2; freeze(.06);
      burst(BX + 20, LANES[S.lane], "#ff7ad9", 40);
      banner(label + "! +" + bonus); tune([660, 880, 1100, 1320], 70); bossSays("combo");
    } else if (c.adapt) {
      banner("ADAPTED: " + label + " ONLY SCRATCHED THE WALL");
      if (c.seen + 1 >= 2) setMind("I have memorized " + label + ". Open your LOADOUT and change it, pilot. If you can.");
      bossSays("adapted", "I have seen " + label + " " + (c.seen + 1) + " times now. Try something new.");
    } else if (c.lost) {
      banner("COMBO HIT A MINION");
    } else if (S.shield) {
      damageWall(4, LANES[S.lane], false); banner(label + " CRACKED THE WALL");
    } else {
      banner(label + " HIT THE WALL");
    }
    renderMemo(); renderCombos(); afterDamage();
  }
  function move(d) {
    if (!S || S.mode !== "play") return;
    const n = clamp(S.lane + d, 0, 2);
    if (n !== S.lane) {
      if (S.warn.length) {
        const from = S.lane, M = S.brain.move, onMe = S.warn.some((w) => w.l === from), key = from + (onMe ? "!" : ".");
        S.brain.dodge[from] = S.brain.dodge[from] || { 0: 0, 1: 0, 2: 0 }; S.brain.dodge[from][n]++;
        (M.dodgeCtx[key] = M.dodgeCtx[key] || { 0: 0, 1: 0, 2: 0 })[n]++;
        if (onMe && S.warnStart) { M.react.push(S.t - S.warnStart); if (M.react.length > 20) M.react.shift(); }
      }
      S.lane = n; tone(340 + n * 60, .05, "square", .03);
    }
  }
  function flashBtn(m) { const b = $({ L: "aL", M: "aM", E: "aE" }[m]); b.classList.add("cool"); setTimeout(() => b.classList.remove("cool"), 420); }
  // LASER button: tap fires, holding 2 s charges the MEGA BEAM
  const aL = $("aL");
  aL.addEventListener("pointerdown", (e) => { e.preventDefault(); fire("L"); startCharge(); });
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => aL.addEventListener(ev, stopCharge));
  aL.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") e.stopPropagation(); }); $("aM").onclick = () => fire("M"); $("aE").onclick = () => fire("E"); [0, 1, 2].forEach((i) => ($("cb" + i).onclick = () => useCombo(i))); $("gear").onclick = () => openLoadout(true); $("aS").onclick = activateShield;
  $("up").onclick = () => move(-1); $("down").onclick = () => move(1);
  // on touch screens the arrows and attacks react the moment your finger lands (no tap delay)
  [["up", () => move(-1)], ["down", () => move(1)], ["aM", () => fire("M")], ["aE", () => fire("E")]].forEach(([id, fn]) => {
    const el = $(id); let skip = 0;
    el.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") return; e.preventDefault(); skip = performance.now(); fn(); el.classList.add("tap"); setTimeout(() => el.classList.remove("tap"), 120); });
    el.addEventListener("click", (e) => { if (performance.now() - skip < 700) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  });
  cv.addEventListener("pointerdown", (e) => { // tap a lane on the screen to fly there
    if (!S || S.mode !== "play" || (DEMO.on && DEMO.auto)) return;
    const r = cv.getBoundingClientRect(), y = (e.clientY - r.top) / r.height * H, to = [0, 1, 2].sort((a, b) => Math.abs(LANES[a] - y) - Math.abs(LANES[b] - y))[0];
    while (S.lane !== to) move(to > S.lane ? 1 : -1);
  });
  addEventListener("keyup", (e) => { const k = e.key.toLowerCase(); if (k === "1" || k === "j") stopCharge(); });
  addEventListener("blur", () => stopCharge());
  addEventListener("keydown", (e) => {
    if (e.target.tagName === "TEXTAREA" || e.target.tagName === "INPUT") return;
    const k = e.key.toLowerCase();
    if (k === "1" || k === "j") { if (!e.repeat) { fire("L"); startCharge(); } } else if (k === "2" || k === "k") fire("M"); else if (k === "3" || k === "l") fire("E");
    else if (k === "n") setDay(!DAY);
    else if (k === "b" && $("ov").hidden) { brainShown = !brainShown; setBrain(brainShown); }
    else if ((k === " " || k === "f") && $("ov").hidden) { e.preventDefault(); activateShield(); }
    else if (COMBO_KEYS.some((ks) => ks.includes(k))) useCombo(COMBO_KEYS.findIndex((ks) => ks.includes(k)));
    else if ((k === "p" || k === "escape") && S && S.mode === "play") { if (document.documentElement.classList.contains("phone")) phonePause(); else openLoadout(true); }
    else if (k === "w" || k === "arrowup") { e.preventDefault(); move(-1); } else if (k === "s" || k === "arrowdown") { e.preventDefault(); move(1); }
    else if (k === "enter" && !$("lobby").hidden && $("ov").hidden) { e.preventDefault(); openGalaxy(); }
    else if ((k === "enter" || k === " ") && !$("ov").hidden) { e.preventDefault(); const b = $("ov").querySelector(".start") || $("ov").querySelector("button"); if (b) b.click(); }
  });

  /* ===================== RESOLVE HITS ===================== */
  function hitBoss(shot) {
    const m = shot.m, B = S.brain, c = shot.c;
    B.guesses++;
    const matched = S.shield === m, wallUp = !!S.shield;
    if (matched) B.right++;
    learn(m);
    if (DEMO.on) demoHit(m, matched, wallUp, c);
    else {
      const p = predict(), top = ["L", "M", "E"].sort((x, y) => p[y] - p[x])[0]; S.expect = { m: top, p: p[top], t: S.t };
      if (S.pow.sc > 0) S.expect = { m: top, p: 0, t: S.t, jam: true };
      else if (DF().retune !== null && S.shield && (S.retuneCd || 0) <= 0 && top !== S.shield && p[top] >= .42) { // hard modes: the wall re-tunes to your next attack after every shot
        S.shield = top; S.bossShieldFlash = .45; S.retuneCd = DF().retune; renderAttackHints();
      }
    }
    if (S.shield) { // the wall takes it
      const resisted = (matched || (c && c.adapt)) && !(S.pow && S.pow.pi > 0);
      if (c) { c.n++; c.blocked++; }
      S.streak = 0;
      damageWall(resisted ? (DEMO.on ? 0 : 1) : 3, shot.y, resisted);
    } else { // wall is down: the boss takes everything
      if (c) c.n++;
      const fooled = !DEMO.on && S.expect && S.expect.m !== m, crit = !DEMO.on && Math.random() < (fooled ? .33 : .16);
      const dmg = dmgFor(m) * (crit ? 2 : 1);
      S.boss = Math.max(0, S.boss - dmg); S.hits++; S.hurtT = crit ? .3 : .15; S.shake = crit ? 9 : 3;
      if (!c && ++S.streak % 4 === 0) cheer("streak");
      burst(BX + 10, shot.y, COL[m], crit ? 30 : 14); pop(BX + 30, shot.y - 8, (crit ? "CRIT -" : "-") + dmg, crit ? "#ffd43b" : COL[m]);
      if (crit) { critSfx(); burst(BX + 10, shot.y, "#ffffff", 18); freeze(.07); S.crits = (S.crits || 0) + 1; if (S.crits === 1) coach("<b class=\"yes\">CRITICAL HIT!</b> Surprise it and you crit more often.", 2400); }
      else tone(m === "M" ? 90 : 160, .2, "sawtooth", .06);
    }
    if (c && c.n === 3) finishCombo(c);
    if (afterDamage()) return;
    chooseShield();
  }


  // phase changes, win check, HUD refresh. Returns true when the fight is over.
  function afterDamage() {
    if (S.mode !== "play") return true;
    const np = DEMO.on ? demoPhase() : S.boss > MAXB * 2 / 3 ? 1 : S.boss > MAXB / 3 ? 2 : 3;
    if (np > S.phase) phaseUp(np);
    if (DEMO.on && S.boss < MAXB * .3) S.boss = MAXB * .3; // the demo server never goes down
    if (S.boss <= 0) { win(); return true; }
    winningCheck();
    renderBars();
    return false;
  }

  function phaseFx(p, line) {
    if (DEMO.on) line = p === 2 ? "SENTINEL is getting smarter" : "SENTINEL knows the hacker's habits";
    const f = $("phaseFx"); f.innerHTML = "<b>PHASE " + p + "</b><span>" + line + "</span>";
    f.classList.remove("on"); void f.offsetWidth; f.classList.add("on"); freeze(.12);
  }
  function phaseUp(p) {
    S.phase = p; S.angry = 1.2; S.shake = 10;
    phaseFx(p, p === 2 ? "It reads your last move" : "It reads your combos");
    $("phase").textContent = "PHASE " + p;
    tune([220, 180, 140], 140);
    const B = S.brain, tot = B.f.L + B.f.M + B.f.E || 1;
    const fav = ["L", "M", "E"].sort((a, b) => B.f[b] - B.f[a])[0];
    const pct = Math.round((B.f[fav] / tot) * 100);
    if (p === 2) { bossSays("phase2", "You used " + NAMES[fav] + " " + pct + "% of the time. From now on I read your last move."); setMind("Phase 2: predicting your next attack from your last one."); }
    if (p === 3) {
      const fc = favCombo();
      bossSays("phase3", fc ? "Your favorite combo is " + fc + ". Not anymore." : "No combos yet? Then I'll learn your pairs.");
      setMind("Phase 3: predicting from your last TWO moves, and firing two lanes at once.");
    }
  }

  /* ===================== BOSS SHIELD: a pixel FIREWALL of floating blocks ===================== */
  // Each shield type is built from its own block: MIRROR = glass, FLAK = riveted armor, GROUNDING = circuit board.
  const WALL = { top: 26, rows: 11, rowH: 11, mid: 86 };
  const wallRowX = (r) => { const yc = WALL.top + r * WALL.rowH + 5, d = (yc - WALL.mid) / 62; return BX - 30 + Math.round(14 * d * d / 2) * 2 - (r % 2 ? 6 : 0); }; // bricks stagger every other row
  const shieldX = (y) => wallRowX(Math.max(0, Math.min(WALL.rows - 1, Math.floor((y - WALL.top) / WALL.rowH))));
  const SH = { cx: BX + 48, cy: BY + 50 }; // kept for effects that aim at the boss's middle
  function blockSprite(type, hot) {
    return paint(12, 10, (x, y) => {
      const edge = x === 0 || y === 0 || x === 11 || y === 9;
      if (type === "L") { // glass
        if (edge) return "#1d6f86";
        if (hot) return "#ffffff";
        if (x + y === 5 || x + y === 6) return "#ffffff";
        if (x === 10 || y === 8) return "#2f9fc0";
        return y < 4 ? "#c8f6ff" : y < 7 ? "#7fe8ff" : "#4cc3e0";
      }
      if (type === "M") { // armor plate
        if (edge) return "#5a2a08";
        if (hot) return "#ffffff";
        if ((x === 2 || x === 9) && (y === 2 || y === 7)) return "#ffe0b8";
        if (y === 5) return "#a8551a";
        if (x === 10 || y === 8) return "#b8581a";
        return y < 5 ? "#ffb066" : "#f0802a";
      }
      // circuit board
      if (edge) return "#6b5200";
      if (hot) return "#ffffff";
      if ((y === 3 && x > 0 && x < 8) || (x === 7 && y >= 3 && y < 7) || (y === 6 && x > 6) || (x === 3 && y > 3)) return "#ffd43b";
      if ((x === 3 && y === 3) || (x === 7 && y === 6)) return "#fff6c0";
      return "#3d3415";
    });
  }
  const BLOCKS = {}; ["L", "M", "E"].forEach((k) => { BLOCKS[k] = blockSprite(k, false); BLOCKS[k + "hot"] = blockSprite(k, true); });
  function drawBossShield(bob) {
    if (S.mode !== "play" || S.ending) return;
    const t = S.t;
    if (!S.shield) { // wall is down: a faint outline where it will come back + a rebuild countdown
      const left = Math.max(0, S.wallDown), k = 1 - left / WALL_DOWN[S.phase - 1];
      g.globalAlpha = .18 + .12 * k;
      for (let r = 0; r < WALL.rows; r++) { const x = wallRowX(r), y0 = WALL.top + r * WALL.rowH + bob; g.fillStyle = COL[S.shieldNext] || "#ffffff"; for (const xx of [x, x + 13]) { g.fillRect(xx, y0, 12, 1); g.fillRect(xx, y0 + 9, 12, 1); g.fillRect(xx, y0, 1, 10); g.fillRect(xx + 11, y0, 1, 10); } }
      g.globalAlpha = 1;
      const tx = wallRowX(0) + 12;
      // rebuild progress: a bar that fills back up where the wall will return
      const bx2 = tx - 15; g.fillStyle = "#000"; g.fillRect(bx2 - 1, WALL.top - 7, 32, 5); g.fillStyle = "#2a6b3e"; g.fillRect(bx2, WALL.top - 6, 30, 3); g.fillStyle = "#63e08b"; g.fillRect(bx2, WALL.top - 6, Math.round(30 * k), 3);
      // target brackets breathe in and out around the open boss
      const pz = Math.round(Math.sin(t * 7) * 3), L0 = BX - 6 - pz, T0 = BY - 6 - pz + bob, R0 = BX + 102 + pz, B0 = BY + 102 + pz + bob;
      g.fillStyle = "#63e08b";
      for (const [x, y, dx, dy] of [[L0, T0, 1, 1], [R0, T0, -1, 1], [L0, B0, 1, -1], [R0, B0, -1, -1]]) { g.fillRect(dx > 0 ? x : x - 10, y, 11, 2); g.fillRect(x, dy > 0 ? y : y - 10, 2, 11); }
      g.font = "bold 8px Silkscreen, monospace"; g.textAlign = "center"; g.fillStyle = "#000"; g.fillText("OPEN", BX + 49, T0 - 2); g.fillStyle = "#63e08b"; g.fillText("OPEN", BX + 48, T0 - 3); g.textAlign = "left";
      drawPops(); return;
    }
    const type = S.shield, frac = S.wallHp / S.wallMax;
    const blinking = frac <= .3 && Math.floor(t * 10) % 2; // almost broken: the whole wall blinks
    const built = S.bossShieldFlash > 0 ? Math.min(WALL.rows, Math.floor((.7 - S.bossShieldFlash) / .025)) : WALL.rows;
    const alive = Math.ceil(frac * 22), gone = new Set(S.wallOrder.slice(0, 22 - alive)); // lost blocks fall off as it takes damage
    const hits = (S.shieldHits = (S.shieldHits || []).filter((h) => (h.t -= 1 / 60) > 0));
    g.globalAlpha = blinking ? .35 : 1;
    for (let r = WALL.rows - 1, n = 0; r >= 0; r--, n++) {
      if (n >= built) break;
      const y0 = WALL.top + r * WALL.rowH, x = wallRowX(r);
      const hit = hits.find((h) => h.y >= y0 - 1 && h.y < y0 + WALL.rowH + 1);
      const fy = Math.round(Math.sin(t * 2.4 + r * .9)) + bob, fx = hit ? rand(3) - 1 : 0;
      for (let k = 0; k < 2; k++) {
        if (gone.has(r * 2 + k)) continue;
        let img = BLOCKS[type];
        if (hit && hit.t > .15) img = BLOCKS[type + "hot"];
        else if (type === "E" && (Math.floor(t * 8) + r + k) % 7 === 0) img = BLOCKS.Ehot;
        const bx = x + k * 13 + fx, by = y0 + fy;
        g.drawImage(img, bx, by);
        if (frac < .6) { g.fillStyle = "#000"; g.fillRect(bx + 3 + k * 2, by + 2, 1, 3); g.fillRect(bx + 4 + k * 2, by + 5, 1, 2); g.fillRect(bx + 5 + k * 2, by + 6, 2, 1); } // cracks
      }
      if (type === "L" && (Math.floor(t * 3) + r) % 9 === 0) { g.fillStyle = "#ffffff"; g.fillRect(x + 9, y0 + fy + 1, 2, 1); }
    }
    g.globalAlpha = 1;
    // wall health bar + name above the wall
    const bx = wallRowX(0) - 2, by = WALL.top - 6, bw = 30;
    g.fillStyle = "#000"; g.fillRect(bx - 1, by - 1, bw + 2, 5);
    g.fillStyle = frac <= .3 ? (Math.floor(t * 10) % 2 ? "#ff4f5e" : "#7a1f28") : COL[type]; g.fillRect(bx, by, Math.round(bw * frac), 3);
    // the blocked attack's icon, crossed out, sitting on top of the health bar
    const ix = bx + bw / 2 - 6, iy = by - 15;
    g.fillStyle = "rgba(0,0,0,.7)"; g.fillRect(ix - 2, iy - 2, 16, 16);
    g.drawImage(ICONS[type], ix, iy);
    g.fillStyle = "#ff4f5e"; for (let q = 0; q < 12; q++) { g.fillRect(ix + q, iy + q, 1, 1); g.fillRect(ix + 11 - q, iy + q, 1, 1); }
    drawPops();
  }
  function drawPops() {
    g.font = "bold 8px Silkscreen, monospace"; g.textAlign = "center";
    for (const q of S.pops || []) { const y = Math.round(q.y - (.7 - q.t) * 20); g.globalAlpha = Math.min(1, q.t / .3); g.fillStyle = "#000"; g.fillText(q.txt, q.x + 1, y + 1); g.fillStyle = q.c; g.fillText(q.txt, q.x, y); }
    g.globalAlpha = 1; g.textAlign = "left";
  }
  const blockAt = (y) => { (S.shieldHits = S.shieldHits || []).push({ y, t: .3 }); burst(shieldX(y), y, S.shield ? COL[S.shield] : PAL.w, 8); burst(shieldX(y), y, PAL.w, 6); };

  /* ===================== BATTLE STRATEGIST (Gemini plans, the engine enforces) ===================== */
  const TACTICS = { FOCUS_LANE: "Focus your lane", SWEEP: "Lane sweep", FEINT: "Feint", MINION_RUSH: "Minion rush", SHIELD_TRAP: "Shield trap" };
  const LANE_NAME = ["top", "middle", "bottom"];
  function summary() {
    const B = S.brain, tot = B.f.L + B.f.M + B.f.E || 1, lt = B.lane[0] + B.lane[1] + B.lane[2] || 1;
    const fav = ["L", "M", "E"].sort((a, b) => B.f[b] - B.f[a])[0];
    const into = [0, 0, 0]; let dodges = 0;
    Object.values(B.dodge).forEach((d) => [0, 1, 2].forEach((l) => { into[l] += d[l] || 0; dodges += d[l] || 0; }));
    return {
      bossName: BN(), phase: S.phase, bossHp: Math.round(S.boss / MAXB * 100), playerHp: Math.round(S.you),
      favoriteAttack: NAMES[fav], favoritePercent: Math.round(B.f[fav] / tot * 100),
      laneShare: [0, 1, 2].map((l) => Math.round(B.lane[l] / lt * 100)),
      dodgesPerMinute: Math.round(dodges / Math.max(.25, S.t / 60)), favoriteDodgeTo: [0, 1, 2].sort((a, b) => into[b] - into[a])[0],
      minionKills: S.kills, minionsSent: S.minionsSent, combosUsed: Object.values(B.custom).reduce((a, b) => a + b, 0),
      shieldUses: S.shieldUses, beamsUsed: S.beamsUsed, bossAccuracy: B.guesses ? Math.round(B.right / B.guesses * 100) : 0,
      lastTactics: S.lastTactics.slice(-3),
      bestPredictor: EXPERTS[bestExpert()].name, reactionMs: Math.round((median(B.move.react) || 0) * 1000), nextAttackGuess: NAMES[["L", "M", "E"].sort((a, b) => S.pred[b] - S.pred[a])[0]], guessConfidence: Math.round(Math.max(S.pred.L, S.pred.M, S.pred.E) * 100),
    };
  }
  function localPlan(m) { // built-in planner: score each tactic against the player's strongest habit
    const top = Math.max(...m.laneShare), lane = m.laneShare.indexOf(top);
    const score = {
      FOCUS_LANE: top - 38,
      SWEEP: 18 + (top - 33) / 2,
      FEINT: m.dodgesPerMinute / 2,
      MINION_RUSH: m.minionsSent ? (1 - m.minionKills / m.minionsSent) * 50 : 15,
      SHIELD_TRAP: m.favoritePercent - 38,
    };
    const last = m.lastTactics;
    for (const k in score) { if (last.slice(-2).filter((t) => t === k).length === 2) score[k] -= 60; score[k] += Math.random() * 8; }
    const tactic = Object.keys(score).sort((a, b) => score[b] - score[a])[0];
    const thought = {
      FOCUS_LANE: "You sit in the " + LANE_NAME[lane] + " lane " + top + "% of the time.",
      SWEEP: "Only your least-used lane is safe. Find it.",
      FEINT: "You dodge " + m.dodgesPerMinute + " times a minute. I will fake you out.",
      MINION_RUSH: "You let my minions live. Here come more.",
      SHIELD_TRAP: m.favoriteAttack + " is " + m.favoritePercent + "% of your attacks. Shield locked on it.",
    }[tactic];
    return { tactic, lane, thought, line: "" };
  }
  async function planNext() {
    if (S.planning) return;
    S.planning = true;
    const m = summary(); let plan = null, source = "built-in planner";
    if (SYS.gemini && !DEMO.on) {
      try {
        const ctrl = new AbortController(), to = setTimeout(() => ctrl.abort(), 7500);
        const r = await fetch("/api/strategy", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(m), signal: ctrl.signal });
        clearTimeout(to);
        const d = await r.json();
        if (d && d.plan && TACTICS[d.plan.tactic]) { plan = d.plan; source = "Gemini"; }
      } catch (e) { /* slow or offline: use the built-in planner */ }
    }
    S.planning = false;
    if (!S || S.mode !== "play") return;
    if (!plan) plan = localPlan(m);
    // engine rules: gentle tactics only in phase 1, no 3 in a row, minion rush has a cooldown
    if (S.phase === 1 && (plan.tactic === "SWEEP" || plan.tactic === "FEINT")) plan.tactic = "FOCUS_LANE";
    if (S.lastTactics.slice(-2).every((t) => t === plan.tactic) && S.lastTactics.length >= 2) plan = localPlan(Object.assign(m, { lastTactics: S.lastTactics.concat(plan.tactic, plan.tactic) }));
    if (plan.tactic === "MINION_RUSH" && S.rushCd > 0) plan.tactic = "FOCUS_LANE";
    if (![0, 1, 2].includes(plan.lane)) plan.lane = m.laneShare.indexOf(Math.max(...m.laneShare));
    applyPlan(plan, source);
  }
  function applyPlan(plan, source) {
    S.plan = plan; S.lastTactics.push(plan.tactic); if (S.lastTactics.length > 6) S.lastTactics.shift();
    if (plan.tactic === "SHIELD_TRAP") { const B = S.brain; S.shieldLock = ["L", "M", "E"].sort((a, b) => B.f[b] - B.f[a])[0]; S.lockT = 6; chooseShield(); if (S.shield && S.shield !== S.shieldLock) { S.shield = S.shieldLock; S.bossShieldFlash = .7; banner("WALL NOW BLOCKS " + NAMES[S.shield]); renderBrain(); renderAttackHints(); } }
    if (plan.tactic === "MINION_RUSH") { summonMinions(true); S.rushCd = 14; banner("MINION RUSH!"); }
    $("planName").textContent = TACTICS[plan.tactic] + (plan.tactic === "FOCUS_LANE" ? " (" + LANE_NAME[plan.lane] + ")" : "");
    $("planWhy").textContent = plan.thought || "";
    $("planSrc").textContent = source; $("planSrc").className = source === "Gemini" ? "on" : "off";
    if (plan.line && AUD.talk === "normal" && Date.now() - talkBusy > 9000) { talkBusy = Date.now(); taunt(plan.line); speak(plan.line); }
  }

  /* ===================== BOSS ATTACK ===================== */
  function laneOdds(warnedLanes) {
    const M = S.brain.move, from = S.lane, onMe = warnedLanes.includes(from), d = M.dodgeCtx[from + (onMe ? "!" : ".")];
    const odds = [0, 0, 0];
    if (!onMe) { odds[from] = .85; [0, 1, 2].filter((l) => l !== from).forEach((l) => (odds[l] = .075)); return odds; }
    const tot = d ? d[0] + d[1] + d[2] : 0;
    [0, 1, 2].forEach((l) => (odds[l] = l === from ? .25 : (.75 * ((d ? d[l] : 0) + .5)) / (tot + 1)));
    const s2 = odds[0] + odds[1] + odds[2]; return odds.map((v) => v / s2);
  }
  const median = (a) => { if (!a.length) return null; const b = a.slice().sort((x, y) => x - y); return b[b.length >> 1]; };
  function bossAttack() {
    const B = S.brain, tac = S.plan ? S.plan.tactic : null;
    const byUse = [0, 1, 2].sort((a, b) => B.lane[b] - B.lane[a]), fav = byUse[0], least = byUse[2];
    const dodgeTo = (from) => { const d = B.dodge[from], to = [0, 1, 2].filter((x) => x !== from); if (d) to.sort((a, b) => d[b] - d[a]); else to.sort(() => Math.random() - .5); return to[0]; };
    const rt = median(S.brain.move.react), warnT = (S.phase === 1 ? 1.0 : S.phase === 2 ? .85 : Math.max(.6, Math.min(.72, rt ? rt + .3 : .72))) * DF().warn;
    let warn;
    if (tac === "SWEEP" && S.phase >= 2) warn = [0, 1, 2].filter((l) => l !== least).map((l, i) => ({ l, t: warnT + i * .12 }));
    else if (tac === "FEINT" && S.phase >= 2) { const real = dodgeTo(S.lane); warn = [{ l: S.lane, t: warnT, fake: true }, { l: real, t: warnT + .3 }]; }
    else if (tac === "FOCUS_LANE") {
      const l = [0, 1, 2].includes(S.plan.lane) ? S.plan.lane : fav;
      warn = [{ l, t: warnT }];
      if (S.phase >= 2 && l !== S.lane) warn.push({ l: S.lane, t: warnT + .15 });
      else if (S.phase === 3) warn.push({ l: dodgeTo(l), t: warnT });
    } else if (S.phase === 1) warn = [{ l: Math.random() < .5 ? S.lane : rand(3), t: warnT }];
    else { // predicts where you'll be: your lane now, plus the lane you usually dodge into
      const odds = laneOdds([S.lane]), escape = [0, 1, 2].filter((l) => l !== S.lane).sort((a, b) => odds[b] - odds[a])[0];
      warn = [{ l: S.lane, t: warnT }];
      if (S.phase === 3 || (S.phase === 2 && odds[escape] > .5)) warn.push({ l: escape, t: warnT + .12 });
      S.brain.move.lastGuess = escape;
    }
    // fairness: never more than 2 different lanes, so there is always a safe lane
    const seen = new Set(); warn = warn.filter((w) => !seen.has(w.l) && seen.add(w.l)).slice(0, 2);
    S.warn = warn; S.warnStart = S.t;
    tone(520, .08, "square", .04); setTimeout(() => tone(520, .08, "square", .04), 160);
    S.bossT = (S.phase === 1 ? 2.6 : S.phase === 2 ? 2.1 : 1.7) * DF().atk + warnT;
  }


  /* ===================== DRONE SHIELD (unlocks below 50% health) ===================== */
  const DSHIELD_TIME = 3, DSHIELD_CD = 12;
  function activateShield() {
    if (!S || S.mode !== "play") return;
    audio();
    if (!S.shieldOn) { banner("SHIELD UNLOCKS BELOW 50% HEALTH"); tone(200, .08, "square", .03); return; }
    if (S.dShield > 0) return;
    if (S.dShieldCd > 0) { banner("SHIELD RECHARGING"); tone(200, .08, "square", .03); return; }
    S.dShield = DSHIELD_TIME; S.dShieldCd = DSHIELD_CD; S.shieldUses++; S.shieldPop = 0; banner("SHIELD ON");
    tone(300, .35, "triangle", .07, 900); burst(DX + 8, S.laneY, "#ffd43b", 20); bossSays("shield");
    renderShieldBtn();
  }
  function shieldDown() { // loud and visible so you know you're exposed again
    tone(600, .35, "sawtooth", .07, 120); burst(DX + 8, S.laneY, "#ffd43b", 26); burst(DX + 8, S.laneY, "#ffffff", 12);
    S.shieldPop = .4; banner("SHIELD DOWN"); renderShieldBtn();
  }
  function shieldReady() { [880, 1175].forEach((f, i) => setTimeout(() => tone(f, .1, "square", .05), i * 90)); banner("SHIELD READY"); renderShieldBtn(); }
  function shieldAbsorb(x, y) { S.shieldBlocks++; burst(x, y, PAL.w, 14); tone(1500, .08, "square", .05); tone(900, .12, "triangle", .05); }
  function renderShieldBtn() {
    const b = $("aS"), t = $("aSkey"), on = S.dShield > 0, cool = S.shieldOn && !on && S.dShieldCd > 0, ready = S.shieldOn && !on && !cool;
    b.classList.toggle("locked", !S.shieldOn); b.classList.toggle("ready", ready); b.classList.toggle("cool", cool); b.classList.toggle("active", on);
    b.classList.toggle("ending", on && S.dShield < 1);
    b.style.setProperty("--sh", on ? S.dShield / DSHIELD_TIME : cool ? 1 - S.dShieldCd / DSHIELD_CD : 0);
    b.querySelector("b").textContent = on ? "SHIELD ON" : cool ? "RECHARGING" : ready ? "SHIELD READY" : "SHIELD";
    t.textContent = !S.shieldOn ? "unlocks below 50% HP" : on ? S.dShield.toFixed(1) + "s left" : cool ? "back in " + Math.ceil(S.dShieldCd) + "s" : "press Space / F";
  }


  /* ===================== MEGA BEAM (hold LASER for 2 s) ===================== */
  const CHARGE_T = 2, BEAM_T = 4.5, BEAM_CD = 15, BEAM_DPS = 14;
  function startCharge() {
    if (!S || S.mode !== "play" || S.beam > 0 || S.beamCd > 0) return;
    S.charging = true; S.charge = 0;
  }
  function stopCharge() { if (S) { S.charging = false; S.charge = 0; } }
  function fireBeam() {
    S.charging = false; S.charge = 0; S.beam = BEAM_T; S.beamCd = BEAM_CD; S.beamDmg = 0; S.beamsUsed++;
    S.beamAdaptT = S.phase >= 2 ? 1.2 : 99; // from phase 2: if its wall is down, it rushes up a MIRROR wall against the beam
    learn("L"); S.shake = 6; banner("MEGA BEAM!"); beamHum(true); renderLaserBtn(); if (DEMO.on) demoEvent("ddos");
  }
  function updateBeam(dt) {
    if (S.charging) {
      S.charge += dt;
      if (Math.floor(S.charge * 10) !== Math.floor((S.charge - dt) * 10)) tone(300 + S.charge * 300, .04, "square", .025);
      if (S.charge >= CHARGE_T) fireBeam();
    }
    if (S.beam > 0) {
      S.beam = Math.max(0, S.beam - dt);
      S.beamAdaptT -= dt;
      if (S.beamAdaptT <= 0 && !S.shield) { S.beamAdaptT = 99; raiseWall("L", .5, "EMERGENCY MIRROR WALL!"); setMind("A long laser? I reflect it. Emergency MIRROR wall."); }
      const blocked = !!S.shield, mul = curDrone().perk === "L" ? 1.2 : 1;
      if (blocked) { // the beam grinds the wall down (a MIRROR wall barely feels it)
        S.beamWall = (S.beamWall || 0) + (S.shield === "L" ? 1 : 7) * dt * mul;
        if (S.beamWall >= 1) { const n = Math.floor(S.beamWall); S.beamWall -= n; S.wallHp = Math.max(0, S.wallHp - n); S.lastHitT = S.t; (S.shieldHits = S.shieldHits || []).push({ y: S.laneY, t: .2 }); if (S.wallHp <= 0) breakWall(); else renderBrain(); }
      } else {
        const d = BEAM_DPS * dt * mul;
        S.boss = Math.max(0, S.boss - d); S.beamDmg += d; if (Math.floor(S.t * 8) % 3 === 0) S.hurtT = .04; // flicker, not a solid white flash
      }
      if (Math.random() < .5) S.parts.push({ x: blocked ? shieldX(S.laneY) : BX + 2, y: S.laneY + rand(9) - 4, vx: (blocked ? -60 : 30) * Math.random(), vy: (Math.random() - .5) * 90, l: .3, c: blocked ? "#ffffff" : pick([COL.L, "#ffffff", "#bff4ff"]) });
      S.minions.forEach((mn) => { if (mn.hp > 0 && Math.abs(mn.y - S.laneY) < 9 && mn.x > DX) { mn.hp = 0; } }); // the beam melts minions in its lane
      if (Math.floor(S.beam * 4) !== Math.floor((S.beam + dt) * 4)) renderBars();
      if (S.beam === 0) {
        beamHum(false); renderLaserBtn();
        const dealt = Math.round(S.beamDmg);
        banner("BEAM: " + dealt + " DAMAGE");
        if (dealt >= 30) cheer("beam", { dmg: dealt }); else if (dealt < 10) bossSays("counter", "Your beam hit my wall. Break the wall first, pilot.");
      }
      if (afterDamage()) { beamHum(false); return; }
    } else if (S.beamCd > 0) S.beamCd = Math.max(0, S.beamCd - dt);
    const sec = S.beam > 0 ? 100 + Math.ceil(S.beam) : S.charging ? 200 + Math.floor(S.charge * 10) : Math.ceil(S.beamCd);
    if (sec !== S.beamSec) { S.beamSec = sec; renderLaserBtn(); }
  }
  let hum = null;
  function beamHum(on) {
    if (hum) { try { hum.g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + .15); hum.o.stop(ac.currentTime + .2); hum.o2.stop(ac.currentTime + .2); } catch (e) {} hum = null; }
    if (!on || !ac) return;
    const o = ac.createOscillator(), o2 = ac.createOscillator(), g2 = ac.createGain();
    o.type = "sawtooth"; o.frequency.value = 110; o2.type = "square"; o2.frequency.value = 221;
    g2.gain.setValueAtTime(.0001, ac.currentTime); g2.gain.exponentialRampToValueAtTime(.05, ac.currentTime + .1);
    o.connect(g2); o2.connect(g2); g2.connect(sfxOut()); o.start(); o2.start(); hum = { o, o2, g: g2 };
  }
  function renderLaserBtn() {
    const t = aL.querySelector("small");
    aL.classList.toggle("charging", !!S.charging); aL.classList.toggle("beaming", S.beam > 0);
    aL.style.setProperty("--charge", S.charging ? Math.min(1, S.charge / CHARGE_T) : 0);
    t.textContent = S.beam > 0 ? "BEAM " + Math.ceil(S.beam) + "s" : S.charging ? "charging..." : S.beamCd > 0 ? "beam in " + Math.ceil(S.beamCd) + "s" : "hold 2s: MEGA BEAM";
    if (DEMO.on) t.textContent = t.textContent.replace("MEGA BEAM", "DDoS").replace("BEAM", "FLOOD").replace("beam", "DDoS");
  }
  function drawBeam() {
    if (S.charging) { // charge ring around the drone
      const p = Math.min(1, S.charge / CHARGE_T), cx = DX + 8, cy = Math.round(S.laneY);
      for (let a = 0; a < 24 * p; a++) { const t = a / 24 * Math.PI * 2 - Math.PI / 2; g.fillStyle = a % 2 ? COL.L : "#ffffff"; g.fillRect(Math.round(cx + Math.cos(t) * 15), Math.round(cy + Math.sin(t) * 12), 2, 2); }
      if (p > .9 && Math.floor(S.t * 20) % 2) { g.fillStyle = "#ffffff"; g.fillRect(DX + 20, cy - 1, 4, 3); }
    }
    if (S.beam <= 0) return;
    const y = Math.round(S.laneY), x0 = DX + 22, x1 = S.shield ? Math.round(shieldX(y)) : BX + 6, fl = Math.floor(S.t * 30) % 2;
    const fade = Math.min(1, S.beam / .4, (BEAM_T - S.beam) / .15);
    if (DAY) { g.globalAlpha = fade; g.fillStyle = "#1d1b2e"; g.fillRect(x0, y - 5, x1 - x0, 11); }
    g.globalAlpha = .35 * fade; g.fillStyle = COL.L; g.fillRect(x0, y - 6 - fl, x1 - x0, 12 + fl * 2);
    g.globalAlpha = .9 * fade; g.fillStyle = COL.L; g.fillRect(x0, y - 3, x1 - x0, 7);
    g.globalAlpha = fade; g.fillStyle = "#ffffff"; g.fillRect(x0, y - 1, x1 - x0, 3);
    for (let x = x0; x < x1; x += 9) { g.fillStyle = (x / 9 + Math.floor(S.t * 25)) % 3 ? "#bff4ff" : "#ffffff"; g.fillRect(x, y - 3 + ((x / 9 + Math.floor(S.t * 25)) % 3) * 2, 3, 1); }
    g.fillStyle = "#ffffff"; g.fillRect(x1 - 3, y - 5 - fl, 6, 11 + fl * 2); // impact flash
    g.globalAlpha = 1;
  }

  /* ===================== PILOT CALLOUTS (when the drone is winning) ===================== */
  // Pilot callouts: short radio chatter about what just happened, and a nudge to keep mixing it up
  const CHEERS = {
    streak: ["Four clean hits. Keep mixing it up.", "He's guessing wrong. Stay random.", "Shield's on the wrong side. Pushing in."],
    combo: ["Combo landed. Change it before he learns it.", "That one got through. Swap it next time."],
    beam: ["Beam connected. {dmg} damage.", "Full burn. He couldn't mirror it in time."],
    kills: ["Four drones down. Lane's clear.", "Minions handled. Back on the boss."],
    half: ["{boss} is under half. He'll change tactics now.", "Half his health is gone. Don't settle into a pattern."],
    quarter: ["{boss} is almost done. One more push.", "Quarter health left. Finish it."],
  };
  let lastCheer = "";
  function cheer(kind, data, force) {
    if (DEMO.on) return;
    const now = Date.now();
    if (AUD.talk === "off") return;
    if (!force && (now - S.cheerAt < (AUD.talk === "less" ? 18000 : 6000) || (AUD.talk === "less" && Math.random() < .5))) return;
    S.cheerAt = now;
    const line = pick((CHEERS[kind] || CHEERS.streak).filter((c) => c !== lastCheer)); lastCheer = line;
    const text = line.replace("{boss}", BN()).replace("{dmg}", (data && data.dmg) || ""), b = $("pilot");
    b.innerHTML = '<span class="who">YOU</span><span class="txt"></span>'; b.querySelector(".txt").textContent = text; speak(text, "PILOT"); b.classList.remove("on"); void b.offsetWidth; b.classList.add("on");
    clearTimeout(cheer.t); cheer.t = setTimeout(() => b.classList.remove("on"), 2800);
    [784, 988, 1175].forEach((f, i) => setTimeout(() => tone(f, .1, "square", .04), i * 70));
  }
  function winningCheck() { // big moments while you are ahead
    const bp = S.boss / MAXB, yp = S.you / 100;
    if (!S.cheered50 && bp <= .5 && yp > bp) { S.cheered50 = true; cheer("half", null, true); }
    else if (!S.cheered25 && bp <= .25 && yp > bp) { S.cheered25 = true; cheer("quarter", null, true); }
  }

  /* ===================== MINIONS ===================== */
  // HEX-9 sends minions at the lane you spend the most time in (and the one you are in now).
  function summonMinions(extra) {
    const B = S.brain, tot = B.lane[0] + B.lane[1] + B.lane[2] || 1;
    const camp = [0, 1, 2].sort((a, b) => B.lane[b] - B.lane[a])[0];
    const count = (S.phase === 1 ? 1 : S.phase === 2 ? 2 : 3) + (extra ? 2 : 0); S.minionsSent += count;
    const lanes = [S.phase === 1 ? rand(3) : camp, S.lane, rand(3), camp, rand(3)];
    for (let i = 0; i < count; i++) {
      const tank = (S.phase === 3 && i === 2) || (extra && i === count - 1);
      const l = lanes[i];
      S.minions.push({ type: tank ? "T" : "S", hp: tank ? 3 : 1, x: BX - 6 + i * 10, y: LANES[l] + (rand(5) - 2), vx: tank ? -26 : -46 - S.phase * 6, hitT: 0 });
    }
    burst(BX + 4, BY + 60, "#ff7a6b", 16); tone(180, .25, "square", .05, 420);
    if (!S.summonedOnce) { S.summonedOnce = true; banner(BN() + " SUMMONS MINIONS"); }
    if (S.phase > 1) bossSays("summon");
    const where = ["TOP", "MIDDLE", "BOTTOM"][camp];
    if (S.phase > 1) setMind("Sending minions to the " + where + " lane. You sit there " + Math.round((B.lane[camp] / tot) * 100) + "% of the time.");
    S.summonT = S.phase === 1 ? 8 : S.phase === 2 ? 5.5 : 4.2;
    if (DEMO.on) { S.summonT += 7; demoEvent("rate"); }
  }
  function updateMinions(dt) {
    S.minions.forEach((mn) => {
      mn.x += mn.vx * dt; mn.hitT = Math.max(0, mn.hitT - dt);
      if (mn.type === "S") mn.y += Math.sign(S.laneY - mn.y) * Math.min(Math.abs(S.laneY - mn.y), 14 * dt); // sparks home in slowly
    });
    // player shots vs minions
    S.shots = S.shots.filter((s) => {
      for (const mn of S.minions) {
        if (mn.hp <= 0) continue;
        const near = s.m === "E" ? Math.hypot(s.x - mn.x, s.y - mn.y) < 10 + s.r : Math.abs(s.y - mn.y) < 8 && s.x >= mn.x - 6 && s.x <= mn.x + 14;
        if (!near) continue;
        mn.hp -= s.m === "M" ? 3 : s.m === "E" ? 2 : 1; mn.hitT = .1;
        burst(mn.x + 6, mn.y, s.m === "E" ? COL.E : "#ff7a6b", 8); tone(700, .05, "square", .03);
        if (s.m === "E") continue; // EMP passes through and keeps zapping
        if (DEMO.on) demoRateStop(s);
        if (s.c) { s.c.lost++; s.c.n++; if (s.c.n === 3) finishCombo(s.c); }
        return false;
      }
      return true;
    });
    // minions reaching the drone
    S.minions.forEach((mn) => {
      if (mn.hp > 0 && mn.x <= DX + 14 && mn.x >= DX - 10 && Math.abs(mn.y - S.laneY) < 10) {
        mn.hp = 0;
        if (S.dShield > 0) { shieldAbsorb(DX + 14, mn.y); return; } // destroyed on the shield, counts as a kill
        if (DEMO.on) { demoThrottle(mn); return; } // demo: the defense only slows the attacker down, it never hurts it
        mn.crashed = true;
        S.you = Math.max(0, S.you - Math.round((mn.type === "T" ? 16 : 10) * DF().pdmg)); S.flash = .25; S.shake = 6;
        burst(DX + 8, S.laneY, PAL.r, 14); tone(90, .25, "sawtooth", .07); renderBars();
      }
    });
    S.minions = S.minions.filter((mn) => {
      if (mn.hp <= 0) { if (!mn.crashed) { S.kills++; if (++S.killStreak % 4 === 0) cheer("kills"); burst(mn.x + 6, mn.y, "#ffd43b", 14); renderBars(); } return false; }
      return mn.x > -20;
    });
    if (S.you <= 0) lose();
  }

  /* ===================== LOOP ===================== */
  const bloomEl = document.getElementById("gameBloom"), bloomG = bloomEl ? bloomEl.getContext("2d") : null;
  let lastT = performance.now();
  let hitStop = 0;
  function freeze(sec) { if (!STILL) hitStop = Math.max(hitStop, sec); } // tiny pause on big hits makes them land harder
  function frame(now) {
    const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
    if (hitStop > 0) { hitStop -= dt; draw(0); requestAnimationFrame(frame); return; }
    if (S && S.mode === "play") update(dt);
    else if (S && S.ending) updateEnding(dt);
    else if (S && S.mode === "intro") updateIntro(dt);
    draw(dt);
    if (bloomG) { bloomG.clearRect(0, 0, W, H); bloomG.drawImage(cv, 0, 0); } // glow layer (blurred in CSS)
    requestAnimationFrame(frame);
  }
  function update(dt) {
    S.t += dt; S.frame++;
    if (DEMO.on) { demoTick(dt); if (S.mode !== "play") return; }
    S.cd = Math.max(0, S.cd - dt);
    S.laneY += (LANES[S.lane] - S.laneY) * Math.min(1, dt * 14);
    S.brain.lane[S.lane] += dt;
    if (!S.shieldOn && S.you < 50) { S.shieldOn = true; banner(document.documentElement.classList.contains("phone") ? "SHIELD ONLINE! TAP SHIELD" : "SHIELD ONLINE! PRESS SPACE"); tune([392, 523, 659, 784], 90); renderShieldBtn(); }
    if (S.dShield > 0) {
      const before = S.dShield; S.dShield = Math.max(0, S.dShield - dt);
      if (S.dShield < 1 && Math.floor(before * 4) !== Math.floor(S.dShield * 4)) tone(1320, .05, "square", .05); // last second: warning ticks
      if (S.dShield === 0) shieldDown();
    } else if (S.dShieldCd > 0) {
      S.dShieldCd = Math.max(0, S.dShieldCd - dt);
      if (S.dShieldCd === 0) shieldReady();
    }
    const sec = Math.ceil((S.dShield > 0 ? S.dShield : S.dShieldCd) * 10) + (S.dShield > 0 ? 1000 : 0);
    if (sec !== S.shieldSec) { S.shieldSec = sec; renderShieldBtn(); }
    
    if (S.bossShieldFlash > 0) S.bossShieldFlash -= dt;
    S.shake = Math.max(0, S.shake - dt * 30); S.hurtT = Math.max(0, S.hurtT - dt); S.flash = Math.max(0, S.flash - dt); S.angry = Math.max(0, S.angry - dt);
    // combo cooldown + queued combo shots
    if (S.comboCd > 0) { S.comboCd = Math.max(0, S.comboCd - dt); $("cdBar").style.width = (S.comboCd / COMBO_CD * 100) + "%"; if (S.comboCd === 0) renderCombos(); }
    if (S.queue.length) {
      S.queue.forEach((q) => (q.t -= dt));
      while (S.queue.length && S.queue[0].t <= 0) { const q = S.queue.shift(); S.shots.push({ m: q.m, x: DX + 16, y: S.laneY, vx: 260, r: 2, c: q.c }); sfx(q.m); flashBtn(q.m); }
    }
    updateBeam(dt);
    if (S.mode !== "play") return;
    if (S.wallShiftCd > 0) S.wallShiftCd -= dt;
    if (S.retuneCd > 0) S.retuneCd -= dt;
    if (!DEMO.on) updatePups(dt);
    if (!S.shield) { S.wallDown -= dt; if (S.wallDown <= 0) raiseWall(); else if (S.frame % 6 === 0) renderBrain(); }
    S.pops = (S.pops || []).filter((q) => (q.t -= dt) > 0);
    S.planT -= dt; if (S.planT <= 0) { S.planT = 9; planNext(); }
    if (S.lockT > 0) { S.lockT -= dt; if (S.lockT <= 0) S.shieldLock = null; }
    if (S.rushCd > 0) S.rushCd -= dt;
    if (S.boss < S.prevBoss) S.lastHitT = S.t;
    if (S.phase >= 2 && S.t - S.lastHitT > 4 && S.boss < MAXB * (S.phase === 2 ? 2 / 3 : 1 / 3)) { // leave it alone and it repairs itself
      S.boss = Math.min(MAXB * (S.phase === 2 ? 2 / 3 : 1 / 3), S.boss + 3 * dt);
      if (!S.repairNoted) { S.repairNoted = true; banner(BN() + " IS SELF-REPAIRING"); setMind("Stop attacking and I patch myself. Keep the pressure on."); }
      if (S.frame % 15 === 0) renderBars();
    }
    S.prevBoss = S.boss;
    // minions
    S.summonT -= dt;
    if (S.summonT <= 0) summonMinions();
    updateMinions(dt);
    if (S.mode !== "play") return;
    // shots
    S.shots.forEach((s) => { s.x += s.vx * dt; if (s.m === "E") s.r += dt * 18; if (S.frame % 2 === 0) S.parts.push({ x: s.x - 4, y: s.y + rand(3) - 1, vx: -20, vy: 0, l: .2, c: COL[s.m] }); });
    S.shots = S.shots.filter((s) => { if (s.x >= (S.shield ? shieldX(s.y) - 2 : BX - 8)) { if (S.mode === "play") hitBoss(s); return false; } return true; });
    if (S.mode !== "play") return;
    // boss attack timers
    S.bossT -= dt;
    if (S.bossT <= 0 && !S.warn.length && !DEMO.on) { // demo: SENTINEL never fires back
      if (S.dShield > 0 && S.phase >= 2) { // it learned your shield: wait for it to drop, then strike
        S.bossT = 0.2;
        if (!S.waitNoted) { S.waitNoted = true; setMind("Your shield lasts " + DSHIELD_TIME + " seconds. I can wait."); bossSays("counter", "Hiding behind a shield? It runs out in " + DSHIELD_TIME + " seconds. I can wait."); }
      } else bossAttack();
    }
    if (S.warn.length) {
      S.warn.forEach((w) => (w.t -= dt));
      const due = S.warn.filter((w) => w.t <= 0);
      if (due.length) {
        S.warn = S.warn.filter((w) => w.t > 0);
        due.filter((w) => w.fake).forEach((w) => burst(BX - 30, LANES[w.l], "#ff4f5e", 8));
        const lanes = due.filter((w) => !w.fake).map((w) => w.l);
        if (lanes.length) { const M = S.brain.move; M.tries++; if (lanes.includes(S.lane)) M.hits++; }
        lanes.forEach((l) => S.beams.push({ l, t: .28 }));
        if (lanes.length) tone(70, .35, "sawtooth", .09);
        if (lanes.includes(S.lane) && S.dShield > 0) shieldAbsorb(DX + 14, LANES[S.lane]);
        else if (lanes.includes(S.lane)) { S.streak = 0; S.killStreak = 0; bossSays("playerHit"); S.you = Math.max(0, S.you - Math.round(22 * DF().pdmg)); S.flash = .3; S.shake = 9; burst(DX + 8, LANES[S.lane], PAL.r, 18); renderBars(); if (S.you <= 0) return lose(); }
      }
    }
    S.beams.forEach((b) => (b.t -= dt)); S.beams = S.beams.filter((b) => b.t > 0);
    S.parts.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; p.l -= dt; }); S.parts = S.parts.filter((p) => p.l > 0);
  }

  function burst(x, y, c, n) { for (let i = 0; i < n; i++) S.parts.push({ x, y, vx: (Math.random() - .5) * 160, vy: (Math.random() - .8) * 120, l: .3 + Math.random() * .4, c }); }

  function draw() {
    const sh = S ? S.shake : 0;
    const st = performance.now() / 1000, ox = sh ? Math.round(Math.sin(st * 58) * sh * .5) : 0, oy = sh ? Math.round(Math.cos(st * 47) * sh * .45) : 0; // smooth, decaying shake
    g.setTransform(1, 0, 0, 1, ox, oy);
    const nowT = performance.now(), sdt = Math.min(.05, (nowT - skyLast) / 1000); skyLast = nowT; skyT += sdt;
    // the star sky is its own smooth canvas behind this one, so just clear
    g.clearRect(-10, -10, W + 20, H + 20);
    // ringed planet, top middle (between the drone and the boss)
    if (!DAY) g.drawImage(PLANET, 112, 6 + Math.round(Math.sin(skyT * .3) * 1.5));
    // lane guides (faint)
    LANES.forEach((y) => { g.fillStyle = DAY ? "#1d1b2e18" : "#ffffff0a"; for (let x = 0; x < 200; x += 8) g.fillRect(x, y, 4, 1); });
    // scrolling moon-rock ground
    if (!STILL) groundX = (groundX + sdt * 14) % 16;
    const gx = -Math.round(groundX), sh0 = Math.floor((skyT * 14) / 16);
    for (let i = 0; i < 22; i++) { const k = STILL ? i : i + sh0; g.drawImage(DAY ? TOPS[k % 3] : ROCK_TOP[k % 6], gx + i * 16, 152); g.drawImage(DAY ? ROCKS[k % 2] : ROCK_LOW[(k * 5) % 6], gx + i * 16, 168); }
    if (!DEMO.on && PL().tint) { g.save(); g.globalCompositeOperation = "color"; g.globalAlpha = .75; g.fillStyle = PL().tint; g.fillRect(-10, 152, W + 20, 40); g.restore(); }
    if (!S) return;
    // warnings
    S.warn.forEach((w) => { if (Math.floor(w.t * 10) % 2 === 0) { g.fillStyle = "#ff4f5e55"; g.fillRect(0, LANES[w.l] - 9, BX, 18); g.fillStyle = "#ff4f5e"; g.fillRect(0, LANES[w.l] - 9, BX, 1); g.fillRect(0, LANES[w.l] + 8, BX, 1); } });
    // beams
    S.beams.forEach((b) => { const y = LANES[b.l]; g.fillStyle = "#ff4f5e"; g.fillRect(0, y - 7, BX, 14); g.fillStyle = "#fff"; g.fillRect(0, y - 3, BX, 6); });
    // boss
    const bob = Math.round(Math.sin(S.t * 2) * 2);
    const B9 = curBoss(), img = S.hurtT > 0 ? B9.hurt : S.angry > 0 || S.phase === 3 ? B9.angry : B9.img;
    const EN = S.ending;
    const IN = S.intro && S.introLive ? S.intro : null, introY = S.mode === "intro" ? (IN ? -170 * Math.pow(Math.max(0, 1 - IN.t / 1.15), 2) : -400) : 0;
    if (!EN || EN.kind === "close" || (EN.kind === "deleted" && !EN.shattered)) {
      const jx = EN && (EN.kind === "deleted" || EN.kind === "close") ? rand(5) - 2 : 0;
      if (EN && EN.kind === "close" && Math.floor(S.t * 12) % 4 === 0) g.globalAlpha = .4;
      g.drawImage(EN && EN.kind === "deleted" && Math.floor(EN.t * 14) % 2 ? B9.hurt : img, BX + jx, BY + bob + introY + (EN && EN.kind === "close" ? 6 : 0), BOSS.width * BS, BOSS.height * BS);
      g.globalAlpha = 1;
    } else if (EN.kind === "clutch") { // short-circuits and sinks into the ground
      const sink = Math.max(0, EN.t - 1.4) * 40, jx = rand(5) - 2;
      g.save(); g.beginPath(); g.rect(0, 0, W, 152); g.clip();
      g.drawImage(Math.floor(S.t * 16) % 2 ? B9.hurt : B9.angry, BX + jx, BY + bob + sink, BOSS.width * BS, BOSS.height * BS); g.restore();
    } else if (EN.kind === "owned") { // grows huge and laughs
      const k = 1 + Math.min(1, EN.t / 1.6) * .9, bw = BOSS.width * BS * k, bh = BOSS.height * BS * k, cx = BX + 48 - Math.min(1, EN.t / 1.6) * 90;
      g.drawImage(Math.floor(EN.t * 6) % 2 ? B9.angry : B9.img, Math.round(cx - bw / 2), Math.round(BY + 50 - bh / 2 + Math.sin(EN.t * 20) * 3), bw, bh);
    }
    // shield
    drawBossShield(bob);

    drawBeam();
    // drone shield: a solid glowing dome with a timer ring, so on/off is obvious
    if (S.dShield > 0) {
      const cx = DX + 8, cy = Math.round(S.laneY), rx = 21, ry = 17, left = S.dShield / DSHIELD_TIME;
      const blinkOff = S.dShield < 1 && Math.floor(S.t * 12) % 2; // flashes in the last second
      g.globalAlpha = blinkOff ? .12 : .28; g.fillStyle = "#ffd43b";
      for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2)); g.fillRect(cx - w, cy + y, w * 2, 1); }
      g.globalAlpha = 1;
      for (let a = 0; a < 48; a++) { // outline, dark edge first so it reads on a bright sky too
        const q = a / 48 * 6.283, x = Math.round(cx + Math.cos(q) * rx), y = Math.round(cy + Math.sin(q) * ry);
        g.fillStyle = "#3a2a00"; g.fillRect(x - 1, y - 1, 3, 3);
        g.fillStyle = blinkOff ? "#7a6420" : (a + Math.floor(S.t * 20)) % 6 === 0 ? "#ffffff" : "#ffd43b"; g.fillRect(x, y, 2, 2);
      }
      for (let a = 0; a < 40 * left; a++) { // timer ring: shrinks as the shield runs out
        const q = -Math.PI / 2 + a / 40 * 6.283; g.fillStyle = left < .34 ? "#ff4f5e" : "#ffffff";
        g.fillRect(Math.round(cx + Math.cos(q) * (rx + 5)), Math.round(cy + Math.sin(q) * (ry + 5)), 2, 2);
      }
      g.font = "bold 9px Silkscreen, monospace"; g.textAlign = "center"; g.fillStyle = "#000"; g.fillText(S.dShield.toFixed(1), cx + 1, cy - ry - 8); g.fillStyle = left < .34 ? "#ff4f5e" : "#ffd43b"; g.fillText(S.dShield.toFixed(1), cx, cy - ry - 9); g.textAlign = "left";
      g.globalAlpha = .55; g.fillStyle = "#ffd43b"; g.fillRect(0, 0, W, 2); g.fillRect(0, H - 2, W, 2); g.fillRect(0, 0, 2, H); g.fillRect(W - 2, 0, 2, H); g.globalAlpha = 1; // screen edge glow while protected
    } else if (S.shieldPop > 0) { // shield breaking apart
      S.shieldPop -= 1 / 60; const cx = DX + 8, cy = Math.round(S.laneY), k = 1 + (.4 - S.shieldPop) * 2;
      g.globalAlpha = Math.max(0, S.shieldPop / .4); g.fillStyle = "#ffd43b";
      for (let a = 0; a < 24; a += 2) { const q = a / 24 * 6.283; g.fillRect(Math.round(cx + Math.cos(q) * 21 * k), Math.round(cy + Math.sin(q) * 17 * k), 3, 2); }
      g.globalAlpha = 1;
    }

    // drone
    const dy = Math.round(S.laneY) - 6;
    const EN2 = S.ending;
    if (EN2 && EN2.kind === "deleted" && EN2.t > 2) { // victory loop
      const a = (EN2.t - 2) * 3.2, lx = DX + 40 + Math.cos(a - Math.PI / 2) * 30, ly = 80 + Math.sin(a - Math.PI / 2) * 30;
      g.save(); g.translate(lx, ly); g.rotate(a); g.drawImage(curDrone().frames[Math.floor(S.t * 12) % 2], -16, -12, 32, 24); g.restore();
    } else if (EN2 && EN2.kind === "owned") {
      g.save(); g.translate(DX + 8, EN2.droneY); g.rotate(EN2.spin); g.drawImage(curDrone().frames[0], -16, -12, 32, 24); g.restore();
    } else if (EN2 && EN2.kind === "close") { /* drone is gone */ }
    else if (S.mode === "intro") { const IN2 = S.introLive ? S.intro : null, ix = IN2 ? -60 * Math.pow(Math.max(0, 1 - Math.max(0, IN2.t - .9) / .8), 2) : -80; g.drawImage(curDrone().frames[Math.floor(S.t * 12) % 2], DX - 8 + ix, dy, 32, 24); if (IN2 && Math.random() < .5) S.parts.push({ x: DX - 10 + ix, y: S.laneY + 1, vx: -40, vy: 0, l: .25, c: "#ff9a3c" }); }
    else if (!(S.flash > 0 && Math.floor(S.flash * 20) % 2)) { // banks into the move, like it has weight
      const tilt = Math.max(-.35, Math.min(.35, (LANES[S.lane] - S.laneY) * .018));
      g.save(); g.translate(DX + 8, dy + 12); g.rotate(tilt); g.drawImage(curDrone().frames[Math.floor(S.t * 12) % 2], -16, -12, 32, 24); g.restore();
    }
    // minions
    S.minions.forEach((mn) => {
      const y = Math.round(mn.y);
      if (mn.type === "T") g.drawImage(mn.hitT > 0 ? TANK_HIT : TANK, Math.round(mn.x), y - 10, 24, 20);
      else g.drawImage(SPARK[Math.floor(S.t * 10) % 2], Math.round(mn.x), y - 7, 20, 14);
      if (mn.type === "T") for (let i = 0; i < mn.hp; i++) { g.fillStyle = "#63e08b"; g.fillRect(Math.round(mn.x) + 4 + i * 6, y - 14, 4, 2); }
    });
    // shots
    S.shots.forEach((s) => {
      if (s.c) { g.fillStyle = "#ff7ad9"; g.fillRect(Math.round(s.x) - 2, s.y - 5, 2, 2); }
      if (s.m === "L") { if (DAY) { g.fillStyle = "#1d1b2e"; g.fillRect(Math.round(s.x) - 1, s.y - 2, 16, 5); } g.fillStyle = COL.L; g.fillRect(Math.round(s.x), s.y - 1, 14, 3); g.fillStyle = "#fff"; g.fillRect(Math.round(s.x) + 4, s.y, 10, 1); }
      else if (s.m === "M") g.drawImage(MISSILE, Math.round(s.x), s.y - 3, 14, 7);
      else { const r = Math.round(s.r); g.fillStyle = COL.E; for (let a = 0; a < 12; a++) { const t = a / 12 * Math.PI * 2; g.fillRect(Math.round(s.x + Math.cos(t) * r), Math.round(s.y + Math.sin(t) * r), 2, 2); } }
    });
    // particles
    S.parts.forEach((p) => { g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); });
    if (DEMO.on) demoDraw();
    else drawPups();
    if (!DEMO.on && S.expect && S.mode === "play" && S.t - S.expect.t < 6) { // the AI shows what it thinks you'll do next
      const ex = S.expect, txt = ex.jam ? "SENSORS JAMMED" : "EXPECTS " + NAMES[ex.m] + " " + Math.round(ex.p * 100) + "%";
      g.font = "bold 8px Silkscreen, monospace"; g.textAlign = "right"; const w = g.measureText(txt).width + 14;
      g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(W - 6 - w, 4, w, 12); g.fillStyle = COL[ex.m]; g.fillRect(W - 6 - w, 15, w * Math.min(1, ex.p), 1);
      g.fillStyle = "#fff"; g.fillRect(W - w + 1, 8, 5, 3); g.fillStyle = COL[ex.m]; g.fillRect(W - w + 3, 8, 2, 3); // tiny eye
      g.fillStyle = COL[ex.m]; g.fillText(txt, W - 10, 13); g.textAlign = "left";
    }
    drawHealth();
    // boss death
    drawEnding();
    drawIntro();
  }
  // health bars that sit right on the fighters (a white "ghost" shows the damage you just did, then drains)
  var HPG = { you: 1, boss: 1 };
  function hpBar(x, y, w, h, frac, ghost, col, low) {
    g.fillStyle = "#050410"; g.fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle = "#2a2745"; g.fillRect(x, y, w, h);
    g.fillStyle = "#ffffff"; g.fillRect(x, y, Math.round(w * ghost), h);
    g.fillStyle = low && Math.floor(performance.now() / 180) % 2 ? "#ff4f5e" : col; g.fillRect(x, y, Math.round(w * frac), h);
    g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(x, y, Math.round(w * frac), 1);
  }
  function drawHealth() {
    if (!S || DEMO.on && !S.mode || !(S.mode === "play" || S.mode === "intro" && S.introLive || S.mode === "pause")) return;
    const yf = Math.max(0, Math.min(1, S.you / 100)), bf = Math.max(0, Math.min(1, S.boss / MAXB));
    HPG.you = Math.max(yf, HPG.you - 0.006); HPG.boss = Math.max(bf, HPG.boss - 0.004);
    if (HPG.you < yf) HPG.you = yf; if (HPG.boss < bf) HPG.boss = bf;
    g.font = "bold 8px Silkscreen, monospace"; g.textBaseline = "alphabetic";
    // drone: a small bar floating just above it, with the number beside it
    const dy = Math.round(S.laneY) - 19, dx = DX - 6;
    hpBar(dx, dy, 28, 3, yf, HPG.you, yf > .5 ? "#63e08b" : yf > .3 ? "#ffd43b" : "#ff4f5e", yf <= .3);
    g.textAlign = "left"; g.fillStyle = "#050410"; g.fillText(String(Math.max(0, Math.round(S.you))), dx + 32, dy + 5); g.fillStyle = "#f1ecdc"; g.fillText(String(Math.max(0, Math.round(S.you))), dx + 31, dy + 4);
    // boss: a wider bar over its head with its name
    const bob = Math.round(Math.sin(S.t * 2) * 2), bx = BX + 10, by = BY + bob - 9, bw = BOSS.width * BS - 20;
    hpBar(bx, by, bw, 4, bf, HPG.boss, "#b07cff", false);
    g.textAlign = "right"; g.fillStyle = "#050410"; g.fillText(BN() + " " + Math.max(0, Math.ceil(S.boss)), bx + bw + 1, by - 2); g.fillStyle = "#ff9ad5"; g.fillText(BN() + " " + Math.max(0, Math.ceil(S.boss)), bx + bw, by - 3);
    g.textAlign = "left";
  }

  /* ===================== UI ===================== */
  let bT, tT;
  function banner(t) { if (DEMO.on) { t = demoText(t); if (!t) return; } const b = $("banner"); b.textContent = t; b.classList.remove("on", "out"); void b.offsetWidth; b.classList.add("on"); clearTimeout(bT); bT = setTimeout(() => { b.classList.add("out"); }, 1300); }
  let typeT = null;
  function typeInto(el, text) { // letters appear one by one, like a radio transmission
    clearInterval(typeT); el.textContent = ""; let n = 0;
    if (STILL) { el.textContent = text; return; }
    typeT = setInterval(() => { n += 2; el.textContent = text.slice(0, n); if (n >= text.length) clearInterval(typeT); }, 22);
  }
  function taunt(t) {
    const b = $("taunt"); b.innerHTML = '<span class="who"></span><span class="txt"></span>';
    b.querySelector(".who").textContent = BN(); typeInto(b.querySelector(".txt"), t);
    b.classList.remove("on", "out"); void b.offsetWidth; b.classList.add("on");
    clearTimeout(tT); tT = setTimeout(() => b.classList.add("out"), 4200);
  }

  /* ===================== BOSS VOICE: Gemini writes it, ElevenLabs says it ===================== */
  const SYS = { gemini: false, voice: false, voiceOn: true };
  fetch("/api/health").then((r) => r.json()).then((h) => {
    SYS.gemini = !!h.gemini; SYS.voice = !!h.voice;
    $("bTalk").textContent = SYS.gemini ? "Gemini" : "built-in lines"; $("bTalk").className = SYS.gemini ? "on" : "off";
    $("bVoice").textContent = SYS.voice ? "ElevenLabs" : "browser voice"; $("bVoice").className = SYS.voice ? "on" : "off";
    if ($("aiHint")) $("aiHint").textContent = aiHint();
  }).catch(() => {});
  $("voiceBtn").onclick = () => { SYS.voiceOn = !SYS.voiceOn; $("voiceBtn").textContent = "Voice: " + (SYS.voiceOn ? "on" : "off"); if (!SYS.voiceOn) stopVoice(); };

  function stats(event) {
    const B = S.brain, tot = B.f.L + B.f.M + B.f.E || 1;
    const fav = ["L", "M", "E"].sort((a, b) => B.f[b] - B.f[a])[0];
    const seen = Object.entries(B.comboSeen).sort((a, b) => b[1] - a[1])[0];
    const into = { 0: 0, 1: 0, 2: 0 };
    Object.values(B.dodge).forEach((d) => [0, 1, 2].forEach((l) => (into[l] += d[l] || 0)));
    const dodgeFav = [0, 1, 2].sort((a, b) => into[b] - into[a])[0];
    const anyDodge = into[0] + into[1] + into[2] > 0;
    return {
      event, phase: S.phase, bossName: BN(),
      favoriteAttack: NAMES[fav], favoritePercent: Math.round((B.f[fav] / tot) * 100),
      favoriteCombo: favCombo(),
      bossAccuracy: B.guesses ? Math.round((B.right / B.guesses) * 100) : 0,
      favoriteDodge: anyDodge ? ["TOP", "MIDDLE", "BOTTOM"][dodgeFav] : undefined,
      combosLanded: S.combosLanded, ragebait: RUN.diff === "perfect" || undefined,
    };
  }

  // Built-in lines (used when Gemini is off or slow). {fav} {pct} {acc} {combo} get filled from your stats.
  // Built-in lines (used when Gemini is off or slow), written per boss so each one sounds like itself.
  // {lane} {lanepct} {fav} {pct} {acc} {combo} get filled from what the boss has learned about you.
  const LINES_BY_BOSS = {
    "HEX-9": {
      start: ["Calibrating. Give me forty seconds of your habits.", "New pilot. Empty file. Not for long.", "Fly however you like. I'm only counting."],
      playerHit: ["{lane} lane again. Consistent, at least.", "I had that dodge written down before you made it.", "Your reflexes are fine. Your choices aren't."],
      hit: ["Noted.", "Fine. One data point.", "That goes in the spreadsheet."],
      combo: ["{combo}. Stored. Try it again and see.", "Nice sequence. I have it now.", "Thank you for the training data."],
      summon: ["{lanepct}% of your time in the {lane} lane. Units, go.", "Sending company to the {lane} lane. You seem to like it there."],
      shield: ["Your shield runs on a timer. So do I.", "Three seconds. I can wait three seconds."],
    },
    VIRUX: {
      start: ["So many open doors. Let's begin.", "One click is all I ever need.", "I don't break in. I get invited."],
      playerHit: ["Got you. Spreading now.", "You left the {lane} lane wide open.", "Contact. Copying myself in."],
      hit: ["That stings. I'll replicate.", "You can't clean all of me.", "Cute. There's more of me."],
      combo: ["{combo} again? I've already mutated around it.", "Seen it. Adapted. Next.", "Your favorite trick is my favorite meal."],
      summon: ["Copies, go. The {lane} lane is an open door.", "Every one of these is me."],
      shield: ["A wall? I'll wait for the crack.", "Shields expire. I don't."],
    },
    "KRAKEN.EXE": {
      start: ["Welcome aboard, pilot. Mind the tentacles.", "Eight arms, one target. Let's sail.", "I've sunk better ships than yours."],
      playerHit: ["Hooked you in the {lane} lane, same as last time.", "Straight into the net.", "The tide always pulls you the same way."],
      hit: ["A scratch on the hull.", "That one landed. Barely.", "You'll need a bigger harpoon."],
      combo: ["{combo}. I've charted that course now.", "Fancy sailing. It won't fool me twice.", "Written in the captain's log."],
      summon: ["All arms to the {lane} lane. That's where you drop anchor.", "Release the little ones."],
      shield: ["Hide below deck all you like. Storms pass.", "I'll wait by the hatch."],
    },
    SKULLBYTE: {
      start: ["Another visitor to the archive.", "I remember every pilot. Let me make room for you.", "Come. Add your patterns to my collection."],
      playerHit: ["The {lane} lane. Just like before.", "I remembered that one.", "Your habits will outlast you."],
      hit: ["A crack. Recorded.", "Bones mend. Memory stays.", "Filed under lucky."],
      combo: ["{combo}. Engraved. You won't land it twice.", "Beautiful. I'll keep it forever.", "Every combo you show me goes in the vault."],
      summon: ["Rise. The {lane} lane is where they always stand.", "My old guests have come to say hello."],
      shield: ["A shield. How temporary.", "Everything ends. Your shield first."],
    },
  };
  function fillLine(t, st) {
    const L = S.brain.lane, lt = L[0] + L[1] + L[2] || 1, top = [0, 1, 2].sort((a, b) => L[b] - L[a])[0];
    return t.replace("{lane}", ["Top", "Middle", "Bottom"][top]).replace("{lanepct}", Math.round(L[top] / lt * 100))
      .replace("{fav}", st.favoriteAttack || "LASER").replace("{pct}", st.favoritePercent || 0).replace("{acc}", st.bossAccuracy || 0).replace("{combo}", st.favoriteCombo || "That combo")
      .replace(/^(\w)/, (m) => m.toUpperCase());
  }
  const MAJOR = new Set(["start", "phase2", "phase3", "adapted", "win", "lose"]);
  let talkBusy = 0, lastLine = "";
  async function bossSays(event, fallback) {
    if (DEMO.on) return demoSay(event);
    const now = Date.now();
    if (AUD.talk === "off" && event !== "win" && event !== "lose") return;
    const rage = RUN.diff === "perfect"; // ragebait mode: the boss never shuts up
    const gap = rage ? 5000 : AUD.talk === "less" ? 16000 : 7000, chance = rage ? .85 : AUD.talk === "less" ? .3 : .6;
    if (!MAJOR.has(event) && (now - talkBusy < gap || Math.random() > chance)) return; // small moments: only now and then
    if (!rage && AUD.talk === "less" && MAJOR.has(event) && event !== "start" && event !== "win" && event !== "lose" && now - talkBusy < 6000) return;
    talkBusy = now;
    const st = stats(event);
    const bank = LINES_BY_BOSS[BN()] || LINES_BY_BOSS["HEX-9"];
    let line = fallback || fillLine(pick((bank[event] || bank.hit).filter((l) => l !== lastLine)), st);
    if (SYS.gemini) {
      try {
        const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 7500);
        const r = await fetch("/api/taunt", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(st), signal: ctrl.signal });
        clearTimeout(t);
        const d = await r.json();
        if (d && typeof d.line === "string" && d.line) line = d.line;
      } catch (e) { /* offline or slow: keep the built-in line */ }
    }
    if (event !== "win" && event !== "lose" && S.mode !== "play") return line;
    lastLine = line;
    taunt(line); speak(line);
    return line;
  }
  // One voice at a time: if someone is talking, the newest waiting line plays next.
  let voiceAudio = null, talking = false, pending = null;
  function stopVoice() {
    pending = null; talking = false;
    try { speechSynthesis.cancel(); } catch (e) {}
    const a = voiceAudio; voiceAudio = null;
    if (a) { a.pause(); if (a.onended) a.onended(); }
  }
  function speak(line, who) { // who: a boss name or "PILOT"
    if (!SYS.voiceOn || voiceVol() <= 0.01 || (AUD.talk === "off" && !DEMO.on)) return;
    if (talking) { pending = { line, who }; return; }
    talking = true;
    playLine(line, who || BN()).finally(() => { talking = false; if (pending) { const p = pending; pending = null; speak(p.line, p.who); } });
  }
  async function playLine(line, who) {
    if (SYS.voice) {
      try {
        const r = await fetch("/api/voice", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: line, boss: who }) });
        if (r.status === 200) {
          const url = URL.createObjectURL(await r.blob()), a = new Audio(url); a.volume = voiceVol(); voiceAudio = a;
          await new Promise((res) => { a.onended = res; a.onerror = res; a.play().catch(res); });
          URL.revokeObjectURL(url); if (voiceAudio === a) voiceAudio = null;
          return;
        }
      } catch (e) { /* fall through to the browser voice */ }
    }
    await new Promise((res) => {
      try {
        const v = { CONTROL: [.85, .95], PILOT: [1.25, 1.1], "HEX-9": [.3, .95], VIRUX: [.75, 1.2], "KRAKEN.EXE": [.2, .85], SKULLBYTE: [.05, .75] }[who] || [.3, .95];
        const u = new SpeechSynthesisUtterance(line); u.pitch = v[0]; u.rate = v[1]; u.volume = voiceVol(); u.onend = res; u.onerror = res;
        speechSynthesis.speak(u); setTimeout(res, 1500 + line.length * 90);
      } catch (e) { res(); }
    });
  }

  function setMind(t) { $("mind").textContent = t; }
  function renderBars() {
    const yp = Math.max(0, S.you), bp = Math.max(0, S.boss / MAXB * 100);
    $("youG").style.width = yp + "%"; $("bossG").style.width = bp + "%";
    document.querySelector(".meter.you").classList.toggle("low", S.you <= 30 && S.mode === "play");
    $("youN").textContent = S.you; $("youF").style.width = S.you + "%";
    $("bossN").textContent = Math.ceil(S.boss); $("bossF").style.width = (S.boss / MAXB * 100) + "%";
    $("sHit").textContent = S.hits; $("sBlk").textContent = S.blocks; $("sCmb").textContent = S.combosLanded;
    $("sAcc").textContent = S.brain.guesses ? Math.round(S.brain.right / S.brain.guesses * 100) + "%" : "0%";
    $("sMin").textContent = S.kills;
  }
  function renderMemo() {
    const e = Object.entries(S.brain.custom).sort((a, b) => b[1] - a[1]).slice(0, 4);
    $("memo").innerHTML = e.length
      ? e.map(([seq, n]) => '<div class="memoRow"><span>' + comboLabel(seq) + " ×" + n + "</span><b>reads it " + Math.round(adaptChance(n) * 100) + "%</b></div>").join("")
      : "None yet. Fire a combo with 4, 5 or 6.";
  }
  function renderBrain() {
    const p = S.pred, B = S.brain, M = B.move;
    const active = Object.keys(EXPERTS).filter((k) => EXPERTS[k].phase <= S.phase), wt = active.reduce((a, k) => a + B.w[k], 0) || 1;
    $("experts").innerHTML = active.sort((a, b) => B.w[b] - B.w[a]).map((k) => '<div class="ex"><span>' + EXPERTS[k].name + '</span><i style="width:' + Math.round(B.w[k] / wt * 100) + '%"></i><b>' + Math.round(B.w[k] / wt * 100) + "%</b></div>").join("");
    const rt = median(M.react), dc = M.dodgeCtx[S.lane + "!"], dodgeTxt = dc ? (() => { const to = [0, 1, 2].filter((l) => l !== S.lane).sort((a, b) => dc[b] - dc[a])[0], tot = dc[0] + dc[1] + dc[2]; return "From the " + LANE_NAME[S.lane] + " lane you dodge " + (to < S.lane ? "UP" : "DOWN") + " " + Math.round(dc[to] / tot * 100) + "% of the time"; })() : "Learning how you dodge...";
    $("moveRead").innerHTML = dodgeTxt + (rt ? "<br>Reaction time: " + Math.round(rt * 1000) + " ms" : "") + (M.tries ? "<br>Beams aimed where you went: " + Math.round(M.hits / M.tries * 100) + "%" : "");
    ["L", "M", "E"].forEach((k) => { $("p" + k).style.width = Math.round(p[k] * 100) + "%"; $("v" + k).textContent = Math.round(p[k] * 100) + "%"; });
    if (S.shield) $("shieldNow").innerHTML = 'Wall blocks <span style="color:var(--hurt)">' + NAMES[S.shield] + "</span> · " + S.wallHp + "/" + S.wallMax + "<br><small>It guessed you'd use " + NAMES[S.shield] + ". Use the other two.</small>";
    else $("shieldNow").innerHTML = '<span style="color:var(--heal)">Wall DOWN: hit the boss!</span> · back in ' + Math.max(0, S.wallDown).toFixed(1) + "s<br><small>Next wall will block " + NAMES[S.shieldNext] + ".</small>";
  }
  function renderCombos() {
    const cd = S ? S.comboCd : 0;
    LOADOUT.forEach((c, i) => {
      const b = $("cb" + i), seen = S ? S.brain.custom[c.seq] || 0 : 0;
      b.innerHTML = '<span class="cn">' + esc(c.name) + '</span><span class="seq">' + c.seq.split("").map((k) => '<span class="k ' + k + '">' + { L: 1, M: 2, E: 3 }[k] + "</span>").join("") + "</span>" +
        '<span class="cm">' + (seen ? "boss reads it " + Math.round(adaptChance(seen) * 100) + "%" : "+" + comboBonus(c.seq) + " dmg") + " · " + COMBO_KEYS[i][0] + "/" + COMBO_KEYS[i][1].toUpperCase() + "</span>";
      b.setAttribute("aria-label", "Combo " + (i + 1) + ": " + c.name);
      b.classList.toggle("cool", cd > 0);
      b.classList.toggle("known", seen > 0);
    });
    $("cdBar").style.width = (cd / COMBO_CD * 100) + "%";
  }

  /* ===================== LOADOUT SCREEN ===================== */
  const PICK = { L: "LASER", M: "MISSILE", E: "EMP" }, NEXT = { L: "M", M: "E", E: "L" };
  function openLoadout(fromGame) {
    if (DEMO.on) return; // the demo's attack chains are fixed and never saved
    if (fromGame) { if (!S || S.mode !== "play") return; S.mode = "pause"; stopVoice(); beamHum(false); stopCharge(); }
    const draft = LOADOUT.map((c) => ({ ...c }));
    const paint = () => {
      const ICON_URL = { L: preview(ICONS.L, 36, 36), M: preview(ICONS.M, 36, 36), E: preview(ICONS.E, 36, 36) };
      card('<div class="loHead"><h2>COMBO LOADOUT</h2><p>Three saved combos, three attacks each. Tap an attack to change it. ' + BN() + " remembers every combo it sees, so swap one out when it starts getting blocked.</p></div>" +
        '<div class="lo">' + draft.map((c, i) => {
          const seen = S ? S.brain.custom[c.seq] || 0 : 0, read = Math.round(adaptChance(seen) * 100);
          return '<div class="loRow">' +
            '<div class="loKey"><b>' + COMBO_KEYS[i][0] + '</b><small>or ' + COMBO_KEYS[i][1].toUpperCase() + "</small></div>" +
            '<div class="loMain"><input id="ln' + i + '" maxlength="16" value="' + esc(c.name) + '" aria-label="Name of combo ' + (i + 1) + '" spellcheck="false">' +
            '<div class="loSeq">' + c.seq.split("").map((k, j) => (j ? '<span class="loArrow" aria-hidden="true">›</span>' : "") + '<button class="pick px ' + k + '" data-r="' + i + '" data-s="' + j + '" aria-label="Attack ' + (j + 1) + ": " + PICK[k] + ', tap to change"><img src="' + ICON_URL[k] + '" alt=""><span>' + PICK[k] + "</span></button>").join("") + "</div></div>" +
            '<div class="loInfo"><b>+' + comboBonus(c.seq) + '</b><small>damage</small>' + (fromGame ? '<div class="loRead' + (seen ? " hot" : "") + '"><i style="width:' + read + '%"></i></div><small>' + (seen ? "boss reads it " + read + "%" : "boss hasn't seen it") + "</small>" : "") + "</div></div>";
        }).join("") + "</div>" +
        '<p class="small">Use all three attack types in one combo for +6 extra damage.</p>' +
        '<div class="row"><button class="start px" id="loSave">' + (fromGame ? "SAVE &amp; RESUME" : "SAVE &amp; PLAY") + '</button><button class="btn2 px" id="loReset">RESET</button>' + (fromGame ? "" : '<button class="btn2 px" id="loBack">BACK</button>') + "</div>");
      $("ov").querySelectorAll(".pick").forEach((b) => (b.onclick = () => {
        const r = +b.dataset.r, j = +b.dataset.s, a = draft[r].seq.split("");
        a[j] = NEXT[a[j]]; draft[r].seq = a.join(""); audio(); tone(500 + j * 120, .05, "square", .04); paint();
        const again = $("ov").querySelector('.pick[data-r="' + r + '"][data-s="' + j + '"]'); if (again) again.focus();
      }));
      draft.forEach((c, i) => ($("ln" + i).oninput = (e) => (c.name = e.target.value.toUpperCase())));
      $("loReset").onclick = () => { DEFAULT_LOADOUT.forEach((d, i) => Object.assign(draft[i], d)); paint(); };
      if ($("loBack")) $("loBack").onclick = title;
      $("loSave").onclick = () => {
        LOADOUT = draft.map((c, i) => ({ name: c.name.trim().slice(0, 16) || "COMBO " + (i + 1), seq: c.seq }));
        saveLoadout(); renderCombos(); if (S) renderMemo();
        if (fromGame) { $("ov").hidden = true; S.mode = "play"; banner("LOADOUT UPDATED"); if (S.beam > 0) beamHum(true); }
        else begin();
      };
    };
    paint();
  }


  /* ===================== AUDIO ===================== */
  let ac = null;
  function audio() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (ac && ac.state === "suspended") ac.resume().catch(() => {}); }
  function tone(f, d, type, v, to) { if (!ac) return; const o = ac.createOscillator(), gn = ac.createGain(); const kind = type || "square"; if (kind === "square") o.setPeriodicWave(softWave("sq")); else if (kind === "sawtooth") o.setPeriodicWave(softWave("saw")); else o.type = kind;
    o.frequency.setValueAtTime(f, ac.currentTime); if (to) o.frequency.exponentialRampToValueAtTime(to, ac.currentTime + d); const t0 = ac.currentTime, vv = (v || .05) * 1.3; gn.gain.setValueAtTime(.0001, t0); gn.gain.exponentialRampToValueAtTime(vv, t0 + Math.min(.012, d / 5)); gn.gain.exponentialRampToValueAtTime(.0001, t0 + d); o.connect(gn).connect(sfxOut()); o.start(); o.stop(ac.currentTime + d); }
  const tune = (n, gap) => n.forEach((f, i) => setTimeout(() => tone(f, .12, "square", .05), i * (gap || 100)));
  /* ===================== AUDIO SETTINGS: master, music, effects, voices, and how much the characters talk ===================== */
  const AKEY = "ssz.audio";
  const AUD = { master: .8, music: .7, sfx: .8, voice: .9, talk: "less", style: "calm" };
  try { const v = JSON.parse(localStorage.getItem(AKEY)); if (v) for (const k in AUD) if (v[k] !== undefined) AUD[k] = k === "talk" ? (["normal", "less", "off"].includes(v.talk) ? v.talk : "less") : k === "style" ? (["calm", "arcade", "cyber"].includes(v.style) ? v.style : "calm") : Math.max(0, Math.min(1, +v[k] || 0)); } catch (e) {}
  const saveAud = () => { try { localStorage.setItem(AKEY, JSON.stringify(AUD)); } catch (e) {} };
  let SFXG = null;
  let WAVES = null;
  function softWave(kind) { // gentler versions of square and saw: fewer harsh high harmonics
    if (!WAVES) { const mk = (fn) => { const n = 16, re = new Float32Array(n), im = new Float32Array(n); for (let h = 1; h < n; h++) im[h] = fn(h); return ac.createPeriodicWave(re, im); };
      WAVES = { sq: mk((h) => (h % 2 ? 1 / h : 0) * Math.pow(.62, h - 1)), saw: mk((h) => (1 / h) * Math.pow(.7, h - 1)) }; }
    return WAVES[kind];
  }
  let VERB = null;
  function makeVerb(sec) { const c = ac.createConvolver(), len = Math.floor(ac.sampleRate * sec), b = ac.createBuffer(2, len, ac.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); } c.buffer = b; return c; }
  function sfxOut() { if (!SFXG) { SFXG = ac.createGain(); const lp = ac.createBiquadFilter(), comp = ac.createDynamicsCompressor(); lp.type = "lowpass"; lp.frequency.value = 4800; comp.threshold.value = -18; comp.ratio.value = 4;
      SFXG.connect(lp).connect(comp).connect(ac.destination); VERB = makeVerb(1.4); const wet = ac.createGain(); wet.gain.value = .18; SFXG.connect(VERB); VERB.connect(wet).connect(comp); } SFXG.gain.value = AUD.master * AUD.sfx * 1.25; return SFXG; }
  const voiceVol = () => Math.max(0, Math.min(1, AUD.master * AUD.voice));
  function openSettings() {
    const inFight = S && S.mode === "play"; if (inFight) { S.mode = "pause"; stopCharge(); beamHum(false); }
    const wasOv = !$("ov").hidden, lobbyOpen = !$("lobby").hidden; $("lobby").hidden = true;
    const row = (k, label) => '<label class="setRow"><span>' + label + '</span><input type="range" min="0" max="100" step="5" data-k="' + k + '" value="' + Math.round(AUD[k] * 100) + '"><b id="sv_' + k + '">' + Math.round(AUD[k] * 100) + "</b></label>";
    card('<h2>SETTINGS</h2><div class="setBox">' + row("master", "Master volume") + row("music", "Music") + row("sfx", "Sound effects") + row("voice", "Voices") +
      '<div class="setRow"><span>Music style</span><div class="seg">' + [["calm", "CALM"], ["arcade", "8-BIT"], ["cyber", "CYBER"]].map(([k, n]) => '<button class="segB' + (AUD.style === k ? " on" : "") + '" data-style="' + k + '">' + n + "</button>").join("") + "</div></div>" +
      '<div class="setRow"><span>How much they talk</span><div class="seg">' + ["normal", "less", "off"].map((k) => '<button class="segB' + (AUD.talk === k ? " on" : "") + '" data-talk="' + k + '">' + k.toUpperCase() + "</button>").join("") + "</div></div></div>" +
      '<p class="small">Shortcuts: M mutes the music. Settings are saved on this device and shared with the space station.</p><div class="row"><button class="start px" id="setDone">' + (inFight ? "BACK TO THE FIGHT" : "DONE") + "</button></div>");
    $("ov").querySelectorAll("input[type=range]").forEach((r) => (r.oninput = () => {
      const k = r.dataset.k; AUD[k] = r.value / 100; $("sv_" + k).textContent = r.value; saveAud(); audio();
      if (k === "sfx" || k === "master") tone(660, .06, "square", .05);
      if (k === "music" || k === "master") { if (MUSIC.gain) MUSIC.gain.gain.value = musicLevel(); if (AUD.music > 0 && !MUSIC.on) setMusic(true); }
      if (k === "voice" && voiceAudio) voiceAudio.volume = voiceVol();
    }));
    $("ov").querySelectorAll("[data-style]").forEach((b) => (b.onclick = () => { AUD.style = b.dataset.style; saveAud(); audio(); $("ov").querySelectorAll("[data-style]").forEach((x) => x.classList.toggle("on", x === b)); previewMusic(); }));
    $("ov").querySelectorAll("[data-talk]").forEach((b) => (b.onclick = () => { AUD.talk = b.dataset.talk; saveAud(); $("ov").querySelectorAll("[data-talk]").forEach((x) => x.classList.toggle("on", x === b)); tone(520, .05, "square", .04); if (AUD.talk === "off") stopVoice(); }));
    $("setDone").onclick = () => { $("ov").hidden = true; if (inFight) { S.mode = "play"; lastT = performance.now(); } else if (lobbyOpen || !wasOv) title(); };
  }
  const musicLevel = () => .55 * AUD.master * AUD.music;

  /* ===================== FIGHT MUSIC: a little chiptune made live with Web Audio (no files) =====================
     Each planet has its own chord loop. Phase 1: drums + bass. Phase 2 adds an arpeggio. Phase 3 adds a lead and speeds up. */
  const MUSIC = { on: true, next: 0, step: 0, gain: null, noise: null };
  try { MUSIC.on = localStorage.getItem("overclock.music") !== "0"; } catch (e) {}
  // Each planet: a 4-bar loop of 7th chords. [root MIDI note, chord]. Soft pads, a warm bass, a plucked arpeggio and gentle drums.
  const CH = { m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], m9: [0, 3, 7, 14], add9: [0, 4, 7, 14], sus: [0, 5, 7, 12] };
  const SONGS = [
    { bpm: 100, prog: [[57, "m9"], [53, "maj7"], [48, "add9"], [55, "sus"]] },  // Luna: Am9 Fmaj7 Cadd9 Gsus
    { bpm: 106, prog: [[50, "m7"], [46, "maj7"], [48, "add9"], [45, "m7"]] },  // Mars: Dm7 Bbmaj7 Cadd9 Am7
    { bpm: 94, prog: [[52, "m9"], [48, "maj7"], [55, "add9"], [50, "sus"]] },   // Europa: Em9 Cmaj7 Gadd9 Dsus
    { bpm: 108, prog: [[45, "m7"], [41, "maj7"], [43, "add9"], [40, "m7"]] },  // Titan: Am7 Fmaj7 Gadd9 Em7
    { bpm: 116, prog: [[54, "m9"], [50, "maj7"], [52, "add9"], [49, "m7"]] },  // The Core: F#m9 Dmaj7 Eadd9 C#m7
  ];
  const MEL = [[0, 2], [-1], [3, 1], [-1], [4, 2], [-1], [3, 1], [2, 1], [-1], [1, 2], [-1], [2, 1], [0, 3], [-1], [-1], [-1]]; // [pentatonic step, length in 16ths]
  const PENTA = [0, 3, 5, 7, 10, 12, 15];
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function mOut() {
    if (!MUSIC.gain) {
      MUSIC.gain = ac.createGain(); MUSIC.gain.gain.value = musicLevel();
      const lp = ac.createBiquadFilter(), comp = ac.createDynamicsCompressor(); lp.type = "lowpass"; lp.frequency.value = 6000; comp.threshold.value = -16; comp.ratio.value = 3;
      MUSIC.gain.connect(lp).connect(comp).connect(ac.destination);
      MUSIC.verb = makeVerb(2.6); MUSIC.wet = ac.createGain(); MUSIC.wet.gain.value = .5; MUSIC.verb.connect(MUSIC.wet).connect(MUSIC.gain);
    }
    return MUSIC.gain;
  }
  // one synth voice: oscillator(s) -> low-pass -> envelope -> pan -> music bus (+ echo send)
  function mVoice(t, midi, dur, o) {
    const out = mOut(), f = ac.createBiquadFilter(), g2 = ac.createGain(), pan = ac.createStereoPanner ? ac.createStereoPanner() : null;
    f.type = "lowpass"; f.frequency.setValueAtTime(o.cut || 2000, t); if (o.cutTo) f.frequency.exponentialRampToValueAtTime(o.cutTo, t + Math.min(dur, .5)); f.Q.value = o.q || .7;
    const a = o.att || .01, r = o.rel || .2, v = o.vol || .2;
    g2.gain.setValueAtTime(.0001, t); g2.gain.exponentialRampToValueAtTime(v, t + a); g2.gain.setValueAtTime(v, t + Math.max(a, dur - r * .3)); g2.gain.exponentialRampToValueAtTime(.0001, t + dur + r);
    const oscs = (o.det || [0]).map((dc) => { const os = ac.createOscillator(); if (o.wave === "sq") os.setPeriodicWave(softWave("sq")); else if (o.wave === "saw") os.setPeriodicWave(softWave("saw")); else os.type = o.wave || "triangle";
      os.frequency.setValueAtTime(hz(midi), t); os.detune.value = dc; if (o.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.2; lg.gain.value = o.vib; l.connect(lg).connect(os.detune); l.start(t + .15); l.stop(t + dur + r); } os.connect(f); os.start(t); os.stop(t + dur + r + .05); return os; });
    let node = f.connect(g2); if (pan) { pan.pan.value = o.pan || 0; node = node.connect(pan); }
    node.connect(out); if (o.verb) { const s2 = ac.createGain(); s2.gain.value = o.verb; node.connect(s2).connect(MUSIC.verb); }
    return oscs;
  }
  function mNoise(t, dur, vol, type, freq, verb) {
    if (!MUSIC.noise) { const b = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; MUSIC.noise = b; }
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g2 = ac.createGain(); src.buffer = MUSIC.noise; f.type = type; f.frequency.value = freq;
    g2.gain.setValueAtTime(vol, t); g2.gain.exponentialRampToValueAtTime(.0001, t + dur); src.connect(f).connect(g2).connect(mOut()); if (verb) { const s2 = ac.createGain(); s2.gain.value = verb; g2.connect(s2).connect(MUSIC.verb); } src.start(t); src.stop(t + dur + .02);
  }
  function mKick(t, v) { const o = ac.createOscillator(), g2 = ac.createGain(); o.type = "sine"; o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(46, t + .14); g2.gain.setValueAtTime(v || .55, t); g2.gain.exponentialRampToValueAtTime(.0001, t + .32); o.connect(g2).connect(mOut()); o.start(t); o.stop(t + .34); }
  // ARCADE 8-BIT: fast chiptune with square-wave arpeggios, a bouncy bass and noise drums
  function musicStepArcade(t, step, sx) {
    const song = SONGS[DEMO.on ? 0 : Math.min(RUN.planet, SONGS.length - 1)], bar = Math.floor(step / 16) % 4, i = step % 16, [root, kind] = song.prog[bar], ch = CH[kind], ph = S ? S.phase : 1;
    mVoice(t, root - 12 + (i % 4 === 2 ? 12 : 0) + (i % 8 === 6 ? 7 : 0), sx * 0.8, { wave: "sq", cut: 1400, att: .003, rel: .05, vol: .22 });
    const n = ch[i % ch.length] + 12 + (i % 8 >= 4 ? 12 : 0); mVoice(t, root + n, sx * 0.7, { wave: "sq", cut: 3200, att: .002, rel: .06, vol: .055, pan: i % 2 ? .3 : -.3 });
    if (i % 4 === 0) mKick(t, .5); if (i === 4 || i === 12) mNoise(t, .09, .2, "bandpass", 2400); if (i % 2 === 1) mNoise(t, .02, .05, "highpass", 9000);
    if (ph >= 2) { const m = MEL[(i + bar * 4) % 16]; if (m[0] >= 0) mVoice(t, root + 24 + PENTA[(m[0] + bar) % PENTA.length], sx * m[1] * .9, { wave: "sq", cut: 4000, att: .004, rel: .08, vol: .07, vib: 14 }); }
    if (ph === 3 && i % 8 === 0) mVoice(t, root + 36, sx * 2, { wave: "triangle", cut: 5000, att: .002, rel: .2, vol: .05 });
  }
  // CYBER BEAT: dark four-on-the-floor techno with a rolling saw bass, open hats and chord stabs
  function musicStepCyber(t, step, sx) {
    const song = SONGS[DEMO.on ? 0 : Math.min(RUN.planet, SONGS.length - 1)], bar = Math.floor(step / 16) % 4, i = step % 16, [root, kind] = song.prog[bar], ch = CH[kind], ph = S ? S.phase : 1;
    if (i % 4 === 0) mKick(t, .62);
    if (i % 4 === 2) mNoise(t, .09, .07, "highpass", 7000, .2);
    if (ph >= 2 && (i === 4 || i === 12)) mNoise(t, .14, .17, "bandpass", 1300, .5);
    if (i % 4 !== 0) mVoice(t, root - 24 + (i % 8 === 7 ? 12 : 0), sx * 0.9, { wave: "saw", cut: 300 + (step % 64) * 22, cutTo: 160, q: 6, att: .003, rel: .06, vol: .2 });
    if (i === 0) ch.forEach((x, k) => mVoice(t, root + x - 12, sx * 16 - .1, { wave: "saw", det: [-10, 10], cut: 500, att: .8, rel: 1, vol: .045, verb: .8, pan: (k - 1.5) * .3 }));
    if (ph >= 2 && (i === 6 || i === 14)) ch.slice(0, 3).forEach((x) => mVoice(t, root + x, sx * 1.2, { wave: "saw", cut: 2200, cutTo: 600, att: .002, rel: .12, vol: .05, verb: .5 }));
    if (ph === 3) { const m = MEL[i]; if (m[0] >= 0) mVoice(t, root + 12 + PENTA[(m[0] + 2) % PENTA.length], sx * m[1], { wave: "saw", cut: 2600, att: .01, rel: .25, vol: .06, verb: .6, vib: 6 }); }
  }
  function previewMusic() { // a short taste of the chosen style in the settings card
    if (!ac) return; try { mOut(); const sx = 60 / ({ calm: 100, arcade: 140, cyber: 124 }[AUD.style]) / 4, t0 = ac.currentTime + .05; const fake = S; for (let k = 0; k < 16; k++) (AUD.style === "arcade" ? musicStepArcade : AUD.style === "cyber" ? musicStepCyber : musicStep)(t0 + k * sx, k, sx); } catch (e) {}
  }
  function musicStep(t, step, sx) {
    const song = SONGS[DEMO.on ? 0 : Math.min(RUN.planet, SONGS.length - 1)], bar = Math.floor(step / 16) % 4, i = step % 16, [root, kind] = song.prog[bar];
    const ch = CH[kind], ph = S.phase, hot = S.boss / MAXB < .25, beat = sx * 4;
    // pad: a warm chord held for the whole bar
    if (i === 0) ch.forEach((n, k) => mVoice(t, root + n, beat * 4 - .1, { wave: "saw", det: [-8, 8], cut: 900, att: .45, rel: .9, vol: .07, verb: .7, pan: (k - 1.5) * .25 }));
    // bass: soft eighth notes with a little bounce
    if (i % 2 === 0) mVoice(t, root - 12 + (i === 6 || i === 14 ? 12 : 0), sx * 1.6, { wave: "triangle", cut: 900, att: .01, rel: .08, vol: i % 4 === 0 ? .42 : .26 });
    // drums: gentle kick, a soft clap on 2 and 4 from phase 2, quiet offbeat hats
    if (i === 0 || i === 8 || (ph === 3 && i === 10)) mKick(t, .5);
    if (ph >= 2 && (i === 4 || i === 12)) mNoise(t, .16, .16, "bandpass", 1600, .4);
    if (i % 4 === 2) mNoise(t, .04, .045, "highpass", 8000);
    if (ph === 3 && i % 2 === 1) mNoise(t, .025, .02, "highpass", 9000);
    // arpeggio (phase 2+): plucked chord tones bouncing left and right
    if (ph >= 2 && i % 2 === 0) { const n = ch[(i / 2) % ch.length] + 12 + (i % 8 >= 4 ? 12 : 0); mVoice(t, root + n, sx * 1.4, { wave: "sq", cut: 2600, cutTo: 700, att: .004, rel: .22, vol: .07, verb: .45, pan: i % 4 ? .35 : -.35 }); }
    // melody (phase 3, or when the boss is almost done): a calm pentatonic tune with vibrato
    if (ph === 3 || hot) { const m = MEL[i]; if (m[0] >= 0) mVoice(t, root + 12 + PENTA[(m[0] + (bar === 2 ? 1 : 0)) % PENTA.length], sx * m[1] * .95, { wave: "triangle", cut: 3000, att: .03, rel: .3, vol: .1, verb: .55, vib: 9 }); }
  }
  setInterval(() => { // schedule a little ahead so timing stays tight
    if (ac && ac.state === "suspended" && MUSIC.on && S && S.mode === "play") ac.resume().catch(() => {});
    const playing = ac && ac.state === "running" && MUSIC.on && AUD.music > 0 && AUD.master > 0 && S && S.mode === "play" && document.visibilityState !== "hidden";
    if (!playing) { MUSIC.next = 0; return; }
    const now = ac.currentTime; if (MUSIC.next < now) MUSIC.next = now + .06;
    const bpm = (AUD.style === "arcade" ? 140 : AUD.style === "cyber" ? 124 : SONGS[DEMO.on ? 0 : Math.min(RUN.planet, SONGS.length - 1)].bpm) + (S.phase - 1) * 6 + (DF().startPhase > 1 ? 4 : 0);
    if (MUSIC.gain) MUSIC.gain.gain.setTargetAtTime(musicLevel() * (talking ? .45 : 1), now, .1); // duck under the voices
    const sx = 60 / bpm / 4;
    const stepFn = AUD.style === "arcade" ? musicStepArcade : AUD.style === "cyber" ? musicStepCyber : musicStep;
    while (MUSIC.next < now + .14) { stepFn(MUSIC.next, MUSIC.step, sx); MUSIC.next += sx; MUSIC.step++; }
  }, 25);
  function setMusic(on) {
    MUSIC.on = on; try { localStorage.setItem("overclock.music", on ? "1" : "0"); } catch (e) {}
    const b = $("musicBtn"); if (b) { b.textContent = on ? "MUSIC: ON" : "MUSIC: OFF"; b.setAttribute("aria-pressed", String(on)); }
  }
  addEventListener("keydown", (e) => { if (e.key === "m" || e.key === "M") { if (e.target.tagName !== "INPUT" && e.target.tagName !== "TEXTAREA") setMusic(!MUSIC.on); } });

  function critSfx() { // a punchy crunch: low boom + bright rising zing
    tone(80, .5, "sine", .32, 34); tone(160, .2, "sawtooth", .07, 70);
    [659, 988, 1319, 1976].forEach((f, i) => setTimeout(() => tone(f, .12, "triangle", .06), i * 32));
  }
  function sfx(m) { if (m === "L") tone(1400, .12, "square", .04, 500); else if (m === "M") tone(200, .25, "sawtooth", .05, 80); else tone(300, .3, "triangle", .06, 900); }

  /* ===================== SCREENS ===================== */
  function card(html) { const o = $("ov"); o.innerHTML = '<div class="card px">' + html + "</div>"; o.hidden = false; }
  function portrait() { const c = document.createElement("canvas"); c.width = 180; c.height = 70; const x = c.getContext("2d"); x.imageSmoothingEnabled = false; x.drawImage(curDrone().frames[0], 10, 20, 48, 36); x.drawImage(curBoss().img, 96, 0, 70, 72); return c.toDataURL(); }
  function aiHint() {
    if (SYS.gemini && SYS.voice) return "AI boss is ON: Gemini writes the trash talk, ElevenLabs gives it a voice.";
    if (SYS.gemini) return "Gemini trash talk is ON. Voice uses your browser. Add ElevenLabs with SET UP AI VOICE.";
    return "Trash talk uses built-in lines. Double-click SET UP AI VOICE in the overclock folder to turn on Gemini and ElevenLabs.";
  }
  /* ===================== LOBBY ===================== */
  const TITLE = ["OVER", "CLOCK"];
  (function buildTitle() { // each letter is its own span so it can drop in
    let n = 0;
    $("lbTitle").innerHTML = TITLE.map((w) => '<span class="lbLine">' + w.split("").map((ch) => '<span class="lbCh" style="--i:' + (n++) + '">' + ch + "</span>").join("") + "</span>").join("");
  })();
  function title() { // the lobby replaces the old start card
    $("ov").hidden = true;
    S.mode = "title";
    $("lbDrone").src = preview(curDrone().frames[0], 192, 144); $("lbBoss").src = preview(curBoss().img, 192, 200);
    $("lbDroneName").textContent = curDrone().name; $("lbDronePerk").textContent = curDrone().perkText;
    $("lbBossName").textContent = BN(); $("lbBossFlavor").textContent = curBoss().flavor;
    $("lbDay").textContent = DAY ? "NIGHT MODE" : "DAY MODE";
    $("aiHint").textContent = aiHint();
    const L = $("lobby"); L.hidden = false; L.classList.remove("in"); void L.offsetWidth; L.classList.add("in");
    setTimeout(() => { try { $("lbPlay").focus({ preventScroll: true }); } catch (e) {} }, 50);
  }
  // first time: a 3-step "how to play" card, then the galaxy map
  const HOWKEY = "overclock.howto.v1";
  function howTo(next) {
    $("lobby").hidden = true; if (S) S.mode = "title";
    if (document.documentElement.classList.contains("phone")) { // short version for phones
      card('<h2>HOW TO PLAY</h2><div class="phHow"><p><b>1</b> Tap <span style="color:var(--laser)">LASER</span>, <span style="color:var(--missile)">MISSILE</span> or <span style="color:var(--emp)">EMP</span> to attack.</p><p><b>2</b> The boss learns your favourite and walls it off. <em>Mix it up.</em></p><p><b>3</b> Red lane = fire coming. Tap <b>&#9650;</b> <b>&#9660;</b> to dodge.</p></div>' +
        '<div class="row"><button class="start px" id="howGo">' + (next ? "LET'S GO" : "GOT IT") + "</button></div>");
      try { localStorage.setItem(HOWKEY, "1"); } catch (e) {}
      $("howGo").onclick = () => { audio(); tone(660, .08, "square", .04); next ? next() : title(); };
      return;
    }
    card('<h2>HOW TO PLAY</h2><p>Three things. That\'s all you need.</p><div class="how3">' +
      '<div class="h3s"><b>1</b><h3>ATTACK</h3><p>Press <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> or tap <span style="color:var(--laser)">LASER</span>, <span style="color:var(--missile)">MISSILE</span> or <span style="color:var(--emp)">EMP</span>.</p></div>' +
      '<div class="h3s"><b>2</b><h3>MIX IT UP</h3><p>The boss learns your favourite attack and builds a wall against it. Hit the wall with a <em>different</em> attack, then blast the boss.</p></div>' +
      '<div class="h3s"><b>3</b><h3>DODGE</h3><p>A red lane means fire is coming. Press <kbd>W</kbd> <kbd>S</kbd> or tap the lane to move.</p></div></div>' +
      '<p class="small">Combos, the mega beam, the shield and power-ups are bonuses. You will find them as you play.</p>' +
      '<div class="row"><button class="start px" id="howGo">' + (next ? "GOT IT, LET'S GO" : "GOT IT") + '</button>' + (next ? "" : '<button class="btn2 px" id="howBack">BACK</button>') + "</div>");
    try { localStorage.setItem(HOWKEY, "1"); } catch (e) {}
    $("howGo").onclick = () => { audio(); tone(660, .08, "square", .04); next ? next() : title(); };
    if ($("howBack")) $("howBack").onclick = title;
    setTimeout(() => { try { $("howGo").focus({ preventScroll: true }); } catch (e) {} }, 30);
  }
  let seenHow = false; try { seenHow = !!localStorage.getItem(HOWKEY); } catch (e) {}
  $("lbPlay").onclick = () => { if (!seenHow) { seenHow = true; howTo(openGalaxy); } else openGalaxy(); };
  $("lbHow").onclick = () => { audio(); howTo(null); };
  $("lbMore").onclick = () => { const x = $("lbExtra"), open = x.hidden; x.hidden = !open; $("lbMore").setAttribute("aria-expanded", String(open)); $("lbMore").innerHTML = open ? "LESS &#9652;" : "MORE &#9662;"; };
  $("lbHangar").onclick = () => { $("lobby").hidden = true; openHangar(); };
  $("lbLoadout").onclick = () => { $("lobby").hidden = true; openLoadout(false); };
  $("lbDay").onclick = () => { setDay(!DAY); $("lbDay").textContent = DAY ? "NIGHT MODE" : "DAY MODE"; };
  // glitch the title every few seconds
  setInterval(() => { const t = $("lbTitle"); if ($("lobby").hidden || STILL) return; t.classList.add("glitch"); setTimeout(() => t.classList.remove("glitch"), 260); }, 3200);

  /* ===================== LAUNCH: hyperspace warp, boss arrival, countdown ===================== */
  function warp(done) {
    const c = $("warp"); if (STILL) return done();
    const x = c.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1);
    c.width = innerWidth * dpr; c.height = innerHeight * dpr; c.classList.add("on");
    const cx = c.width / 2, cy = c.height / 2, stars = Array.from({ length: 260 }, () => ({ a: Math.random() * 6.283, d: Math.random() * 40 * dpr, s: .6 + Math.random() * 1.6, h: Math.random() < .2 }));
    let t = 0, last = performance.now();
    audio(); tone(80, 1.2, "sawtooth", .06, 900);
    const step = (now) => {
      const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
      x.fillStyle = "rgba(2,2,10," + (t < .2 ? 1 : .35) + ")"; x.fillRect(0, 0, c.width, c.height);
      const sp = 60 + t * t * 2600;
      for (const st of stars) {
        const d0 = st.d; st.d += sp * st.s * dt * dpr;
        const x0 = cx + Math.cos(st.a) * d0, y0 = cy + Math.sin(st.a) * d0, x1 = cx + Math.cos(st.a) * st.d, y1 = cy + Math.sin(st.a) * st.d;
        x.strokeStyle = st.h ? "rgba(255,122,217,.9)" : "rgba(200,225,255,.9)"; x.lineWidth = (1 + t * 2) * dpr;
        x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
        if (st.d > Math.max(c.width, c.height)) { st.d = Math.random() * 30 * dpr; st.a = Math.random() * 6.283; }
      }
      if (t > 1.05) { x.fillStyle = "rgba(255,255,255," + Math.min(1, (t - 1.05) / .2) + ")"; x.fillRect(0, 0, c.width, c.height); }
      if (t < 1.35) requestAnimationFrame(step);
      else { c.classList.remove("on"); c.classList.add("fade"); setTimeout(() => c.classList.remove("fade"), 500); done(); }
    };
    requestAnimationFrame(step);
  }
  function begin() {
    audio(); MUSIC.step = 0; $("ov").hidden = true; $("lobby").hidden = true; reset(); applyHangar(); HPG.you = HPG.boss = 1;
    S.mode = "intro"; S.intro = { t: 0, said: -1 };
    warp(() => { S.intro.t = 0; S.introLive = true; tone(55, .9, "sawtooth", .08); });
  }
  const COUNT = [[1.7, "3"], [2.25, "2"], [2.8, "1"], [3.35, "FIGHT!"]];
  function updateIntro(dt) {
    if (!S.introLive) return;
    const I = S.intro; I.t += dt; S.t += dt;
    S.laneY += (LANES[S.lane] - S.laneY) * Math.min(1, dt * 14);
    S.parts.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; p.l -= dt; }); S.parts = S.parts.filter((p) => p.l > 0);
    S.shake = Math.max(0, S.shake - dt * 25);
    if (I.t > 1.15 && !I.landed) { I.landed = true; S.shake = 14; burst(BX + 48, 150, "#ffd43b", 30); burst(BX + 48, 150, "#ffffff", 20); tone(45, .6, "sawtooth", .1); }
    COUNT.forEach(([at, txt], k) => {
      if (I.t >= at && I.said < k) {
        I.said = k; const c = $("count"); c.textContent = txt; c.className = "count"; void c.offsetWidth; c.className = "count on" + (k === 3 ? " go" : "");
        tone(k === 3 ? 880 : 440, k === 3 ? .4 : .15, "square", .06);
      }
    });
    if (I.t > 3.8) { $("count").className = "count"; S.mode = "play"; S.introLive = false; S.intro = null; renderAttackHints(); bossSays("start"); setTimeout(startTutorial, 1200); }
  }
  function drawIntro() { // hazard bars + boss name slam while it arrives
    const I = S.intro; if (!I || !S.introLive) return;
    if (I.t < 3.4) {
      const off = Math.floor(I.t * 40) % 16;
      for (const y of [0, H - 8]) for (let x = -16; x < W + 16; x += 16) { g.fillStyle = "#ff4f5e"; g.beginPath(); g.moveTo(x + off, y); g.lineTo(x + off + 8, y); g.lineTo(x + off + 16, y + 8); g.lineTo(x + off + 8, y + 8); g.fill(); g.fillStyle = "#111"; }
      if (I.t > 1.1 && I.t < 1.68) {
        g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(0, 74, W, DEMO.on ? 26 : 36);
        g.font = "bold 15px Silkscreen, monospace"; g.textAlign = "center"; g.fillStyle = "#ff4f5e";
        g.fillText("WARNING: " + BN() + " INCOMING", W / 2 + (Math.random() < .1 ? rand(5) - 2 : 0), 92);
        if (!DEMO.on) { g.font = "bold 9px Silkscreen, monospace"; g.fillStyle = "#ffd43b"; g.fillText(PLANETS[RUN.planet].name + " · " + DF().name, W / 2, 104); }
        g.textAlign = "left";
      }
    }
  }


  /* ===================== GALAXY MAP: pick a planet and a difficulty ===================== */
  function openGalaxy() {
    $("lobby").hidden = true; if (S) S.mode = "title";
    let sel = Math.min(RUN.planet, CAMP.unlocked), d = RUN.diff;
    const paint = () => {
      card('<h2>GALAXY MAP</h2><p>Beat a planet to unlock the next one. Each planet fights under its own real constellation.</p>' +
        '<div class="gx">' + PLANETS.map((P, i) => {
          const locked = i > CAMP.unlocked, b = BOSSES.find((x) => x.id === P.boss), best = CAMP.best[P.id];
          return '<button class="gxP px' + (i === sel ? " on" : "") + (locked ? " locked" : "") + '" data-p="' + i + '"' + (locked ? ' aria-disabled="true"' : "") + ' style="--pc:' + (P.tint || "#b8b4c8") + '">' +
            '<i class="orb" aria-hidden="true"></i><b>' + P.name + '</b><small>' + (locked ? "Locked · beat " + PLANETS[i - 1].name : (window.SKY_DATA && SKY_DATA.CL[P.con] ? SKY_DATA.CL[P.con][2] : P.con) + " · " + b.name) + "</small>" +
            (best ? '<em class="medal">' + DIFFS[best].name + "</em>" : "") + "</button>";
        }).join("") + "</div>" +
        '<p class="gxBlurb">' + PLANETS[sel].blurb + "</p>" +
        '<div class="df">' + DIFF_ORDER.map((k) => '<button class="dfB px' + (k === d ? " on" : "") + (k === "perfect" ? " hot" : "") + '" data-d="' + k + '">' + DIFFS[k].name + "</button>").join("") + "</div>" +
        '<p class="small dfDesc">' + DIFFS[d].desc + "</p>" +
        '<div class="row"><button class="start px" id="gxGo">LAUNCH TO ' + PLANETS[sel].name + '</button><button class="btn2 px" id="gxBack">BACK</button></div>');
      $("ov").querySelectorAll("[data-p]").forEach((b) => (b.onclick = () => { const i = +b.dataset.p; if (i > CAMP.unlocked) { tone(160, .1, "square", .04); b.classList.add("shake"); setTimeout(() => b.classList.remove("shake"), 300); return; } sel = i; audio(); tone(500 + i * 90, .07, "square", .04); paint(); }));
      $("ov").querySelectorAll("[data-d]").forEach((b) => (b.onclick = () => { d = b.dataset.d; audio(); tone(d === "perfect" ? 220 : 660, .08, "square", .04); paint(); }));
      $("gxGo").onclick = () => { RUN.planet = sel; RUN.diff = d; CAMP.diff = d; saveCamp(); begin(); };
      $("gxBack").onclick = title;
    };
    paint();
  }
  function applyHangar() {
    $("bossLbl").textContent = PLANETS[RUN.planet].name + " · " + BN() + " · " + DF().name; $("bossNm2").textContent = BN(); $("droneLbl").textContent = "DRONE: " + curDrone().name;
  }
  function openHangar() {
    const pick = { ...HANGAR };
    const paint = () => {
      card("<h2>HANGAR</h2><p>Pick your drone. Its bonus attack hits harder, but the boss will notice if you lean on it. (Each planet has its own boss.)</p>" +
        '<h3 class="hgH">Your drone</h3><div class="hg hg3">' + DRONES.map((d) => '<button class="hgCard px' + (pick.drone === d.id ? " on" : "") + '" data-d="' + d.id + '" aria-pressed="' + (pick.drone === d.id) + '"><img src="' + preview(d.frames[0], 96, 72) + '" alt=""><b>' + d.name + '</b><small style="color:' + COL[d.perk] + '">' + d.perkText + "</small></button>").join("") + "</div>" +

        '<div class="row"><button class="start px" id="hgGo">SAVE &amp; CHOOSE PLANET</button><button class="btn2 px" id="hgBack">BACK</button></div>');
      $("ov").querySelectorAll("[data-d]").forEach((b) => (b.onclick = () => { pick.drone = b.dataset.d; audio(); tone(700, .06, "square", .04); paint(); }));
      $("ov").querySelectorAll("[data-b]").forEach((b) => (b.onclick = () => { pick.boss = b.dataset.b; audio(); tone(300, .1, "square", .05); paint(); }));
      const save = () => { HANGAR = pick; try { localStorage.setItem(HKEY, JSON.stringify(HANGAR)); } catch (e) {} applyHangar(); };
      $("hgGo").onclick = () => { save(); openGalaxy(); };
      $("hgBack").onclick = () => { save(); title(); };
    };
    paint();
  }

  // Keep the whole game (health bars, screen, controls) inside the window: measure everything except the screen
  // PHONE MODE: the arena fills the screen, arrows on one side, attacks on the other, health on the fighters
  const R = document.documentElement;
  const isPhone = () => (matchMedia("(pointer: coarse)").matches && Math.min(innerWidth, innerHeight) <= 620) || innerWidth <= 600 || (innerHeight <= 460 && innerWidth <= 1000);
  (function phoneBits() {
    const hud = document.querySelector(".hud"), pb = document.createElement("button");
    pb.className = "btn2 px hudBtn phOnly"; pb.id = "phPause"; pb.textContent = "\u275A\u275A PAUSE"; pb.setAttribute("aria-label", "Pause and loadout");
    pb.onclick = () => { if (S && S.mode === "play") phonePause(); };
    hud.insertBefore(pb, hud.querySelector("#musicBtn"));
    const tip = document.createElement("p"); tip.className = "phTip phOnly"; tip.textContent = "Tip: turn your phone sideways for a bigger arena.";
    document.querySelector(".left").appendChild(tip);
  })();
  // phones get a plain pause menu instead of the combo loadout
  function phonePause() {
    S.mode = "pause"; stopVoice(); beamHum(false); stopCharge();
    card('<h2>PAUSED</h2><p class="small">' + PLANETS[RUN.planet].name + " · " + BN() + " · " + DF().name + '</p><div class="row"><button class="start px" id="phRes">RESUME</button><button class="btn2 px" id="phRetry">RESTART</button><button class="btn2 px" id="phQuit">QUIT</button></div>');
    $("phRes").onclick = () => { $("ov").hidden = true; S.mode = "play"; lastT = performance.now(); if (S.beam > 0) beamHum(true); };
    $("phRetry").onclick = () => begin();
    $("phQuit").onclick = () => title();
  }
  setInterval(() => { R.classList.toggle("fighting", !!(S && /intro|play|pause|win|lose/.test(S.mode) && $("lobby").hidden)); }, 250);
  function fitScreen() {
    const ph = isPhone(), land = innerWidth > innerHeight;
    R.classList.toggle("phone", ph); R.classList.toggle("land", ph && land); R.classList.toggle("port", ph && !land);
    const scr = document.querySelector(".screen");
    if (ph) {
      const l = document.querySelector(".left"), hud = l.querySelector(".hud"), gap = 6;
      let w, h;
      if (land) { w = l.clientWidth - $("up").parentNode.offsetWidth - document.querySelector(".attacks").offsetWidth - gap * 2; h = l.clientHeight - hud.offsetHeight - gap; }
      else { w = l.clientWidth; h = Math.max(120, l.clientHeight - hud.offsetHeight - 210); }
      scr.style.width = Math.floor(Math.max(160, Math.min(w, h * 16 / 9))) + "px";
      return;
    }
    scr.style.width = "";
    const l = document.querySelector(".left"), hud = l.querySelector(".hud"), deck = l.querySelector(".deck");
    const used = hud.offsetHeight + deck.offsetHeight + 24 + 22 + 16;
    document.documentElement.style.setProperty("--chrome", used + "px");
  }
  addEventListener("resize", fitScreen); addEventListener("orientationchange", () => setTimeout(fitScreen, 250));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitScreen);
  setTimeout(fitScreen, 0);

  // Day / night mode (N key). Remembered on this device.
  function setDay(on) {
    DAY = on;
    document.documentElement.classList.toggle("day", on);
    $("dayBtn").textContent = on ? "NIGHT MODE" : "DAY MODE";
    $("dayBtn").setAttribute("aria-pressed", String(on));
    try { localStorage.setItem("overclock.day", on ? "1" : "0"); } catch (e) {}
  }
  $("dayBtn").onclick = () => setDay(!DAY);
  if ($("setBtn")) $("setBtn").onclick = () => { audio(); openSettings(); };
  if ($("lbSettings")) $("lbSettings").onclick = () => { audio(); openSettings(); };
  if ($("musicBtn")) { $("musicBtn").onclick = () => { audio(); setMusic(!MUSIC.on); }; setMusic(MUSIC.on); }
  const fsBtn = $("fsBtn");
  if (fsBtn) { if (!document.documentElement.requestFullscreen) fsBtn.hidden = true;
    fsBtn.onclick = () => { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch (e) {} };
    document.addEventListener("fullscreenchange", () => { fsBtn.textContent = document.fullscreenElement ? "EXIT FULL" : "FULL SCREEN"; setTimeout(fitScreen, 60); }); }
  setDay(DAY);

  // Hide or show the brain panel (B key). Remembered on this device.
  function setBrain(show) {
    $("wrap").classList.toggle("noBrain", !show);
    $("brainBtn").textContent = show ? "HIDE BRAIN" : "SHOW BRAIN";
    $("brainBtn").setAttribute("aria-pressed", String(show));
    try { localStorage.setItem("overclock.brain", show ? "1" : "0"); } catch (e) {}
    setTimeout(fitScreen, 0);
  }
  let brainShown = true;
  try { brainShown = localStorage.getItem("overclock.brain") !== "0"; } catch (e) {}
  $("brainBtn").onclick = () => { brainShown = !brainShown; setBrain(brainShown); };
  setBrain(brainShown);
  function endStats() {
    const B = S.brain, tot = B.f.L + B.f.M + B.f.E || 1;
    const fav = ["L", "M", "E"].sort((a, b) => B.f[b] - B.f[a])[0];
    return '<div class="statsEnd"><div>Boss guessed right<b>' + (B.guesses ? Math.round(B.right / B.guesses * 100) : 0) + '%</b></div><div>Your favorite<b>' + NAMES[fav] + '</b></div><div>Combos landed<b>' + S.combosLanded + "</b></div></div>";
  }
  // Real-world angle: attackers profile habits the same way HEX-9 does.
  function threatReport() {
    const B = S.brain, acc = B.guesses ? Math.round((B.right / B.guesses) * 100) : 0;
    const verdict = acc >= 60 ? "Very predictable" : acc >= 40 ? "Somewhat predictable" : "Hard to read";
    return '<div class="report"><h3>Threat report: how predictable are you?</h3>' +
      '<div class="gauge"><i style="width:' + acc + '%"></i></div>' +
      "<p><b>" + verdict + ".</b> " + BN() + " guessed your next attack " + acc + "% of the time.</p>" +
      "<p>Real attackers do this too. Password-guessing tools try the patterns people use most first, like a name plus a year, so habits make you easy to crack.</p>" +
      "<p>" + BN() + "'s minions work like a <b>botnet</b>: lots of small hijacked devices attacking together. Real botnets are built from cameras, routers and PCs that never got updated.</p>" +
      "<ul><li>Use a password manager so every password is random and different.</li><li>Turn on two-step login, so a guessed password is not enough.</li><li>Install updates on your devices so they can't be recruited into a botnet.</li></ul>" +
      (S.shieldUses ? "<p>Your shield blocked " + S.shieldBlocks + " attacks, but " + BN() + " learned to wait for it to drop. Real defenses work the same way: a firewall helps, but attackers look for the gaps, so you need more than one layer.</p>" : "") + "</div>";
  }
  // Four endings, picked by how the fight finished
  const ENDINGS = {
    deleted: { title: "TOTAL DELETION", dur: 4.2, card: "You took {boss} apart with health to spare. It never found a pattern it could use." },
    clutch: { title: "CLUTCH!", dur: 4.2, card: "Under half health and you still finished {boss}. Barely. Beautifully." },
    owned: { title: "SYSTEM OWNED", dur: 4.2, card: "{boss} read you like an open book and barely got scratched. Change it up next time." },
    close: { title: "SO CLOSE...", dur: 4.2, card: "{boss} was hanging on by a wire. One more good pattern break and it was yours." },
  };
  function endButtons(primary) { return '<div class="row"><button class="start px" id="go">' + primary + '</button><button class="btn2 px" id="lb">LOBBY</button></div>'; }
  function startEnding(kind) {
    setTimeout(renderAttackHints, 0); $("coach").classList.remove("on");
    const E = ENDINGS[kind];
    S.ending = { kind, t: 0, dur: E.dur, pieces: [], rockets: [], booms: 0, shattered: false, rain: Array.from({ length: 40 }, (_, i) => ({ x: i * 8, y: -rand(180), v: 60 + rand(90) })), droneY: S.laneY, droneVy: -40, spin: 0 };
    S.shake = 12; S.hurtT = 0;
    banner(E.title);
    setTimeout(() => {
      const won = kind === "deleted" || kind === "clutch", P = PLANETS[RUN.planet], last = RUN.planet === PLANETS.length - 1;
      let extra = "";
      if (won) {
        const bi = DIFF_ORDER.indexOf(CAMP.best[P.id] || ""); if (DIFF_ORDER.indexOf(RUN.diff) > bi) CAMP.best[P.id] = RUN.diff;
        if (!last && CAMP.unlocked <= RUN.planet) { CAMP.unlocked = RUN.planet + 1; extra = '<p class="unlock">NEW PLANET UNLOCKED: <b>' + PLANETS[RUN.planet + 1].name + "</b></p>"; }
        else if (last) extra = '<p class="unlock"><b>GALAXY CLEARED</b> on ' + DF().name + ". Try a harder difficulty.</p>";
        saveCamp();
      }
      const next = won && !last;
      card("<h2>" + E.title + "</h2><p>" + E.card.replace("{boss}", BN()) + "</p>" + extra + endStats() +
        '<div class="row"><button class="start px" id="go">' + (next ? "NEXT PLANET" : won ? "PLAY AGAIN" : "RETRY") + '</button><button class="btn2 px" id="gx">GALAXY MAP</button><button class="btn2 px" id="lb">LOBBY</button></div>');
      $("go").onclick = () => { if (next) RUN.planet++; begin(); }; $("gx").onclick = openGalaxy; $("lb").onclick = title;
    }, E.dur * 1000);
  }
  // tell the station brain (ZERO) how the fight went
  function remember(won, kind) {
    try {
      if (DEMO.on || !window.SSZ_MEM) return;
      const st = stats(won ? "win" : "lose"), P = PLANETS[RUN.planet];
      SSZ_MEM.log("overclock", "fight", { won, planet: P.name, boss: BN(), diff: DF().name, fav: st.favoriteAttack, favPct: st.favoritePercent, bossAcc: st.bossAccuracy, dodge: st.favoriteDodge, you: Math.round(S.you) },
        (won ? (kind === "clutch" ? "barely beat " : "crushed ") : (kind === "owned" ? "got owned by " : "narrowly lost to ")) + BN() + " on " + P.name + " (" + DF().name + "), leaning on " + st.favoriteAttack + " " + st.favoritePercent + "% of the time; the boss read them " + st.bossAccuracy + "% right");
    } catch (e) {}
  }
  function win() {
    beamHum(false); stopCharge();
    if (S.mode !== "play") return;
    S.mode = "win"; renderBars(); S.warn = []; S.beams = []; S.minions.forEach((m) => (m.hp = 0));
    const kind = S.you >= 50 ? "deleted" : "clutch";
    if (kind === "deleted") { tune([523, 659, 784, 1047, 1319, 1568], 110); speak("Target deleted. Not a scratch on me.", "PILOT"); }
    else { tune([392, 494, 587, 784], 220); speak("That was way too close. But it's done.", "PILOT"); }
    remember(true, kind); startEnding(kind);
  }
  function lose() {
    beamHum(false); stopCharge();
    if (S.mode !== "play") return;
    S.mode = "lose"; renderBars(); S.warn = [];
    const kind = S.boss / MAXB >= .5 ? "owned" : "close";
    if (kind === "owned") { tune([330, 262, 196, 147, 110], 160); { const st = stats("lose"); bossSays("lose", st.favoritePercent > 0 ? fillLine("{pct}% {fav}. That's not a strategy. That's a habit.", st) : "I barely had to try."); } }
    else { tune([392, 330, 294, 262], 200); bossSays("lose", "That was too close. I need repairs."); }
    burst(DX + 8, S.laneY, PAL.r, 40); burst(DX + 8, S.laneY, "#ffd43b", 30);
    remember(false, kind); startEnding(kind);
  }

  function updateEnding(dt) {
    const E = S.ending; if (!E) return;
    const slow = E.kind === "clutch" && E.t < 1.4 ? .3 : 1; // bullet time
    dt *= slow; E.t += dt; S.t += dt;
    S.shake = Math.max(0, S.shake - dt * 20);
    S.parts.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; p.l -= dt; }); S.parts = S.parts.filter((p) => p.l > 0);
    if (E.kind === "deleted") {
      if (E.t < 2 && E.t > E.booms * .12) { E.booms++; burst(BX + rand(96), BY + rand(100), pick(["#ffd43b", "#ff9a3c", "#ffffff", "#ff4f5e"]), 22); tone(60 + rand(80), .18, "sawtooth", .07); S.shake = 8; }
      if (E.t >= 2 && !E.shattered) { E.shattered = true; shatterBoss(); tone(50, .8, "sawtooth", .1); S.shake = 16; }
      if (E.t > 2.2 && Math.random() < .08) E.rockets.push({ x: 40 + rand(240), y: 150, vy: -150 - rand(60), fuse: .5 + Math.random() * .4, c: pick(["#ff7ad9", "#6fe3ff", "#ffd43b", "#63e08b", "#ff9a3c"]) });
    }
    if (E.kind === "clutch") {
      if (E.t > 1.4 && Math.random() < .5) S.parts.push({ x: BX + 20 + rand(60), y: BY + rand(90), vx: (Math.random() - .5) * 80, vy: -30 - rand(60), l: .4, c: pick(["#6fe3ff", "#ffffff", "#ffd43b"]) });
      if (Math.random() < .3) S.parts.push({ x: DX + 2, y: S.laneY + 2, vx: -20 - rand(20), vy: -10 - rand(15), l: .8, c: pick(["#5d6274", "#7f8598", "#3a3f55"]) }); // drone smoke
    }
    if (E.kind === "owned") {
      E.droneVy += 160 * dt; E.droneY = Math.min(146, E.droneY + E.droneVy * dt); E.spin += dt * 9;
      if (Math.random() < .5) S.parts.push({ x: DX + 8, y: E.droneY, vx: -20, vy: -20, l: .7, c: "#5d6274" });
      E.rain.forEach((r) => { r.y += r.v * dt; if (r.y > 190) r.y = -rand(60); });
    }
    if (E.kind === "close") {
      if (Math.random() < .6) S.parts.push({ x: BX + 10 + rand(80), y: BY + 10 + rand(90), vx: (Math.random() - .5) * 120, vy: -40 - rand(60), l: .35, c: pick(["#ffd43b", "#ffffff", "#ff9a3c"]) });
    }
    E.pieces.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 220 * dt; if (p.y > 150) { p.y = 150; p.vy *= -.35; p.vx *= .7; } });
    E.rockets = E.rockets.filter((r) => {
      r.y += r.vy * dt; r.fuse -= dt;
      if (Math.random() < .6) S.parts.push({ x: r.x, y: r.y + 2, vx: 0, vy: 20, l: .25, c: "#ffd43b" });
      if (r.fuse <= 0) { for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; S.parts.push({ x: r.x, y: r.y, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70, l: .9, c: r.c }); } tone(900 + rand(500), .12, "square", .04); return false; }
      return true;
    });
  }
  function shatterBoss() { // break the boss sprite into flying pixels
    const img = curBoss().img, c = img.getContext ? img : null, x = (c || img).getContext("2d"), d = x.getImageData(0, 0, img.width, img.height).data;
    for (let y = 0; y < img.height; y++) for (let xx = 0; xx < img.width; xx++) {
      const o = (y * img.width + xx) * 4; if (d[o + 3] < 128) continue;
      const px = BX + xx * BS, py = BY + y * BS, ang = Math.atan2(py - (BY + 50), px - (BX + 48));
      S.ending.pieces.push({ x: px, y: py, vx: Math.cos(ang) * (60 + rand(140)) + (Math.random() - .5) * 60, vy: Math.sin(ang) * (60 + rand(140)) - 80, c: "rgb(" + d[o] + "," + d[o + 1] + "," + d[o + 2] + ")" });
    }
  }
  function drawEnding() {
    const E = S.ending; if (!E) return;
    if (E.kind === "deleted") {
      if (E.t < .25) { g.globalAlpha = 1 - E.t / .25; g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
      E.pieces.forEach((p) => { g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), BS, BS); });
      E.rockets.forEach((r) => { g.fillStyle = "#ffffff"; g.fillRect(Math.round(r.x), Math.round(r.y), 2, 4); });
    }
    if (E.kind === "clutch" && E.t < 1.4) { // heartbeat vignette in bullet time
      const a = .25 + .2 * Math.sin(E.t * 18);
      g.fillStyle = "rgba(255,40,60," + a.toFixed(2) + ")"; g.fillRect(0, 0, W, 8); g.fillRect(0, H - 8, W, 8); g.fillRect(0, 0, 8, H); g.fillRect(W - 8, 0, 8, H);
    }
    if (E.kind === "owned") {
      g.font = "8px monospace"; g.fillStyle = "#3dff7a";
      E.rain.forEach((r, i) => { for (let k = 0; k < 6; k++) { g.globalAlpha = .8 - k * .13; g.fillText((i * 7 + k + Math.floor(S.t * 8)) % 2 ? "1" : "0", r.x, r.y - k * 9); } });
      g.globalAlpha = 1;
      if (Math.random() < .7) for (let k = 0; k < 4; k++) { const y = rand(H), h = 2 + rand(8); g.drawImage(cv, 0, y, W, h, (Math.random() - .5) * 18, y, W, h); }
      if (Math.random() < .3) { g.globalAlpha = .25; g.fillStyle = pick(["#ff0040", "#00ffd0"]); g.fillRect(0, rand(H), W, 2 + rand(6)); g.globalAlpha = 1; }
    }
  }


  /* ===================== DEMO MODE: adaptive defense, for judges =====================
     A scripted HACKER bot attacks a server. SENTINEL (the same learning model as the boss) reads the hacker's habits
     and adapts its defenses live. Wording rule: SENTINEL only blocks, traps and deceives. It never attacks back.
     Nothing here runs unless DEMO.on is true, so the normal game is unchanged. */
  const HONEYPOT_ON = !/[?&]honeypot=0/.test(location.search); // flag: add ?honeypot=0 to the address to turn the honeypot off
  const DEMO_LEN = 75, DEMO_MAX = 95, HP_X = 128, HP_CONF = .75, HP_SHOTS = 4;
  const DEMO_NAMES = { L: "BRUTE FORCE", M: "SQL INJECTION", E: "PHISHING" };
  const DEMO_LOADOUT = [{ name: "CRED STUFFING", seq: "LLM" }, { name: "RECON CHAIN", seq: "ELM" }, { name: "SPRAY", seq: "LEM" }];
  const ATTACK_INFO = {
    L: "<b>Brute force</b> = guessing passwords again and again.",
    M: "<b>SQL injection</b> = sneaking commands into a login box.",
    E: "<b>Phishing</b> = a fake message that tricks you into giving a password.",
    D: "<b>DDoS</b> = flooding the server with junk. SENTINEL <b>rate-limits</b> it.",
    C: "Three attacks in a row. SENTINEL remembers the combo.",
  };
  const DEFENSE_INFO = {
    pre: "SENTINEL <b>guessed the next attack</b> and blocked it first.",
    rule: "Seen this combo before, so SENTINEL <b>added a firewall rule</b>.",
    rate: "", mfa: "",
    honey: "SENTINEL is sure now, so it sends the hacker to a <b>fake server</b>.",
    breach: "",
  };
  const DLABEL = { pre: "BLOCKED", rule: "FIREWALL RULE", rate: "RATE LIMITING", mfa: "MFA LOCKDOWN", honey: "HONEYPOT", breach: "GOT THROUGH", take: "YOU" };
  const DCOL = { pre: "#ffd43b", rule: "#ff7ad9", rate: "#6fe3ff", mfa: "#63e08b", honey: "#ff9a3c", breach: "#ff4f5e" };
  const SENTINEL_LINES = {
    start: ["Monitoring traffic. Learning what this attacker does.", "New connection. Building a profile."],
    phase2: ["Pattern forming. I now predict from the last request."],
    phase3: ["Attack chains identified. I now predict from the last two moves."],
    pre: ["Pattern detected: {a}, then {b}.", "Predicted. Blocked before it landed.", "Same sequence again. Blocked."],
    rule: ["Signature logged. That won't work again.", "Known chain. Firewall rule added."],
    honey: ["Confidence above seventy-five percent. Decoy server deployed.", "Redirecting the attacker to a honeypot. Observing."],
    rate: ["Traffic spike. Rate limiting engaged."],
    mfa: ["Second factor required. Lockdown active."],
    ddos: ["Flood detected. Filtering it out."],
    take: ["A new operator. Resetting confidence. Learning you."],
  };
  const dfmt = (sec) => Math.floor(sec / 60) + ":" + String(Math.floor(sec % 60)).padStart(2, "0");
  // the scripted hacker: varied at first, then it falls into a habit (BRUTE FORCE -> SQL INJECTION)
  function demoScript() {
    const ev = [], at = (t, a) => ev.push({ t, a });
    "LEMMLELMEEML".split("").forEach((m, i) => at(1 + i * .75, m));
    at(3.4, "up"); at(6.6, "dn"); at(8.9, "dn");
    at(11, "c0");
    const habit = (from, to, combos, moves) => { let i = 0; for (let t = from; t < to; t += .7, i++) { if (combos.some((c) => Math.abs(c - t) < .5) || moves.some((c) => Math.abs(c - t) < .2)) continue; at(t, i % 11 === 10 ? "E" : i % 2 ? "M" : "L"); } combos.forEach((c) => at(c, "c0")); };
    habit(13, 31, [20, 27], []);
    at(32, "ddos");
    habit(39.5, 57, [45, 52], []); at(42.2, "up"); at(49.3, "dn");
    at(58, "ddos");
    habit(65, 74.6, [70], []);
    return ev.sort((a, b) => a.t - b.t);
  }
  const demoPhase = () => (DEMO.t < 14 ? 1 : DEMO.t < 36 ? 2 : 3);
  function demoFresh() {
    Object.assign(DEMO, { on: true, auto: true, t: 0, i: 0, script: demoScript(), log: [], cnt: { pre: 0, rule: 0, rate: 0, mfa: 0, honey: 0, breach: 0 }, events: [], honey: null, honeyCd: 0, hshots: [],
      detectT: null, capQ: [], capT: 0, capShown: {}, sayT: 0, conf: 1 / 3, nextGuess: null, socT: 0, ended: false, tag: null, lastPreLog: -9, lastPreCap: -99, takenAt: null });
  }
  const DEMO_SAVE = {};
  function demoEnter() {
    if (DEMO_SAVE.saved) return;
    DEMO_SAVE.saved = true; DEMO_SAVE.names = { ...NAMES }; Object.assign(NAMES, DEMO_NAMES);
    DEMO_SAVE.loadout = LOADOUT; LOADOUT = DEMO_LOADOUT.map((c) => ({ ...c }));
    const w = $("wrap"); DEMO_SAVE.noBrain = w.classList.contains("noBrain"); w.classList.remove("noBrain"); w.classList.add("demo");
    DEMO_SAVE.txt = {}; [["aL", "b"], ["aM", "b"], ["aE", "b"], ["aM", "small"], ["aE", "small"]].forEach(([id, q]) => (DEMO_SAVE.txt[id + q] = $(id).querySelector(q).textContent));
    $("aL").querySelector("b").textContent = "BRUTE FORCE"; $("aM").querySelector("b").textContent = "SQL INJECT"; $("aE").querySelector("b").textContent = "PHISHING";
    $("aM").querySelector("small").textContent = "key 2 / K"; $("aE").querySelector("small").textContent = "key 3 / L";
    $("droneLbl").textContent = "HACKER"; $("bossLbl").textContent = "SERVER · SENTINEL";
    setTimeout(fitScreen, 0);
  }
  function demoExit() {
    if (!DEMO_SAVE.saved) return;
    DEMO.on = false; DEMO_SAVE.saved = false; stopVoice(); beamHum(false);
    Object.assign(NAMES, DEMO_SAVE.names); LOADOUT = DEMO_SAVE.loadout;
    const w = $("wrap"); w.classList.remove("demo"); w.classList.toggle("noBrain", DEMO_SAVE.noBrain);
    for (const k in DEMO_SAVE.txt) { const id = k.slice(0, 2), q = k.slice(2); $(id).querySelector(q).textContent = DEMO_SAVE.txt[k]; }
    $("demoCap").classList.remove("on"); applyHangar(); setTimeout(fitScreen, 0);
  }
  function demoStart() {
    audio(); stopVoice(); $("ov").hidden = true; $("lobby").hidden = true;
    demoEnter(); demoFresh(); reset(); DEMO.on = true;
    S.mode = "play"; S.bossT = 999; S.summonT = 1e9;
    $("phase").textContent = "PHASE 1"; renderCombos(); renderAttackHints(); renderLaserBtn(); demoSoc(); demoMode();
    $("socLog").innerHTML = "";
    banner("SIMULATION STARTED");
    demoCap("A <b>hacker bot</b> attacks. <b>SENTINEL</b>, the AI guard, learns its habits. Watch the % go up.", 5200, true);
    setTimeout(() => { if (DEMO.on && !DEMO.ended) demoSay("start"); }, 900);
  }
  function demoMode() {
    $("demoTag").textContent = (DEMO.auto ? "DEMO · AUTOPLAY" : "DEMO · YOU ARE THE HACKER") + " · " + dfmt(DEMO.t);
    $("socMode").textContent = DEMO.auto ? "A bot is hacking. Press TAKE CONTROL to be the hacker." : "You are the hacker. Try to be unpredictable!";
    $("demoTake").hidden = !DEMO.auto; $("socTake").hidden = !DEMO.auto;
  }
  function demoTake() {
    if (!DEMO.on || !DEMO.auto || DEMO.ended) return;
    DEMO.auto = false; DEMO.takenAt = DEMO.t; stopCharge(); demoMode();
    demoLog("take", "A judge took control");
    demoCap("You're the hacker! Press <b>1 2 3</b> to attack. Mix it up so SENTINEL can't guess.", 5000, true);
    demoSay("take", true);
  }
  // translate the game's banners into security language
  function demoText(t) {
    const s = String(t);
    if (!/^(SIMULATION STARTED|HONEYPOT DEPLOYED|MEGA BEAM!)$/.test(s)) return "";
    if (/^WALL SHIFTED|^WALL NOW BLOCKS/.test(s)) return "PRE-EMPTIVE BLOCK READY";
    if (s === "WALL DOWN") return "FIREWALL BREACHED";
    if (s === "WALL REBUILT") return "MFA LOCKDOWN";
    if (/MIRROR WALL/.test(s)) return "RATE LIMITING: FLOOD THROTTLED";
    if (/^ADAPTED/.test(s)) return "FIREWALL RULE ADDED";
    if (/IS READING YOUR COMBO/.test(s)) return "KNOWN ATTACK CHAIN";
    if (s === "MINION RUSH!" || /SUMMONS MINIONS/.test(s)) return "RATE LIMITING ONLINE";
    if (s === "MEGA BEAM!") return "DDoS FLOOD!";
    if (/^BEAM:/.test(s)) return "FLOOD FILTERED";
    if (/SELF-REPAIRING/.test(s)) return "SERVER AUTO-PATCHING";
    if (/COMBO HIT A MINION/.test(s)) return "CHAIN RATE-LIMITED";
    if (/CRACKED THE WALL|HIT THE WALL/.test(s)) return "CHAIN HIT THE FIREWALL";
    if (/! \+\d+$/.test(s)) return "CHAIN GOT THROUGH";
    if (/^SHIELD|COMBO RECHARGING/.test(s)) return "";
    if (/!$/.test(s) && LOADOUT.some((c) => s === c.name + "!")) return "ATTACK CHAIN: " + s.slice(0, -1);
    return s;
  }
  function demoSay(kind, force) {
    const bank = SENTINEL_LINES[{ phase2: "phase2", phase3: "phase3", adapted: "rule", start: "start" }[kind] || kind];
    if (!bank || DEMO.ended) return;
    const now = Date.now(); if (!force && now - DEMO.sayT < 11000) return; DEMO.sayT = now;
    const h = S.brain.hist, a = NAMES[h[h.length - 2]] || NAMES.L, b = NAMES[h[h.length - 1]] || NAMES.M;
    const line = pick(bank).replace("{a}", a.toLowerCase()).replace("{b}", b.toLowerCase());
    taunt(line); speak(line, "CONTROL");
  }
  // captions that explain the attack and the defense while it happens
  function demoCap(html, ms, front) {
    if (front) DEMO.capQ.unshift({ html, ms: ms || 4200 }); else if (DEMO.capQ.length < 3) DEMO.capQ.push({ html, ms: ms || 4200 });
    if (front) DEMO.capT = 0;
  }
  function demoExplain(key, info) { if (!info || DEMO.capShown[key]) return; DEMO.capShown[key] = 1; demoCap(info); }
  function demoLog(kind, text) {
    DEMO.log.unshift({ t: DEMO.t, kind, text }); if (DEMO.log.length > 5) DEMO.log.pop();
    $("socLog").innerHTML = DEMO.log.map((e) => '<li><span class="lt">' + dfmt(e.t) + '</span><span class="lk" style="color:' + (DCOL[e.kind] || "#cfcbe6") + '">' + esc(DLABEL[e.kind] || "NOTE") + "</span><span class=\"lx\">" + esc(e.text) + "</span></li>").join("");
  }
  function demoTag(kind, txt) { DEMO.tag = { kind, txt: txt || DLABEL[kind], t: 1.3 }; }
  function demoEvent(kind) {
    if (!DEMO.on || DEMO.ended) return;
    if (kind === "mfa") { DEMO.cnt.mfa++; demoTag("mfa"); }
    if (kind === "ddos") { DEMO.cnt.rate++; demoTag("rate", "RATE LIMITING"); demoLog("rate", "DDoS flood slowed down"); demoCap(ATTACK_INFO.D, 4200, true); demoSay("ddos", true); }
  }
  function demoHit(m, matched, wallUp, c) {
    if (DEMO.ended) return;
    const blocked = wallUp, h = S.brain.hist;
    DEMO.events.push({ t: DEMO.t, b: blocked });
    demoExplain("a" + m, ATTACK_INFO[m]);
    if (wallUp && matched && !c) {
      DEMO.cnt.pre++; demoTag("pre", "PRE-EMPTIVE BLOCK");
      if (DEMO.t - DEMO.lastPreLog > 4) { DEMO.lastPreLog = DEMO.t; demoLog("pre", "Guessed " + NAMES[m].toLowerCase() + ", blocked it"); }
      if (!DEMO.capShown.pre && S.phase >= 2) { DEMO.capShown.pre = 1; demoCap(DEFENSE_INFO.pre); }
      if (S.phase >= 2) demoSay("pre");
    } else if (!wallUp) {
      DEMO.cnt.breach++; demoTag("breach", "GOT THROUGH");
      if (DEMO.t - (DEMO.lastBrLog || -9) > 4) { DEMO.lastBrLog = DEMO.t; demoLog("breach", NAMES[m].toLowerCase() + " got through"); }
    }
    // in the demo the defense re-tunes after every request (the game itself does this on a cooldown)
    if (S.shield && S.phase >= 2) { const p = predict(), top = ["L", "M", "E"].sort((x, y) => p[y] - p[x])[0]; if (top !== S.shield && p[top] >= .5) { S.shield = top; S.bossShieldFlash = .45; renderAttackHints(); } }
  }
  function demoCombo(c) {
    if (DEMO.ended) return;
    if (c.adapt) { DEMO.cnt.rule++; demoTag("rule", "FIREWALL RULE ADDED"); demoLog("rule", "Combo blocked by a new rule"); if (!DEMO.capShown.rule) { DEMO.capShown.rule = 1; demoCap(DEFENSE_INFO.rule, 4200, true); } demoSay("rule"); }
  }
  function demoRateStop(s) { if (DEMO.ended) return; DEMO.cnt.rate++; DEMO.events.push({ t: DEMO.t, b: true }); pop(s.x, s.y - 8, "DROPPED", "#6fe3ff"); }
  function demoThrottle(mn) { mn.crashed = true; DEMO.cnt.rate++; burst(DX + 14, mn.y, "#6fe3ff", 12); pop(DX + 20, mn.y - 12, "THROTTLED", "#6fe3ff"); tone(500, .08, "triangle", .04); }
  // honeypot: once SENTINEL is confident, the hacker's next few attacks hit a decoy server
  function demoDivert(shot) {
    const hp = DEMO.honey; if (!hp || hp.left <= 0 || DEMO.ended) return false;
    hp.left--; shot.vx *= .8; DEMO.hshots.push(shot); demoExplain("a" + shot.m, ATTACK_INFO[shot.m]); return true;
  }
  function demoHoneyDeploy() {
    DEMO.honey = { left: HP_SHOTS, y: S.laneY, t: 0, out: 0 }; DEMO.honeyCd = 16;
    banner("HONEYPOT DEPLOYED"); demoTag("honey", "HONEYPOT DEPLOYED"); tune([392, 523, 659], 90);
    demoLog("honey", "Fake server set up");
    if (!DEMO.capShown.honey) { DEMO.capShown.honey = 1; demoCap(DEFENSE_INFO.honey, 5200, true); } demoSay("honey", true);
  }
  function demoTick(dt) {
    if (DEMO.ended) return;
    DEMO.t += dt;
    const np = demoPhase(); if (np > S.phase) phaseUp(np);
    // the bot follows its script (paused while a judge is in control)
    while (DEMO.i < DEMO.script.length && DEMO.script[DEMO.i].t <= DEMO.t) {
      const e = DEMO.script[DEMO.i++]; if (!DEMO.auto) continue;
      if ("LME".includes(e.a)) { if (!S.charging && S.beam <= 0) { S.cd = 0; fire(e.a); } }
      else if (e.a === "up") move(-1); else if (e.a === "dn") move(1);
      else if (e.a === "c0") { if (!S.charging && S.beam <= 0) { S.comboCd = 0; S.queue.length = 0; useCombo(0); } }
      else if (e.a === "ddos") startCharge();
    }
    // confidence + honeypot
    if ((DEMO.socT -= dt) <= 0) {
      // confidence = how sure its most trusted predictor is (the one that has been reading this attacker best)
      DEMO.socT = .25; const d = expertDists(), bk = bestExpert(), dd = d[bk] && d[bk].n >= 2 ? d[bk] : predict(), top = ["L", "M", "E"].sort((x, y) => dd[y] - dd[x])[0];
      DEMO.conf = S.brain.hist.length >= 3 ? dd[top] : 1 / 3; DEMO.nextGuess = top; DEMO.bestName = EXPERTS[bk].name;
      if (DEMO.detectT === null && S.phase >= 2 && DEMO.conf >= .7) { DEMO.detectT = DEMO.t; demoLog("pre", "Found the habit"); }
      demoSoc(); demoMode();
    }
    if (DEMO.honeyCd > 0) DEMO.honeyCd -= dt;
    if (HONEYPOT_ON && !DEMO.honey && DEMO.honeyCd <= 0 && S.phase >= 2 && DEMO.conf >= HP_CONF && S.beam <= 0 && !S.charging) demoHoneyDeploy();
    const hp = DEMO.honey;
    if (hp) {
      hp.t += dt; hp.y += (S.laneY - hp.y) * Math.min(1, dt * 6);
      if (hp.left <= 0 && !DEMO.hshots.length) { hp.out += dt; if (hp.out > .8) DEMO.honey = null; }
    }
    DEMO.hshots = DEMO.hshots.filter((s) => {
      s.x += s.vx * dt; if (s.m === "E") s.r += dt * 18; if (hp) s.y += ((hp ? hp.y : s.y) - s.y) * Math.min(1, dt * 8);
      if (S.frame % 2 === 0) S.parts.push({ x: s.x - 4, y: s.y + rand(3) - 1, vx: -20, vy: 0, l: .2, c: COL[s.m] });
      if (s.x < HP_X - 8) return true;
      DEMO.cnt.honey++; DEMO.events.push({ t: DEMO.t, b: true }); learn(s.m); // the decoy also feeds SENTINEL more data
      burst(HP_X, s.y, "#ff9a3c", 14); pop(HP_X + 26, s.y - 2, "TRAPPED", "#ff9a3c"); tone(1100, .08, "square", .04);
      if (DEMO.cnt.honey === 1) demoLog("honey", "Hacker is hitting the fake server");
      return false;
    });
    if (DEMO.tag) DEMO.tag.t -= dt;
    // captions
    if ((DEMO.capT -= dt) <= 0 && DEMO.capQ.length) { const c = DEMO.capQ.shift(); const el = $("demoCap"); el.innerHTML = c.html; el.classList.remove("on"); void el.offsetWidth; el.classList.add("on"); DEMO.capT = c.ms / 1000; clearTimeout(demoCap.t); demoCap.t = setTimeout(() => el.classList.remove("on"), c.ms); }
    if (DEMO.t >= (DEMO.auto ? DEMO_LEN : DEMO_MAX)) demoEnd();
  }
  function demoPattern(plain) {
    const c1 = S.brain.c1; let best = null, bn = 0;
    for (const a in c1) for (const b of ["L", "M", "E"]) if ((c1[a][b] || 0) > bn) { bn = c1[a][b]; best = [a, b]; }
    if (!best || bn < 2.5) return plain ? "none yet" : "still watching...";
    return plain ? NAMES[best[0]] + " → " + NAMES[best[1]] : '<b style="color:' + COL[best[0]] + '">' + NAMES[best[0]] + '</b> <span class="ar">then</span> <b style="color:' + COL[best[1]] + '">' + NAMES[best[1]] + "</b>";
  }
  function demoSoc() {
    const pct = Math.round(DEMO.conf * 100); $("socPct").textContent = pct + "%"; $("socBar").style.width = pct + "%";
    $("socBar").classList.toggle("hot", DEMO.conf >= HP_CONF);
    $("socNext").innerHTML = S.brain.hist.length >= 3 ? '<b style="color:' + COL[DEMO.nextGuess] + '">' + NAMES[DEMO.nextGuess] + "</b>" : "still watching...";
    $("socPat").innerHTML = demoPattern();
    const recent = DEMO.events.filter((e) => e.t > DEMO.t - 15);
    $("socBlk").textContent = recent.length ? Math.round(recent.filter((e) => e.b).length / recent.length * 100) + "%" : "–";
  }
  function demoDraw() {
    // labels so a judge knows who is who
    g.font = "bold 8px Silkscreen, monospace"; g.textAlign = "center";
    const lab = (txt, x, y, c) => { g.fillStyle = "#000"; g.fillText(txt, x + 1, y + 1); g.fillStyle = c; g.fillText(txt, x, y); };
    lab(DEMO.auto ? "HACKER (BOT)" : "HACKER (YOU)", DX + 8, Math.round(S.laneY) - 13, "#ff7a6b");
    lab("SENTINEL", BX + 48, BY - 3, "#63e08b");
    // honeypot: a decoy server rack in the hacker's lane
    const hp = DEMO.honey;
    if (hp) {
      const a = hp.left <= 0 ? Math.max(0, 1 - hp.out / .8) : Math.min(1, hp.t / .3), x = HP_X - 9, y = Math.round(hp.y) - 13;
      g.globalAlpha = a;
      g.fillStyle = "#1b1830"; g.fillRect(x, y, 18, 26); g.fillStyle = "#ff9a3c"; g.fillRect(x, y, 18, 1); g.fillRect(x, y + 25, 18, 1); g.fillRect(x, y, 1, 26); g.fillRect(x + 17, y, 1, 26);
      for (let r = 0; r < 4; r++) { g.fillStyle = "#2c2850"; g.fillRect(x + 2, y + 3 + r * 6, 14, 4); g.fillStyle = (Math.floor(S.t * 6) + r) % 3 ? "#63e08b" : "#ff9a3c"; g.fillRect(x + 13, y + 4 + r * 6, 2, 2); }
      lab("DECOY", HP_X, y - 3, "#ff9a3c");
      g.fillStyle = "rgba(0,0,0,.7)"; g.fillRect(8, 56, 172, 13); g.fillStyle = "#ff9a3c"; g.fillRect(8, 68, 172, 1);
      lab("HACKER IS ATTACKING A HONEYPOT", 94, 66, Math.floor(S.t * 4) % 2 ? "#ff9a3c" : "#ffd43b");
      g.globalAlpha = 1;
    }
    DEMO.hshots.forEach((s) => {
      if (s.m === "L") { g.fillStyle = COL.L; g.fillRect(Math.round(s.x), s.y - 1, 14, 3); g.fillStyle = "#fff"; g.fillRect(Math.round(s.x) + 4, s.y, 10, 1); }
      else if (s.m === "M") g.drawImage(MISSILE, Math.round(s.x), s.y - 3, 14, 7);
      else { const r = Math.round(s.r); g.fillStyle = COL.E; for (let k = 0; k < 12; k++) { const q = k / 12 * Math.PI * 2; g.fillRect(Math.round(s.x + Math.cos(q) * r), Math.round(s.y + Math.sin(q) * r), 2, 2); } }
    });
    // the defense that just fired, written next to the firewall
    const tg = DEMO.tag;
    if (tg && tg.t > 0) {
      const a = Math.min(1, tg.t / .3), yy = 108 - Math.round((1.3 - tg.t) * 5), cx = 112;
      g.globalAlpha = a; g.font = "bold 10px Silkscreen, monospace"; const w = Math.round(g.measureText(tg.txt).width + 12);
      g.fillStyle = "rgba(0,0,0,.75)"; g.fillRect(cx - (w >> 1), yy - 9, w, 13);
      g.fillStyle = DCOL[tg.kind]; g.fillRect(cx - (w >> 1), yy + 3, w, 1);
      g.textAlign = "center"; g.fillStyle = DCOL[tg.kind]; g.fillText(tg.txt, cx, yy); g.globalAlpha = 1;
    }
    g.textAlign = "left";
  }
  function demoEnd() {
    if (DEMO.ended) return;
    DEMO.ended = true; S.mode = "demoEnd"; stopCharge(); beamHum(false); S.warn = []; S.beam = 0; $("demoCap").classList.remove("on");
    const rate = (a) => (a.length ? Math.round(a.filter((e) => e.b).length / a.length * 100) + "%" : "–");
    const early = DEMO.events.filter((e) => e.t < 15), late = DEMO.events.filter((e) => e.t >= DEMO.t - 30);
    tune([523, 659, 784], 120);
    setTimeout(() => {
      card("<h2>DEMO OVER</h2><p><b>Attackers are human. Humans have habits, and habits can be learned.</b></p>" +
        '<div class="statsEnd"><div>Blocked at the start<b>' + rate(early) + "</b></div><div>Blocked at the end<b>" + rate(late) + "</b></div><div>Habit found after<b>" + (DEMO.detectT === null ? "–" : Math.round(DEMO.detectT) + " s") + "</b></div></div>" +
        '<p class="small">SENTINEL only blocks, traps and tricks. It never attacks back. (One bot, one small model: real security uses many layers.)</p>' +
        '<div class="row"><button class="start px" id="dmReplay">REPLAY</button><button class="btn2 px" id="dmExit">EXIT DEMO</button></div>');
      $("dmReplay").onclick = demoStart; $("dmExit").onclick = () => { demoExit(); title(); };
    }, 700);
  }
  // any key or button a judge presses during autoplay hands them the controls
  addEventListener("keydown", (e) => {
    if (!DEMO.on || !DEMO.auto || !S || S.mode !== "play" || e.target.tagName === "INPUT") return;
    if (/^[123456jklzxcws]$/.test(e.key.toLowerCase()) || e.key === "ArrowUp" || e.key === "ArrowDown") demoTake();
  }, true);
  ["aL", "aM", "aE", "up", "down", "cb0", "cb1", "cb2"].forEach((id) => $(id).addEventListener("pointerdown", () => { if (DEMO.on && DEMO.auto && S.mode === "play") demoTake(); }, true));
  $("demoTake").onclick = demoTake; $("socTake").onclick = demoTake;
  $("socExit").onclick = () => { if (!DEMO.on) return; DEMO.ended = true; S.mode = "title"; demoExit(); title(); };
  $("lbDemo").onclick = demoStart;


  startPageSky();
  applyHangar(); reset(); S.mode = "title"; renderBrain();
  // test hook, only with ?debug in the address: jump straight to an ending
  if (location.search.includes("debug")) window.__oc = { win: (hp) => { S.you = hp; S.boss = 0; win(); }, lose: (pct) => { S.boss = MAXB * pct; S.you = 0; lose(); }, hurt: (n) => { S.boss -= n; afterDamage(); } };
  title();
  if (/[?&]demo\b/.test(location.search)) setTimeout(demoStart, 300);
  requestAnimationFrame(frame);
})();
