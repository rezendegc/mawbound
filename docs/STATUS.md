# Status

**Done:** steps 00 (setup), 01 (player feel), 02 (bullets, patterns, Focus).
**Next:** `/step 03`

## What exists
- `npm run dev` (port 5173): `BootScene`, then `PracticeScene` (development menu: all 25 attacks, easy and hard, plus the test room). A real build opens `ArenaScene`, the test room.
- `src/data/`: `player`, `weapons` (dagger, sword), `impact`, `arena`, `palette`, `combat` (Focus, Burst, field, fairness limits), `pattern-types` (step format), `patterns/` (practice version of every attack); other shapes in `types`.
- `src/core/`, player: `player`, `dash`, `melee`, `buffer`, `focus`. Attacks: `bullets` (pool and motions), `emitters` (step to volleys), `areas` (shapes that hurt), `area-attacks` (step to areas), `runner` (plays steps), `field` (hits, graze, Burst), `pattern-rules` (static fairness checks). Also `geometry`, `hazard` (test room trap), `rng`.
- `src/game/`: `Combat` (player + field + all drawing, used by every fighting scene), `BulletView`, `AreaView`, `PlayerView`, `controls`, `effects`, `sfx` (synthesized blips), `room`, `Dummy`, `scenes/`. `src/ui/Hud`.
- `tests/helpers/`: `bot` (dodging bot), `fairness` (`testFairness(patterns)`), `play`. The fairness test takes about 8 s of `npm run check`.
- `npm run sprites`: grids in `scripts/sprites/` to PNG sheets in `public/sprites/` (committed).
- `window.__game` (dev only): `state()`, `goto(scene, params)`, e.g. `goto('pattern', { id: 'ring', hard: true })`, `step(seconds)` (stops the real clock until the next `goto`), `god(on)`. `give` not yet.
- `npm run sim` is a stub.

## Known problems
- Gamepad code has not been tried with a real gamepad.
- 1,500 bullets take 0.9 ms per frame on an RTX 3070 Ti, measured in a hidden browser pane. Not measured on an average laptop.
- The runner plays one attack at a time. Pattern + ground + big attack together, and `move`, `summon` and `setpiece` steps, are not built yet.

## Decisions
- Browser game for desktop browsers, shipped as a static website. Phaser 4 + TypeScript, so Claude can run and test it.
- Skill first: every boss is beatable with the starting kit; gear helps by at most 15 points of win chance.
- Rhythm sections (`lanes`) in bosses 2, 5, 6 and 7.
- Boxes are earned in-game only, never sold for real money.
- "Mawbound" and all character names are placeholders.
- One click is one swing: holding attack is reserved for Heavy Strike. Hold-to-attack is an accessibility option (step 14).
- A dash goes where the player moves, or where they aim if standing still, and cancels a swing.
- Swing damage is computed from the DPS factor, so retiming a weapon keeps its DPS.
- Bullets from an attacker's body can hit at once, even within 40 px; other bullets appear harmless until 40 px away.
- Graze range is edge to edge. Grazing while blinking after a hit gives nothing; grazing during a dash counts.
- Burst deals 3x the weapon's average swing within 48 px and gives no invulnerability.
- `shockwave` and `surge` are the white-striped attacks.

## Later
