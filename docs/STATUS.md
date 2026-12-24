# Status

**Done:** step 00 (setup).
**Next:** `/step 01`

## What exists
- `npm run dev` (port 5173): boot scene at 480x270, integer scaled, with a bouncing test square.
- `src/main.ts` starts Phaser; `src/game/` has `config`, `scale`, `debug`, `scenes/BootScene`.
- `src/core/rng.ts`: seeded RNG (tests in `tests/`).
- `window.__game` (dev only): `state()`, `goto(scene, params)`. `give`, `god`, `step` not yet.
- `npm run sim` is a stub. `src/data/` and `src/ui/` are empty.

## Known problems
None.

## Decisions
- Browser game for desktop browsers, shipped as a static website.
- Phaser 4 + TypeScript, so Claude can run and test the game in its built-in browser.
- Skill first: every boss is beatable with the starting kit; gear helps by at most 15 points of win chance.
- Rhythm sections (`lanes`) in bosses 2, 5, 6 and 7.
- Boxes are earned in-game only, never sold for real money.
- "Mawbound" and all character names are placeholders.

## Later
