# Fishing with Trích | Một vòng Sài Gòn — booth edition

A standalone 60-second mini-game for the Cloud9 × JetBrains Event Mini Game track. It adapts the lakeside fishing activity from the original project without changing the main game.

## Play and verify

Open the booth demo in a current web browser. Start a round. Watch the red float and the status cue. Tap **Reel in** or press **Space** when the float dips. Three fish unlock a lakeside stamp. At 0 seconds, choose **Play again** and check the stamp and score reset. The booth opens in English, with Vietnamese available from the header. No account, tracking, or GRID data is required.

Local development: install Node.js 24, run **npm ci**, then **npm run dev**. Open the URL printed by Vite followed by **/cau-ca/**. Run **npm test** for the rules and **npm run build** for the deployable site.

## Method

A queue needs one input, one short round, a readable status cue, and a clean handoff. A separate state machine checks round expiry before catches and ignores stale bites after a frame interruption. Early taps do not move the upcoming bite. An expired round cannot carry a score into the next player’s game.

**JetBrains tool:** PyCharm 2026.3.2 was used to edit the actual round/reflex implementation in **public/cau-ca/rules.mjs**, specifically the late-input and early-tap timing behavior. The tests run separately with Node.

**Artwork and audio:** This entry reuses the lakeside scene from this project at **public/art/scene-fish.webp**. Game cues are synthesized in the browser. It does not load the original game's licensed music or third-party logos.