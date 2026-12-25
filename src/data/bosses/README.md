# Adding a boss

`old-thresher.ts` is the example. A boss is data; most need no new code.

1. Copy it to `src/data/bosses/<name>.ts`, export a `BossDef` (`../boss-types.ts`) and add it to `BOSSES` in `index.ts`.
2. Draw a sheet of four frames in `scripts/sprites/` (idle, attacking, resting, staggered), add it to
   `scripts/sprites/index.mjs` and to `BOSS_SHEETS` in `src/game/assets.ts`, then run `npm run sprites`.
3. Add `tests/fair-boss-<id>.test.ts` with one line: `testBoss(YOUR_BOSS)`.
4. Try it with `window.__game.goto('boss', { id, phase })`. `phase` counts from 0. `clear()` skips to the next phase.
   The practice menu lists every boss by itself.

## Phases
- `from` is the share of health where the phase starts. `first` plays once, `loop` repeats until the next phase.
- `steals: 10` on a phase: the boss locks one ability at a time for that many seconds.
- `assists: true` on a phase: helpers waiting at the last gate each step in once (`core/bosses/assists.ts`).
- `talk` on the boss: a scene before the first fight and one after the first win. `colors` changes its floor.
- `end: 0.4` on the boss: the fight stops at that share of its health.
- `dark: true` dims the room and the boss; `lanterns` adds lamps that shoot on their own and stun it when broken (`lanternmaw.ts`).
- `heart: true` on the last phase. Health comes from `seconds`; do not set it by hand.
- `twin` on the boss: a second body on the same health (`twin-gardeners.ts`). `by` on a `together` step says which body
  plays each track; `green` on a phase and `swap` steps say who heals when hit. Put `swap` before an attack, not after an opening.
- `bpm` on a phase hangs a pendulum from the boss that swings to the beat; write its times in beats (`metronome.ts`).
- `feeds` on a phase: hits outside the openings charge the boss's own Burst (`your-shadow.ts`, `core/bosses/hunger.ts`).
- A phase change clears the field and gives the player a free moment. The engine does this.

## Steps
All steps: `../pattern-types.ts`. Practice versions with sensible numbers: `../patterns/`. For bosses:
- `open`: the boss rests, 1 to 2.5 s. End every attack with one, and every set piece too.
- `together`: at most one projectile, one ground and one big attack at once. No openings or set pieces inside.
- `boulder` with `falls: true` comes in along the top wall.
- `move`: to `player` or `home`. Put it in a track of `together` to walk while shooting.
- `setpiece`: usually in `first`. The fight waits for it, and for the stun it earns.
- `custom`: only if data cannot do it. Register it in `src/core/bosses/custom.ts`.

## Difficulty
- Show an attack alone before combining it.
- The test bot must walk through every phase unhurt. If it fails, the message says `phase:second`.
- Raise density and combinations before speed. Then tune how long the openings are.
