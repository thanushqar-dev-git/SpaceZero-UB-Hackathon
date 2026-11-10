# Space Station Zero

A pixel space station run by one AI brain, **ZERO**. Every room learns how you play and reports to ZERO, which remembers you across the whole station.

| Click | Opens | Folder |
|---|---|---|
| Battle console | **OVERCLOCK**, a drone boss fight where the AI learns how you play | `public/overclock/` |
| Observation window | **Star map**: type any place on Earth and stand in a field under the real stars, planets and constellations; tap anything to learn about it | `public/sky/` |
| Garage door | **The Garage**: type any part or vehicle and it is designed as a 3D model (by the built-in Garage brain, with Claude for anything it has no design for) you can download as an STL, then drive or race it | `public/garage/` |
| Floor hatch | **The Lounge**: 8-ball pool and snooker against a CPU that studies your style and matches your level | `public/lounge/` |
| ZERO core (and the ASK ZERO button in every room) | **ZERO, the station brain**: a chat AI that reads the shared memory every room writes to, roasts you, answers you and can take you to a room or start a build | `public/zero.js` |

The station itself is `public/index.html`.

## OVERCLOCK

A pixel-art drone game where the boss learns how you play.

Fire lasers, missiles and EMPs at **HEX-9**. Every move you make teaches it. In phase 2 it predicts your next attack from your last one. In phase 3 it reads your last two moves, learns your combos, and predicts where you dodge. To win you have to stay unpredictable.

Built at **UB Hacking 2026**.

## Run it (5 minutes)

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install
cp .env.example .env      # Windows: copy .env.example .env
npm start
```

Open http://localhost:3000 to enter the station. Everything works with no keys at all: HEX-9 uses built-in lines and the browser's voice.

### Turn on the AI boss voice

Easiest: double-click **SET UP AI VOICE.command** in this folder. It opens the key pages, lets you paste each key (hidden), saves them to `.env`, and tests them (it covers the voice keys; add the Claude key by hand). Or do it all by hand:

Open `.env` and fill in:

| Setting | Where to get it |
|---|---|
| `ANTHROPIC_API_KEY` | console.anthropic.com → API keys → Create key. This switches on Claude for the boss, ZERO, the star map and the Garage |
| `ANTHROPIC_MODEL` | Optional. Leave it out to use the defaults (a fast Claude model for chat and trash talk, a stronger one for Garage designs) |
| `ELEVENLABS_API_KEY` | ElevenLabs → your profile → API keys |
| `ELEVENLABS_VOICE_ID` | ElevenLabs Voice Library → pick a robot-sounding voice → copy its ID |

Restart with `npm start`. The terminal and the "Boss systems" box in the game show what is on.

**Never commit `.env`.** It is in `.gitignore` already.

## How it works

```
Browser (public/)                         Server (server.js)
  game.js                                    keeps API keys secret
   ├─ pixel art, drawn in code               ├─ POST /api/taunt → Claude (short timeout)
   ├─ Markov model that learns you           ├─ POST /api/voice → ElevenLabs (cached)
   └─ asks the server for trash talk ───────►└─ GET  /api/health
```

- **Ensemble learning (in `game.js`):** six predictors run at once (overall habit, recent streak with fast decay, after-last-move, last 2 moves, last 3 moves, and lane + wall context). Each guesses your next attack. After every attack, predictors that guessed well gain weight and bad ones lose it (the Hedge / multiplicative-weights algorithm, with a small fixed share so it can switch when you change style). Old counts fade (decay 0.96) so it keeps up. The brain panel shows which predictor reads you best. In phase 2+, when it is at least 58% sure of your next attack, it shifts its wall against it (with a cooldown).
- **Movement model:** it records where you dodge from each lane when a beam is aimed at you, measures your reaction time, and aims the second beam at the lane you usually escape into (always leaving one lane safe). In phase 3 the warning time tightens toward your reaction time, never below 0.6 s.
- **Machine learning (in `game.js`):** HEX-9 counts which attack you pick after your last 1 or 2 moves (a 1st/2nd-order Markov model with Laplace smoothing) and raises the shield for the most likely one. It also counts where you dodge to. The brain panel shows its live predictions and accuracy.
- **Combo loadout:** you save 3 named combos (3 attacks each) in the COMBO LOADOUT screen, from the title screen or mid-fight with P (it pauses the game). Fire them with 4/5/6 or Z/X/C. A combo does +20 bonus damage (+26 if it mixes all three attacks), with a 3.5 s shared recharge. Loadouts are saved in the browser. HEX-9 memorizes each combo it sees: every repeat raises the chance it reads it and blocks every hit (35% per repeat, up to 90%). Editing a combo makes it new to the boss, so swapping your loadout mid-fight is the counter-play.
- **Hangar:** pick one of 3 drones (SCOUT +3 EMP, BLADE +3 laser, ROCKET +3 missile) and one of 4 bosses (HEX-9, VIRUX, KRAKEN.EXE, SKULLBYTE). The pick is saved in the browser, and Claude plays whichever boss you chose.
- **Brain panel:** press B or HIDE BRAIN to hide it and give the game the full width. Scoreboard, boss systems and the how-it-learns notes fold away.
- **Boss wall:** the boss hides behind a wall of blocks with its own health bar. The wall is built from the attack type the boss predicts you will use most (glass MIRROR vs laser, armor FLAK vs missile, circuit GROUNDING vs EMP), so that attack only does 1 damage to it and the other two do 3. Blocks fall off as it weakens, it blinks when almost broken, and it shatters at 0. Then the boss takes full damage until it rebuilds (3.5 s / 3 s / 2.5 s by phase) with a new prediction.
- **Drone shield:** unlocks once your health drops below 50%. Space or F turns it on for 3 seconds (12 s recharge). It blocks beams and destroys minions that crash into it. From phase 2, HEX-9 learns this too: it holds its attack until your shield runs out.
- **Minions:** HEX-9 summons small bots (1 HP sparks that home in, and 3 HP tanks in phase 3). It sends them to the lane you camp in most. In the threat report they stand for a botnet.
- **Boss personalities:** each boss has its own personality for Claude (HEX-9 smug robot, VIRUX hissing virus, KRAKEN.EXE pirate squid, SKULLBYTE spooky skeleton) and its own browser-voice pitch. Optional `ELEVENLABS_VOICE_HEX9` / `_VIRUX` / `_KRAKEN` / `_SKULLBYTE` give each one its own ElevenLabs voice. Trash talk fires at the start, phase changes, combos, minion summons, shields, hits and the end (small moments at most once every 7 s).
- **Battle strategist (Claude):** every 9 seconds the game sends Claude a summary of your habits (lane share, dodges per minute, favorite attack, minion kills, combos, shield and beam use). Claude picks one tactic from a fixed menu (Focus your lane, Lane sweep, Feint, Minion rush, Shield trap), explains its reasoning and adds a taunt. The engine validates it, blocks the same tactic three times in a row, keeps a safe lane open, and uses a built-in planner when Claude is off. The brain panel shows the plan, the reasoning and which planner made it.
- **Harder boss:** 300 HP, faster attacks, self-repair if you stop hitting it in phase 2+, quicker combo reading and bigger minion waves.
- **LLM (Claude):** only used for personality. At phase changes, on counters (max once per 8 seconds) and at the end, the game sends a small stats summary (favorite attack, favorite combo, boss accuracy). Claude returns one short line as JSON. The server validates it. If it is slow, missing or broken, the game uses a built-in line.
- **Voice (ElevenLabs):** the server turns HEX-9's line into speech and caches repeats. Falls back to the browser voice.
- **Rate limiting:** the API routes allow 20 requests per minute per player, the same defense the game teaches.

## Star map (`public/sky/`)

- Star positions come from the Hipparcos catalog (about 5,000 stars down to magnitude 6) via the d3-celestial data set; constellation lines and names from the same source.
- Planets, the Sun and the Moon are computed live with [astronomy-engine](https://github.com/cosinekitty/astronomy) (MIT), stored locally in `public/sky/` so it works without internet.
- About 6,700 cities are built in. For any other place the server asks Claude for coordinates (`POST /api/place`) and checks the numbers.

## The real-world part

Attackers profile habits the same way HEX-9 does. Password-guessing tools try the most common patterns first, so predictable people are easy targets. The end screen shows a **threat report**: how predictable you were, and two real defenses (a password manager, two-step login).

## Team split

| Role | Owns |
|---|---|
| Driver | `game.js` gameplay changes, GitHub |
| AI/ML | the Markov model, phase tuning, brain panel |
| Voice + server | `server.js`, Claude prompt, ElevenLabs voice choice |
| Pitch | Devpost, demo script, video, deploying |

## Ideas if you have time

- A 4th phase where HEX-9 fakes a shield
- A leaderboard of "least predictable pilot"
- Deploy on Vultr and register a domain through GoDaddy (MLH prizes)

## Credits

- Pixel art and sounds are generated in code.
- AI tools: this project was built with help from Claude (Anthropic). Write this on Devpost too, MLH requires it.
- Fonts: Pixelify Sans and VT323 from Google Fonts.
