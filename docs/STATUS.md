# Status

**Done:** steps 00 (setup), 01 (player feel), 02 (bullets, patterns, Focus), 03 (enemies and the run), setpieces, 04 (boss), 05 (upgrades, XP, save, simulator), 06 (town), 07 (items and boxes).
**Next:** `/step 08`, then `/step 09` (the user asked for both), then map 2. Playtest notes welcome at any time
## What exists
- `npm run dev` (port 5173) and a real build open the title: CONTINUE, NEW GAME and, in dev, PRACTICE MENU (all 25 attacks, set pieces, boss phases, `MAP 1 RUN`, test room; Esc comes back).
- Loop: town, run, boss, results, town. Town: walk with WASD, E at the Maw (maps), training yard (all nine upgrades) or keep (king, export/import as text, new save). The merchant sells the sword (120 gold); a save starts with the dagger alone and E swaps owned weapons. Rest are closed. `data/town`, `core/town` (stage, walking), `core/shop` (yard rows), `ui/Panel` + `ui/input` (menus), `ui/menus`, `ui/save-dialog`, `game/TownView`, scenes `TitleScene`, `TownScene`.
- Loot: `data/items` (15 map 1 items, odds, prices), `core/loot` (boxes, safety net, dust, crafting), `core/gear` (item rules in fights), `ui/gear-menus` (kit: I in town; merchant), `game/BoxOpening`. Boss wins pay boxes (2 the first time); merchant boxes and crafting need a beaten boss and an opened box. Debug: `give({ boxes, item })`. Loot is not in the simulator.
- A run: five Hollow Meadow arenas, a door after each, a checkpoint after the third (`CHECKPOINT_EVERY` in `data/run`, kept in the save), then the boss, results screen. `core/path` walks enemies around rocks.
- Boss: `BossFight` in `src/core/bosses/` (phases, changes, heart, defeat), `BossScene` and `BossView` in `src/game/`, data and a how-to in `src/data/bosses/`. Once reached, results screens offer the boss gate (stored in the save).
- `src/data/`: `enemies` (boar, sprout, crow, mole), `run` (payouts, doors, waves), `meadow` (6 layouts), `player`, `weapons`, `combat`, `impact`, `arena` (test room), `palette`, `patterns/`. `src/core/`, run: `run` (state, doors, payouts), `waves` (seeded plan), `enemies/` (one behavior per role, `encounter`). `src/core/`, fighting: `player`, `dash`, `melee`, `focus`, `bullets`, `emitters`, `areas`, `runner`, `field` (its `actor` is the encounter), `pattern-rules`, `geometry`, `rng`.
- `src/game/`: `Combat` (used by every fighting scene), `EnemyView`, `RunOverlay` (doors, results), other views, `scenes/`. Set pieces: rules in `src/core/setpieces/`, drawing in `src/game/setpieces/`, numbers in `src/data/setpieces`, `charts`, `loops`. A fight needs `boss` in `CombatOptions` (a target with `Vitals`) and a `setpiece` step in its runner. Headless tests must call `runner.resume()` when `runner.waiting`.
- Progression: `finalStats` in `core/stats` (also `bossStats`: at most 5 hearts against bosses; `expectedDps` for boss health), `core/economy` (buy, XP, talents), `core/save` (versioned; `src/game/session.ts` keeps it in localStorage). Data: `upgrades`, `talents` (30, not read by the game yet), `equipment`, `progression`, `sim`. A new save replaces the old one, kept under `mawbound.save.previous`.
- Practice menu boss phases use the base player with Dash and save nothing; `MAP 1 RUN` uses the save. P or losing the window pauses any fight; P or a click resumes.
- `tests/helpers/`: dodging bot, `testFairness(patterns)`, `testBoss(def)` (fairness, fight length, reach). `npm run sprites`: grids in `scripts/sprites/` to PNG sheets in `public/sprites/` (committed).
- `window.__game` (dev only): `state()`, `goto('run', { seed })`, `goto('boss', { id, phase })`, `step(seconds)`, `god(on)`, `clear()` (ends the arena or boss phase), `choose(i)`, test keys (N/M in fights, 1-7/O/G in town: `docs/tech.md`), `give({ gold, xp, upgrade })`, `maw(1-7)` (town at that stage), `save.export()`/`import(text)`. A `goto` takes effect on the next frame.
## Simulator (`npm run sim`; its assumptions are unmeasured)
- Gear target after the first playtest: a normal kit adds 26-32 points of win chance from map 4 on (2-4 before), any kit at most 40, through at most +30% damage and one extra boss heart. Win chance comes from hits taken.
- OK: attempts per boss, empty kit needs 78% more attempts (limit 100%), 53% of the yard's gold spent, purchases in 86% of sessions.
- MISS: 4.6 h to the ending (target 8-12). Needs the user's choice: a shorter target, or more content.
- Not modelled: dash recovery, extra dash, move speed and Focus. Check them by playing.
- Two rounds of playtest notes are done; the second (boar pathfinding, less shake, busier boss phase 2, checkpoints) has not been played by a person yet. Forge, tavern, alchemist (step 11) and maps 2-7 (map template, after step 09) are not built, and the game says so.
## Known problems
- `lanes` with real sound has not been heard or played by anyone; sync was checked only against a stand-in audio clock. Gamepad code (fights, town, panels) has not been tried with a real gamepad. Importing a save needs a keyboard.
- 1,500 bullets take 0.9 ms per frame on an RTX 3070 Ti, in a hidden pane. Not measured on an average laptop.
- Old Thresher has not been played by a person. A careful bot takes no hits; one that hugs him is in dagger reach about half the time and is hit mostly in phase 2. The `summon` step is not built. Enemy numbers and arena length (design: about 3 minutes per run) are untested by a person. The fairness bot covers the sprout alone, not mixed waves.
## Decisions
- Town: talents are not sold, since the game does not read their effects yet. A title screen was added so dev and build both start the normal game. Results default to town (boss loss: retry). The stage override from `maw()` is not saved.
- Dash is locked until bought (30 gold in the yard). XP numbers are new (see `progression.md`).
- Skill first: every boss is beatable with the starting kit; gear limits are above, enforced by a test. Rhythm sections (`lanes`) in bosses 2, 5, 6 and 7. Boxes are earned, never sold. All names are placeholders.
- One click is one swing (hold-to-attack is an option, step 14). A dash follows movement, else aim, and cancels a swing. Swing damage comes from the DPS factor. Burst deals 3x average swing within 48 px, no invulnerability.
- Body bullets can hit at once; others are harmless until 40 px away. Graze is edge to edge, and during dashes but not hurt blinks. `shockwave` and `surge` are the white-striped attacks.
- Door rewards are paid on taking the door: gold +10% of a full clear, heart +1, material +2. Materials come only from doors. Hearts carry between arenas; Focus resets.
- `lanes`: a beat is safe if the player was off the red at any moment within 0.1 s of it, so pressing on the beat works. Perfect means all gold, even with hits. `cage`: 3.2 s to break free, perfect with 1 s to spare. `leeches`: after 20 s they let go (failed, no stun); perfect if the boss was never hit.
- Boss health is computed from target seconds and the starting dagger (32 DPS), so boss 1 has 1,440 (20% more than first planned, after a playtest), not the table's 375 (see `maps.md`). Phase 2 throws a `fan` over the wheat, not `wave`s: two big attacks at once break the combining rules. Touching a boss does not hurt. Damage stops at each phase border, so no phase is skipped. Gate fights start with full hearts. Meadow rocks block walking and charges, not bullets.
## Later
- Talent panel in the yard, once talents do something. Town art and sound.
- Set piece arena for map 1 (leeches). Practice menu entries for single enemies.
