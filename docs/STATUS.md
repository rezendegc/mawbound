# Status

**Done:** steps 00 (setup), 01 (player feel).
**Next:** `/step 02`

## What exists
- `npm run dev` (port 5173): `BootScene` loads sprites, then `ArenaScene`: player, training dummy, one floor trap that costs a heart, retry 1 s after death.
- `src/data/`: `player`, `weapons` (dagger, sword), `impact`, `arena`, `palette`; shapes in `types`.
- `src/core/`: `player` (movement, hearts, buffers, combo), `dash`, `melee` (hit arcs, swings, damage), `buffer`, `hazard`, `rng`. Runs in 1/240 s slices, so frame rate does not change results.
- `src/game/`: `controls` (keyboard, mouse, gamepad), `effects` (hit stop, shake, flash, numbers), `PlayerView`, `Dummy`, `assets`. `src/ui/Hud`.
- `npm run sprites`: grids in `scripts/sprites/` to PNG sheets in `public/sprites/` (committed).
- `window.__game` (dev only): `state()`, `goto(scene, params)`, `step(seconds)` (stops the real clock until the next `goto`). `give`, `god` not yet.
- `npm run sim` is a stub.

## Known problems
- Gamepad code has not been tried with a real gamepad.
- Being hit does not clear nearby bullets (32 px) yet: there are no bullets until step 02.

## Decisions
- Browser game for desktop browsers, shipped as a static website.
- Phaser 4 + TypeScript, so Claude can run and test the game in its built-in browser.
- Skill first: every boss is beatable with the starting kit; gear helps by at most 15 points of win chance.
- Rhythm sections (`lanes`) in bosses 2, 5, 6 and 7.
- Boxes are earned in-game only, never sold for real money.
- "Mawbound" and all character names are placeholders.
- One click is one swing: holding attack is reserved for Heavy Strike. Hold-to-attack is an accessibility option (step 14).
- A dash goes where the player moves, or where they aim if standing still, and cancels a swing.
- Swing damage is computed from the DPS factor, so retiming a weapon keeps its DPS.

## Later
