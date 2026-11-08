// Space Station Panic: game rules, shared by the browser (solo mode) and the server (two players).
// Original game design by our teammates; this file keeps their levels, scoring and the
// closed-loop flow: Mission Control transmits -> astronaut reads back -> control confirms -> panel unlocks.
// Pure logic: no timers, no network. Every action returns a list of events for the host to deliver.

export const COLORS = ["RED", "BLUE", "GREEN", "AMBER", "WHITE", "VIOLET"];
export const SYSTEMS = ["Reactor", "Life support", "Comms array", "Thrusters", "Nav computer", "Hull seals"];
export const ROLES = ["astronaut", "control"];
// time = seconds per repair task (0 = untimed); noise = chance a transmission loses a word to static
export const LEVELS = [
  { name: "System Initialization", sw: 3, len: 3, tasks: 1, time: 0, noise: 0 },
  { name: "Power Restoration", sw: 4, len: 4, tasks: 1, time: 50, noise: 0 },
  { name: "Oxygen Failure", sw: 5, len: 5, tasks: 1, time: 55, noise: 0.5 },
  { name: "System Overload", sw: 5, len: 4, tasks: 2, time: 45, noise: 0.4 },
  { name: "Final Countdown", sw: 6, len: 5, tasks: 3, time: 35, noise: 0.4 },
];

const rnd = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);

export function makeRoom(code) {
  return { code, p: { astronaut: null, control: null }, level: 0, ti: 0, status: "lobby", phase: "transmit", progress: 0, score: 0, endsAt: 0, st: null, task: null, tx: 0, result: null };
}

function startTimer(r, now) {
  const L = LEVELS[r.level];
  r.endsAt = L.time ? now + L.time * 1000 : 0;
}
function newTask(r, now) {
  const L = LEVELS[r.level], sw = shuffle(COLORS.slice(0, L.sw));
  r.task = { system: SYSTEMS[(r.level + r.ti) % SYSTEMS.length], sw, seq: shuffle(sw).slice(0, L.len) };
  r.progress = 0; r.phase = "transmit"; r.tx = 0;
  startTimer(r, now);
}
function begin(r, now) {
  r.ti = 0; r.result = null; r.status = "playing";
  r.st = { clicks: 0, ok: 0, mistakes: 0, retx: 0, to: 0, t0: now };
  newTask(r, now);
}

export function start(r, now) {
  if (!["lobby", "done"].includes(r.status)) return [];
  r.level = 0; r.score = 0; begin(r, now);
  return [{ type: "fx", data: "start" }];
}
export function next(r, now) {
  if (r.status !== "between") return [];
  r.level++; begin(r, now);
  return [{ type: "fx", data: "start" }];
}
// Mission Control reads out the sequence. Noise may replace one word with "static".
export function transmit(r) {
  if (r.status !== "playing" || r.phase === "act") return [];
  const words = r.task.seq.map((x) => x.toLowerCase());
  let noisy = false;
  if (Math.random() < LEVELS[r.level].noise) { words[rnd(words.length)] = "static"; noisy = true; }
  r.tx++; if (r.tx > 1) r.st.retx++;
  r.phase = "readback";
  return [{ type: "radio", data: { words, noisy, text: "Repeat after me. Press " + words.join(", then ") + "." } }];
}
export function readback(r, text) {
  if (r.status !== "playing" || r.phase !== "readback") return [];
  r.phase = "confirm";
  return [{ type: "chat", data: { role: "astronaut", kind: "readback", text: String(text || "").slice(0, 120) || "(read-back sent)" } }];
}
export function confirm(r) {
  if (r.status !== "playing" || r.phase !== "confirm") return [];
  r.phase = "act";
  return [{ type: "chat", data: { role: "control", kind: "confirm", text: "Confirmed. Execute." } }];
}
// Control heard a wrong read-back: back to transmit.
export function negative(r) {
  if (r.status !== "playing" || r.phase !== "confirm") return [];
  r.phase = "transmit";
  return [{ type: "chat", data: { role: "control", kind: "negative", text: "Negative. Stand by, I will say again." } }];
}
export function sayAgain(r) {
  if (r.status !== "playing" || r.phase === "act") return [];
  r.phase = "transmit";
  return [{ type: "chat", data: { role: "astronaut", kind: "sayagain", text: "Say again, I lost part of that." } }];
}
export function press(r, c, now) {
  if (r.status !== "playing" || r.phase !== "act" || !r.task.sw.includes(c)) return [];
  const st = r.st; st.clicks++;
  if (c !== r.task.seq[r.progress]) {
    st.mistakes++; r.score = Math.max(0, r.score - 25); r.progress = 0;
    return [{ type: "fx", data: "fail" }];
  }
  st.ok++; r.progress++;
  if (r.progress < r.task.seq.length) return [{ type: "fx", data: "click" }];
  r.score += 100 + (r.endsAt ? Math.round((r.endsAt - now) / 500) : 0);
  r.ti++;
  if (r.ti < LEVELS[r.level].tasks) { newTask(r, now); return [{ type: "fx", data: "success" }]; }
  r.endsAt = 0;
  const acc = st.clicks ? Math.round((st.ok / st.clicks) * 100) : 100;
  r.result = {
    accuracy: acc, time: Math.round((now - st.t0) / 1000), mistakes: st.mistakes, retransmits: st.retx,
    teamwork: Math.max(0, Math.min(100, acc - 5 * st.retx - 10 * st.to)),
  };
  r.status = r.level >= LEVELS.length - 1 ? "done" : "between";
  return [{ type: "fx", data: "complete" }];
}
// Call a few times a second. Out of time: penalty and a fresh sequence.
export function tick(r, now) {
  if (r.status !== "playing" || !r.endsAt || now < r.endsAt) return [];
  r.st.mistakes++; r.st.to++; r.score = Math.max(0, r.score - 25);
  newTask(r, now);
  return [{ type: "fx", data: "timeout" }];
}
export function pause(r) { if (r.status === "playing") { r.status = "paused"; r.pausedLeft = r.endsAt ? Math.max(0, r.endsAt - Date.now()) : 0; r.endsAt = 0; } }
export function resume(r, now) { if (r.status === "paused") { r.status = "playing"; r.endsAt = r.pausedLeft ? now + r.pausedLeft : 0; } }

export function view(r, role, now) {
  const L = LEVELS[r.level] || LEVELS[0], t = r.task || { sw: [], seq: [] };
  return {
    code: r.code, role, status: r.status, level: r.level + 1, levels: LEVELS.length, levelName: L.name,
    ti: Math.min(r.ti + 1, L.tasks), tasks: L.tasks, phase: r.phase, progress: r.progress, len: t.seq.length, sw: t.sw,
    system: t.system, timed: !!L.time, left: r.endsAt ? Math.max(0, r.endsAt - now) : 0,
    total: L.time * 1000, score: r.score, noise: L.noise > 0,
    players: { astronaut: !!r.p.astronaut, control: !!r.p.control },
    seq: role === "control" ? t.seq : undefined, // the astronaut never receives the sequence
    result: r.result,
  };
}

// Pull color words out of a read-back like "red then blue, green"
export function parseColors(text) {
  const out = [];
  const re = /\b(red|blue|green|amber|yellow|orange|white|violet|purple)\b/gi;
  let m;
  while ((m = re.exec(String(text || "")))) {
    const w = m[1].toUpperCase();
    out.push(w === "YELLOW" || w === "ORANGE" ? "AMBER" : w === "PURPLE" ? "VIOLET" : w);
  }
  return out;
}
