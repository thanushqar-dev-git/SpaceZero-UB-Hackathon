// The Garage's built-in parts library. Used instantly for the examples, and as the backup when Gemini is slow or offline.
// Same format the server asks Gemini for: millimetres, Y up, simple shapes, "repeat" copies a part around the Y axis.
export const LIBRARY = [
  {
    keys: ["rocket nozzle", "nozzle", "rocket engine", "engine bell", "thruster", "raptor", "merlin"],
    name: "Rocket Engine Nozzle", material: "titanium", assemblyRotation: [0, 0, 0],
    description: "A bell nozzle that speeds up hot exhaust gas to push a rocket forward.",
    parts: [
      { name: "Nozzle bell", shape: "lathe", dims: { profile: [[24, 40], [30, 20], [42, -10], [56, -50], [68, -95], [76, -140]] }, position: [0, 0, 0], rotation: [0, 0, 0], color: "#b98b5a" },
      { name: "Throat ring", shape: "torus", dims: { radius: 25, tube: 5 }, position: [0, 38, 0], rotation: [0, 0, 0], material: "copper" },
      { name: "Cooling band", shape: "torus", dims: { radius: 47, tube: 3 }, position: [0, -22, 0], rotation: [0, 0, 0], material: "copper", repeat: undefined },
      { name: "Cooling band 2", shape: "torus", dims: { radius: 62, tube: 3 }, position: [0, -75, 0], rotation: [0, 0, 0], material: "copper" },
      { name: "Combustion chamber", shape: "cylinder", dims: { radiusTop: 34, radiusBottom: 26, height: 70 }, position: [0, 75, 0], rotation: [0, 0, 0] },
      { name: "Injector plate", shape: "cylinder", dims: { radiusTop: 42, radiusBottom: 42, height: 10 }, position: [0, 115, 0], rotation: [0, 0, 0], material: "steel" },
      { name: "Flange bolt", shape: "cylinder", dims: { radiusTop: 3.5, radiusBottom: 3.5, height: 16 }, position: [0, 120, 0], rotation: [0, 0, 0], material: "steel", repeat: { count: 12, radius: 37 } },
      { name: "Fuel inlet", shape: "cylinder", dims: { radiusTop: 7, radiusBottom: 7, height: 50 }, position: [26, 140, 0], rotation: [0, 0, -30], material: "steel" },
      { name: "Oxidizer inlet", shape: "cylinder", dims: { radiusTop: 7, radiusBottom: 7, height: 50 }, position: [-26, 140, 0], rotation: [0, 0, 30], material: "steel" },
      { name: "Gimbal mount", shape: "sphere", dims: { radius: 14 }, position: [0, 132, 0], rotation: [0, 0, 0], material: "steel" },
    ],
  },
  {
    keys: ["car wheel", "wheel", "rim", "tire", "tyre", "alloy"],
    name: "Five-Spoke Car Wheel", material: "aluminum", assemblyRotation: [90, 0, 0],
    description: "An alloy wheel with a rubber tire, five spokes and five lug nuts.",
    parts: [
      { name: "Tire", shape: "torus", dims: { radius: 265, tube: 72 }, position: [0, 0, 0], rotation: [0, 0, 0], material: "rubber" },
      { name: "Rim barrel", shape: "tube", dims: { outerRadius: 215, innerRadius: 200, height: 210 }, position: [0, 0, 0], rotation: [0, 0, 0] },
      { name: "Rim lip", shape: "torus", dims: { radius: 210, tube: 9 }, position: [0, 100, 0], rotation: [0, 0, 0] },
      { name: "Spoke", shape: "box", dims: { width: 150, height: 24, depth: 38 }, position: [-10, 70, 0], rotation: [0, 0, 6], repeat: { count: 5, radius: 120 } },
      { name: "Hub", shape: "cylinder", dims: { radiusTop: 62, radiusBottom: 70, height: 50 }, position: [0, 70, 0], rotation: [0, 0, 0] },
      { name: "Center cap", shape: "cylinder", dims: { radiusTop: 30, radiusBottom: 34, height: 12 }, position: [0, 100, 0], rotation: [0, 0, 0], color: "#d23c3c", material: "plastic" },
      { name: "Lug nut", shape: "cylinder", dims: { radiusTop: 9, radiusBottom: 10, height: 18 }, position: [0, 100, 0], rotation: [0, 0, 0], material: "steel", repeat: { count: 5, radius: 48 } },
      { name: "Brake disc", shape: "tube", dims: { outerRadius: 170, innerRadius: 75, height: 24 }, position: [0, -30, 0], rotation: [0, 0, 0], material: "steel" },
    ],
  },
  {
    keys: ["gear", "spur gear", "cog", "sprocket", "gearbox"],
    name: "Spur Gear", material: "steel", assemblyRotation: [90, 0, 0],
    description: "A 24-tooth spur gear with a hub and keyway that passes turning force to another gear.",
    parts: [
      { name: "Gear body", shape: "gear", dims: { radius: 60, teeth: 24, toothDepth: 8, thickness: 18, hole: 12 }, position: [0, 0, 0], rotation: [0, 0, 0] },
      { name: "Hub", shape: "tube", dims: { outerRadius: 24, innerRadius: 12, height: 34 }, position: [0, 0, 0], rotation: [0, 0, 0] },
      { name: "Lightening hole", shape: "cylinder", dims: { radiusTop: 9, radiusBottom: 9, height: 19 }, position: [0, 0, 0], rotation: [0, 0, 0], color: "#14161c", material: "plastic", repeat: { count: 6, radius: 40 } },
      { name: "Key", shape: "box", dims: { width: 6, height: 34, depth: 6 }, position: [0, 0, 12], rotation: [0, 0, 0], material: "steel", color: "#c9a227" },
    ],
  },
  {
    keys: ["drone propeller", "propeller", "prop", "rotor", "quadcopter", "drone motor"],
    name: "Drone Propeller", material: "carbon", assemblyRotation: [0, 0, 0],
    description: "A two-blade carbon propeller on a brushless motor that lifts a drone.",
    parts: [
      { name: "Blade", shape: "box", dims: { width: 115, height: 3, depth: 20 }, position: [10, 0, 0], rotation: [12, 0, 0], repeat: { count: 2, radius: 55 } },
      { name: "Blade tip", shape: "cylinder", dims: { radiusTop: 10, radiusBottom: 10, height: 3 }, position: [65, 0, 0], rotation: [12, 0, 0], repeat: { count: 2, radius: 55 } },
      { name: "Hub", shape: "cylinder", dims: { radiusTop: 11, radiusBottom: 12, height: 12 }, position: [0, 0, 0], rotation: [0, 0, 0] },
      { name: "Prop nut", shape: "cylinder", dims: { radiusTop: 4, radiusBottom: 6, height: 9 }, position: [0, 10, 0], rotation: [0, 0, 0], material: "aluminum", color: "#e0393e" },
      { name: "Motor bell", shape: "cylinder", dims: { radiusTop: 14, radiusBottom: 14, height: 16 }, position: [0, -14, 0], rotation: [0, 0, 0], material: "aluminum", color: "#3a7bd5" },
      { name: "Motor base", shape: "cylinder", dims: { radiusTop: 14, radiusBottom: 15, height: 6 }, position: [0, -25, 0], rotation: [0, 0, 0], material: "aluminum" },
      { name: "Cooling slot", shape: "box", dims: { width: 3, height: 10, depth: 6 }, position: [0, -14, 0], rotation: [0, 0, 0], color: "#0d0f14", material: "plastic", repeat: { count: 8, radius: 13.5 } },
    ],
  },
  {
    keys: ["landing leg", "lander leg", "leg", "landing gear", "strut"],
    name: "Lander Landing Leg", material: "aluminum", assemblyRotation: [0, 0, 0],
    description: "A shock-absorbing leg with a wide foot pad that lets a lander touch down softly.",
    parts: [
      { name: "Main strut", shape: "cylinder", dims: { radiusTop: 12, radiusBottom: 12, height: 260 }, position: [-40, 120, 0], rotation: [0, 0, -18] },
      { name: "Shock absorber", shape: "cylinder", dims: { radiusTop: 18, radiusBottom: 18, height: 70 }, position: [-22, 50, 0], rotation: [0, 0, -18], color: "#d6b13a" },
      { name: "Spring coil", shape: "torus", dims: { radius: 21, tube: 2.5 }, position: [-25, 60, 0], rotation: [0, 0, -18], material: "steel" },
      { name: "Spring coil 2", shape: "torus", dims: { radius: 21, tube: 2.5 }, position: [-21, 45, 0], rotation: [0, 0, -18], material: "steel" },
      { name: "Side brace", shape: "cylinder", dims: { radiusTop: 6, radiusBottom: 6, height: 200 }, position: [20, 120, 0], rotation: [0, 0, 22] },
      { name: "Knee joint", shape: "sphere", dims: { radius: 16 }, position: [-5, 15, 0], rotation: [0, 0, 0], material: "steel" },
      { name: "Foot pad", shape: "cylinder", dims: { radiusTop: 30, radiusBottom: 55, height: 14 }, position: [0, -2, 0], rotation: [0, 0, 0] },
      { name: "Mount bracket", shape: "box", dims: { width: 70, height: 30, depth: 40 }, position: [-80, 245, 0], rotation: [0, 0, 0], material: "steel" },
    ],
  },
  {
    keys: ["fuel tank", "tank", "propellant tank", "oxygen tank", "pressure vessel", "cylinder tank"],
    name: "Rocket Fuel Tank", material: "aluminum", assemblyRotation: [0, 0, 0],
    description: "A pressurised tank with domed ends that stores liquid fuel for a rocket stage.",
    parts: [
      { name: "Tank shell", shape: "lathe", dims: { profile: [[0, -190], [40, -182], [66, -160], [80, -125], [80, 125], [66, 160], [40, 182], [0, 190]] }, position: [0, 0, 0], rotation: [0, 0, 0], color: "#d8dde4" },
      { name: "Stiffener ring", shape: "torus", dims: { radius: 81, tube: 4 }, position: [0, -80, 0], rotation: [0, 0, 0], material: "steel", repeat: undefined },
      { name: "Stiffener ring 2", shape: "torus", dims: { radius: 81, tube: 4 }, position: [0, 0, 0], rotation: [0, 0, 0], material: "steel" },
      { name: "Stiffener ring 3", shape: "torus", dims: { radius: 81, tube: 4 }, position: [0, 80, 0], rotation: [0, 0, 0], material: "steel" },
      { name: "Fill valve", shape: "cylinder", dims: { radiusTop: 8, radiusBottom: 10, height: 26 }, position: [0, 200, 0], rotation: [0, 0, 0], material: "copper" },
      { name: "Feed line", shape: "cylinder", dims: { radiusTop: 9, radiusBottom: 9, height: 50 }, position: [0, -212, 0], rotation: [0, 0, 0], material: "steel" },
      { name: "Mounting lug", shape: "box", dims: { width: 18, height: 30, depth: 10 }, position: [0, 110, 0], rotation: [0, 0, 0], material: "steel", repeat: { count: 4, radius: 86 } },
    ],
  },
  {
    keys: ["piston", "engine piston", "connecting rod", "con rod"],
    name: "Engine Piston", material: "aluminum", assemblyRotation: [0, 0, 0],
    description: "A piston with rings and a connecting rod that turns fuel explosions into motion.",
    parts: [
      { name: "Piston crown", shape: "cylinder", dims: { radiusTop: 40, radiusBottom: 40, height: 52 }, position: [0, 120, 0], rotation: [0, 0, 0] },
      { name: "Compression ring", shape: "torus", dims: { radius: 40, tube: 1.6 }, position: [0, 138, 0], rotation: [0, 0, 0], material: "steel" },
      { name: "Compression ring 2", shape: "torus", dims: { radius: 40, tube: 1.6 }, position: [0, 130, 0], rotation: [0, 0, 0], material: "steel" },
      { name: "Oil ring", shape: "torus", dims: { radius: 40, tube: 2 }, position: [0, 121, 0], rotation: [0, 0, 0], material: "steel" },
      { name: "Wrist pin", shape: "cylinder", dims: { radiusTop: 10, radiusBottom: 10, height: 84 }, position: [0, 104, 0], rotation: [90, 0, 0], material: "steel" },
      { name: "Connecting rod", shape: "box", dims: { width: 22, height: 150, depth: 16 }, position: [0, 30, 0], rotation: [0, 0, 0], material: "steel" },
      { name: "Small end", shape: "tube", dims: { outerRadius: 15, innerRadius: 10, height: 22 }, position: [0, 104, 0], rotation: [90, 0, 0], material: "steel" },
      { name: "Big end", shape: "tube", dims: { outerRadius: 34, innerRadius: 22, height: 24 }, position: [0, -48, 0], rotation: [90, 0, 0], material: "steel" },
      { name: "Rod bolt", shape: "cylinder", dims: { radiusTop: 4, radiusBottom: 4, height: 40 }, position: [0, -60, 0], rotation: [0, 0, 0], material: "steel", repeat: { count: 2, radius: 28 } },
    ],
  },
  {
    keys: ["satellite dish", "dish", "antenna", "radar", "communication dish"],
    name: "Satellite Dish", material: "aluminum", assemblyRotation: [-35, 0, 0],
    description: "A parabolic antenna that bounces radio signals into its feed horn to talk to spacecraft.",
    parts: [
      { name: "Reflector", shape: "lathe", dims: { profile: [[0, 0], [40, 4], [80, 16], [120, 36], [160, 64], [190, 90]] }, position: [0, 0, 0], rotation: [0, 0, 0], color: "#e9edf2" },
      { name: "Rim", shape: "torus", dims: { radius: 190, tube: 5 }, position: [0, 90, 0], rotation: [0, 0, 0] },
      { name: "Feed strut", shape: "cylinder", dims: { radiusTop: 3, radiusBottom: 3, height: 240 }, position: [0, 120, 0], rotation: [0, 0, 0], material: "steel", repeat: { count: 3, radius: 70 } },
      { name: "Feed horn", shape: "cylinder", dims: { radiusTop: 22, radiusBottom: 10, height: 40 }, position: [0, 230, 0], rotation: [180, 0, 0], material: "copper" },
      { name: "Back hub", shape: "cylinder", dims: { radiusTop: 30, radiusBottom: 30, height: 30 }, position: [0, -15, 0], rotation: [0, 0, 0], material: "steel" },
      { name: "Mount post", shape: "cylinder", dims: { radiusTop: 14, radiusBottom: 18, height: 160 }, position: [0, -110, 0], rotation: [0, 0, 0], material: "steel" },
    ],
  },
  {
    keys: ["nose cone", "nosecone", "fairing", "rocket tip", "rocket nose"],
    name: "Rocket Nose Cone", material: "carbon", assemblyRotation: [0, 0, 0],
    description: "An ogive nose cone that cuts through the air at the very top of a rocket.",
    parts: [
      { name: "Ogive shell", shape: "lathe", dims: { profile: [[0, 300], [18, 270], [40, 220], [62, 150], [76, 80], [82, 20], [82, 0]] }, position: [0, 0, 0], rotation: [0, 0, 0], color: "#f2f2f4", material: "plastic" },
      { name: "Shoulder", shape: "tube", dims: { outerRadius: 78, innerRadius: 72, height: 40 }, position: [0, -18, 0], rotation: [0, 0, 0], material: "carbon" },
      { name: "Tip", shape: "sphere", dims: { radius: 6 }, position: [0, 298, 0], rotation: [0, 0, 0], material: "titanium" },
      { name: "Stripe", shape: "torus", dims: { radius: 79, tube: 3 }, position: [0, 60, 0], rotation: [0, 0, 0], color: "#d23c3c", material: "plastic" },
      { name: "Fin", shape: "box", dims: { width: 60, height: 90, depth: 4 }, position: [30, -60, 0], rotation: [0, 0, 0], repeat: { count: 4, radius: 78 } },
    ],
  },
  {
    keys: ["brake disc", "brake rotor", "disc brake", "rotor disc", "brake"],
    name: "Brake Disc", material: "steel", assemblyRotation: [90, 0, 0],
    description: "A vented brake rotor that a caliper squeezes to slow a car down.",
    parts: [
      { name: "Disc", shape: "tube", dims: { outerRadius: 160, innerRadius: 70, height: 28 }, position: [0, 0, 0], rotation: [0, 0, 0] },
      { name: "Hat", shape: "tube", dims: { outerRadius: 80, innerRadius: 35, height: 50 }, position: [0, 30, 0], rotation: [0, 0, 0], color: "#4a4f58" },
      { name: "Drill hole", shape: "cylinder", dims: { radiusTop: 5, radiusBottom: 5, height: 29 }, position: [0, 0, 0], rotation: [0, 0, 0], color: "#0f1115", material: "plastic", repeat: { count: 24, radius: 125 } },
      { name: "Wheel stud hole", shape: "cylinder", dims: { radiusTop: 7, radiusBottom: 7, height: 51 }, position: [0, 30, 0], rotation: [0, 0, 0], color: "#0f1115", material: "plastic", repeat: { count: 5, radius: 55 } },
      { name: "Caliper", shape: "box", dims: { width: 70, height: 60, depth: 120 }, position: [160, 0, 0], rotation: [0, 0, 0], material: "aluminum", color: "#d23c3c" },
    ],
  },
];

export function findInLibrary(text) {
  const q = String(text || "").toLowerCase();
  let best = null, score = 0;
  for (const p of LIBRARY) for (const k of p.keys) if (q.includes(k) && k.length > score) { best = p; score = k.length; }
  if (!best) { const words = q.split(/\W+/).filter((w) => w.length > 3); for (const p of LIBRARY) for (const k of p.keys) if (words.some((w) => k.includes(w))) return p; }
  return best;
}
