# Mawbound

Top-down pixel-art bullet-dodging RPG, played in the browser. TypeScript, Phaser 4, Vite, Vitest.

## Start of a task
1. Read `docs/STATUS.md`. It says what exists and where.
2. Read only the docs the task names. Do not read `docs/` or `prompts/` as a whole.
3. Architecture questions: `docs/tech.md`.

| Topic | File |
|---|---|
| Story, Maw stages | `docs/design/story.md` |
| Player, weapons, Focus, fairness rules | `docs/design/combat.md` |
| Attack patterns, set pieces, enemy roles | `docs/design/mechanics.md` |
| Maps, enemies, bosses | `docs/design/maps.md` |
| Upgrades, loot, boxes, economy | `docs/design/progression.md` |
| Town, helpers, forging | `docs/design/town.md` |
| Art, audio, UI, accessibility | `docs/design/presentation.md` |

## Commands
- `npm run check`: types and tests, prints failures only. Run before finishing.
- `npm run sim`: economy simulator summary.
- `npm run dev`: port 5173, also in `.claude/launch.json`.

## Code rules
- `src/core/` is pure logic and never imports Phaser. It has the tests.
- Content and numbers go in `src/data/`. Adding a boss, item or enemy should not need new engine code.
- Bullets go through the bullet pool, never Phaser physics bodies.
- All randomness goes through the seeded RNG in `src/core/rng.ts`.
- Keep files under 300 lines; split by responsibility.
- Any save format change needs a version bump and a migration.
- Phaser 4 differs from Phaser 3. When unsure of a call, grep `node_modules/phaser/types/phaser.d.ts` for the name; do not read that file whole.

## Design rule that settles arguments
Hard, fair and skill-based. Gear makes fights shorter, never easier to ignore. See "Skill first" in `progression.md`.

## Saving tokens
- Search first, then read only the lines needed. Do not reread a file you just edited.
- Do only the task asked. Put other ideas under "Later" in STATUS.md, one line each.
- No subagents unless asked.
- No screenshots unless the user asks. Check game state through `window.__game` (see `docs/tech.md`); for looks and feel, tell the user exactly what to look at.
- Keep command output short: quiet flags, or pipe to `tail -20`.
- Do not paste code or diffs into replies. Final reply: at most 6 lines covering what works, what was not verified, and what the user should try by playing.
- If the same fix fails twice, stop and explain what you know.

## End of a task
1. `npm run check` passes.
2. Rewrite `docs/STATUS.md` in place, at most 40 lines. It is a snapshot, not a log.
3. If the design changed, edit the design doc in the same change.
4. Commit when running a `/step`; otherwise only when asked.
