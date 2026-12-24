# Mawbound (working title)

You lose everything in the first fight, then earn it back one boss at a time while a portal eats the town you come home to.

This file is for you, not for Claude. The design is in `docs/design/`; start with `story.md`, `mechanics.md` and `maps.md`.

## How to build it
For each row below:
1. Start a **new session** in this folder.
2. Pick the model and effort from the table.
3. Type the command, for example `/step 03`. (Or paste the prompt file's contents.)
4. Play it. Then move to the next row.

| Step | Builds | Model | Effort |
|---|---|---|---|
| `/step 00` | Project setup | Sonnet 5.6 | low |
| `/step 01` | Player feel | **Opus 5.6** | medium |
| `/step 02` | Bullets, patterns, Focus | **Opus 5.6** | high |
| `/step 03` | Enemies and the run | Sonnet 5.6 | medium |
| `/step setpieces` | Rhythm lanes, cage, leeches | **Opus 5.6** | medium |
| `/step 04` | Boss framework, boss 1 | **Opus 5.6** | medium |
| `/step 05` | Upgrades, save, simulator | Sonnet 5.6 | medium |
| `/step 06` | Town | Sonnet 5.6 | medium |
| **Gate A** | **Play the full loop** | | |
| `/step 07` | Equipment and boxes | Sonnet 5.6 | medium |
| `/step 08` | Weapons and abilities | Sonnet 5.6 | medium |
| `/step 09` | Prologue and king | **Opus 5.6** | medium |
| `/step 10` | 90 items, 40 cosmetics | Haiku 5.5 | medium |
| `/step 11` | Helpers and forge | Sonnet 5.6 | medium |
| **Gate B** | **Show it to someone else** | | |
| `/step map 2`, `map 3`, `map 5` | One map per session | Sonnet 5.6 | medium |
| `/step map 4`, `map 6` | Twin boss, Shadow boss | **Opus 5.6** | medium |
| `/step 12` | Finale | **Opus 5.6** | high |
| `/step 13` | Replay content | Sonnet 5.6 | medium |
| `/step 14` | Sound, options, accessibility | Sonnet 5.6 | medium |
| `/step 15` | Art swap | Sonnet 5.6 | medium |
| `/step 16` | Balance | **Opus 5.6** | high |
| `/step 17` | Browser release | Sonnet 5.6 | low |

Do the maps in order, 2 to 6. Prompts for bugs, playtest notes and new ideas are in `prompts/extra.md`.

## Playtest gates
**Gate A, after step 06.** One map, one boss, a few upgrades. Is dodging fun with no loot at all? In the practice menu, does the rhythm section make you nod along? Do you want one more run after dying? If not, fix steps 01, 02, setpieces and 04 before adding anything. More content will not repair this.

**Gate B, after step 11.** Give it to someone who has not seen it and say nothing. Do they understand the prologue loss? Do they buy Dash? Do they notice the portal growing?

## Which model for what
API list prices, December 2026, relative to Haiku 5.5: Sonnet 5.6 about 20x, Opus 5.6 about 40x, Fable 5.2 about 80x.

- **Haiku** for bulk data in a format that already exists, and simple value changes.
- **Sonnet** for normal features with a clear spec. This is the default.
- **Opus** where a mistake spreads to everything after it, or where feel and difficulty need judgment.
- **Fable** is not needed for any step. Try it only when Opus has failed twice on the same problem.

If Sonnet needs a second correction on the same thing, switching to Opus is usually cheaper than a third try.

## Saving tokens: your side
Claude's side is in `CLAUDE.md`. Yours matters just as much:
- One step per session. Long sessions resend their history with every message.
- Choose the model at the start. Switching midway discards the cache, so the history is processed again at full price.
- Send playtest notes as one batch, not one message per note.
- Say what you saw and expected; skip screenshots unless it is about looks.
- Change numbers in `src/data/` yourself. It is free, and the best way to find the fun.

## If you need to cut
Cut in this order: replay content (13), Grimoire, spells, map 5, alchemist. Keep the prologue, Focus, the rhythm sections, the growing portal and frayed sites: they are what makes this game different.
