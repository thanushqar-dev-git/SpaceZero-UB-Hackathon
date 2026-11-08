#!/bin/bash
# Double-click to turn on the AI boss: Gemini writes the trash talk, ElevenLabs speaks it.
# Your keys are typed by you, hidden on screen, and saved only in the .env file in this folder.
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
[ -s "$HOME/.nvm/nvm.sh" ] && . "$HOME/.nvm/nvm.sh"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed yet. Install it from nodejs.org first, then run this again."
  read -r -p "Press Enter to close..."; exit 1
fi
[ -f .env ] || cp .env.example .env

save() { # save KEY VALUE into .env (value passed through the environment, not the command line)
  K="$1" V="$2" node -e '
    const fs = require("fs"); const k = process.env.K, v = process.env.V;
    let t = fs.readFileSync(".env", "utf8"); const re = new RegExp("^" + k + "=.*$", "m");
    t = re.test(t) ? t.replace(re, k + "=" + v) : t.replace(/\n?$/, "\n") + k + "=" + v + "\n";
    fs.writeFileSync(".env", t);'
}

echo ""
echo "  ===== OVERCLOCK: AI BOSS SETUP ====="
echo ""
echo "  STEP 1 of 3: Gemini key (free)"
echo "  A browser tab will open. Sign in with Google, click 'Create API key', and copy it."
read -r -p "  Press Enter to open Google AI Studio..."
open "https://aistudio.google.com/apikey"
read -r -s -p "  Paste your Gemini key (hidden) and press Enter, or just Enter to skip: " GKEY; echo
[ -n "$GKEY" ] && save GEMINI_API_KEY "$GKEY" && echo "  Saved."

echo ""
echo "  STEP 2 of 3: ElevenLabs key (free plan works)"
echo "  Sign in at elevenlabs.io, open your profile menu > API Keys, create a key, and copy it."
read -r -p "  Press Enter to open ElevenLabs..."
open "https://elevenlabs.io"
read -r -s -p "  Paste your ElevenLabs key (hidden) and press Enter, or just Enter to skip: " EKEY; echo
[ -n "$EKEY" ] && save ELEVENLABS_API_KEY "$EKEY" && echo "  Saved."

echo ""
echo "  STEP 3 of 3: pick the boss's voice"
echo "  In ElevenLabs open Voices, pick a voice you like (a deep or robotic one works great),"
echo "  open its menu and choose 'Copy voice ID'."
read -r -p "  Paste the voice ID and press Enter, or just Enter to skip: " VID
[ -n "$VID" ] && save ELEVENLABS_VOICE_ID "$VID" && echo "  Saved."

echo ""
echo "  Testing your keys..."
node --input-type=module -e '
  import "dotenv/config";
  const g = process.env.GEMINI_API_KEY, m = process.env.GEMINI_MODEL || "gemini-3.8-flash";
  if (g) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": g }, body: JSON.stringify({ contents: [{ parts: [{ text: "Say hi in 3 words." }] }] }) });
      console.log(r.ok ? "  Gemini: WORKING" : "  Gemini: problem (" + r.status + "). " + (r.status === 404 ? "The model name may be wrong: open .env and set GEMINI_MODEL to the fast model name shown in AI Studio." : "Check that you copied the whole key."));
    } catch (e) { console.log("  Gemini: could not connect (" + e.message + ")"); }
  } else console.log("  Gemini: not set (built-in trash talk will be used)");
  const k = process.env.ELEVENLABS_API_KEY, v = process.env.ELEVENLABS_VOICE_ID;
  if (k && v) {
    try {
      const r = await fetch(`https://api.elevenlabs.io/v1/voices/${encodeURIComponent(v)}`, { headers: { "xi-api-key": k } });
      console.log(r.ok ? "  ElevenLabs: WORKING" : "  ElevenLabs: problem (" + r.status + "). Check the key and the voice ID.");
    } catch (e) { console.log("  ElevenLabs: could not connect (" + e.message + ")"); }
  } else console.log("  ElevenLabs: not set (your browser voice will be used)");
' 2>/dev/null || echo "  (Could not run the test. Run START OVERCLOCK once first, then try again.)"

echo ""
echo "  Done! Close the game's Terminal window if it is open, then double-click START OVERCLOCK."
read -r -p "  Press Enter to close..."
