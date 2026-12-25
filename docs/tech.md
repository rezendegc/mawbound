# Technical design

## Why this stack
The game is mostly bullets, numbers and menus. TypeScript lets the logic be tested without opening the game, and a browser game can be run and inspected by Claude directly. The game ships as a static website: no server, no accounts.

## Layout
```
src/core/    pure logic: rng, stats, economy, loot, save, run state, bullet math
src/data/    content: enemies, bosses, patterns, items, upgrades, palette, text
src/game/    Phaser: scenes, player, enemies, bullet renderer, effects
src/ui/      HUD and town panels
scripts/     make-sprites.mjs, sim.ts
tests/       Vitest, core and data only
```
Dependencies go one way: `ui` and `game` use `core` and `data`; `core` uses only types from `data`.

## Bullets
Struct-of-arrays pool (typed arrays) of 2,000. Movement and circle collision happen in `core`, so they can be tested. One renderer draws the live ones. No allocation per frame.

`Field` (`src/core/field.ts`) holds the bullets, the areas (ground and big attacks) and the running pattern, and applies hits, graze and Burst. It moves in fixed 1/120 s steps, so a seed gives the same attack at any frame rate. In `src/game/`, `Combat` puts the player, a `Field` and all drawing together; every fighting scene uses one.

## Pattern format
Bosses are data. A boss is a list of phases, each phase a list of steps:
```ts
{ do: 'telegraph', shape: 'cone', time: 0.7 }
{ do: 'fan',  count: 5, spread: 60, speed: 80, aim: 'player' }
{ do: 'ring', count: 24, gap: 40, speed: 75, repeat: 3, every: 0.5 }
{ do: 'open', time: 2 }
```
Step types are the names in `docs/design/mechanics.md` (projectile patterns, ground attacks, big attacks), plus `telegraph, move, together, custom, wait, open, setpiece` (`summon` is not built yet). `together` plays several lists at once. Exact fields: `src/data/pattern-types.ts`. Practice versions of all attacks: `src/data/patterns/`. Patterns are built from a few emitters (angle, count, speed curve, turn rate), not one class each. A boss that needs something unique registers one custom step. This makes later bosses cheap: about 100 lines of data each. How to add one: `src/data/bosses/README.md`. `BossFight` (`src/core/bosses/fight.ts`) runs the phases.

A test runs every boss pattern headlessly and fails if an attack has no telegraph, if a phase has no opening, or if live bullets exceed 1,500. It also runs a simple dodging bot at base stats: if the bot finds no safe path, the pattern is unfair. Call `testFairness(patterns)` from `tests/helpers/fairness.ts`, in its own test file so the files run side by side.

## Set pieces
Rules in `src/core/setpieces/` (a subclass of `SetPiece`: intro, play, outro, done), drawing in `src/game/setpieces/`, one case each in `modules.ts`. Results are `failed`, `passed` or `perfect`. While active, it owns input and camera; `leeches` leaves the player free. A boss starts one with data, and its `PatternRunner` waits until `resume` is called:
```ts
{ do: 'setpiece', id: 'lanes', chart: 'easy' }
```
A chart carries its layout and bpm, because it is written to one loop (`src/data/loops.ts`).
Charts are text, one line per beat, one character per square, so they are cheap to write and review:
```
x.x.x     x = red    . = free    G = gold
..G..     = = long red           S = striped, dash (SSSSS)
xx.xx     cross order: left, up, center, down, right
```
`lanes` runs on a beat clock tied to the audio clock, never on frame count. A test searches every chart for a path with at most one step per beat.

## Practice menu (development builds only)
On the title screen: play any pattern, enemy, set piece or boss phase directly. This is how the user judges feel without replaying a run.

## Save
One JSON object with a `version`, in localStorage, with export and import as text. Saved when a run ends and after each purchase.

## Browser rules
- Desktop browsers with keyboard and mouse or gamepad: current Chrome, Edge, Firefox and Safari. Phones and tablets are supported too, in landscape, with on-screen controls.
- Touch mode is on when the primary pointer is coarse (`game/touch/mode`, decided once), so a laptop with a touch screen stays a desktop. Pure parts: `core/touch`; sizes and places: `data/touch`; controls are page elements (`game/touch/overlay`, styles in `index.html`). The picture fills the screen (`core/touch` `touchZoom`), keeps clear of notches, and the page does not scroll, zoom or open a long-press menu. Upright, it asks to be turned and a fight pauses; a tap plays on letterboxed, since a frame around the game may not turn. It also runs in a sandboxed frame: sized from the frame, and storage, clipboard or gamepads may be refused.
- First load under 10 MB; maps after the first load their art and music on demand.
- Sound starts only after a click or key press, so the title screen asks for one. The beat clock starts after that.
- Pause when the tab loses focus. `lanes` resumes with a 1-bar count-in.
- Block the right-click menu, page scrolling and Space scrolling over the game. Never bind Ctrl combinations: Ctrl+W closes the tab.
- Browsers can delete saved data. Offer save export after each boss win.

## Debug hook (development builds only)
```ts
window.__game.state()              // small JSON: scene, hearts, focus, gold, bullets, fps
window.__game.goto(scene, params)  // e.g. goto('boss', { id: 1 }), goto('prologue', { phase: 1, practice: true })
window.__game.give({ gold: 500 })   // also xp, upgrade; save.export() / save.import(text)
window.__game.god(true)
window.__game.maw(5)               // town with the Maw at stage 1-7, or 8 for after the ending; the save is not changed
window.__game.step(seconds)        // advance the simulation deterministically
```
Test keys, also development only (`src/game/cheats.ts`):

| Where | Keys |
|---|---|
| Run | N ends the wave, M ends the arena or takes the first door |
| Boss, prologue, ending | N or M ends the phase, or skips the talking or the credits |
| Town | 1-7 shows that Maw stage (not saved), O opens the checkpoint and boss gate of every map, G gives 1,000 gold (both saved) |

Use this to verify work instead of playing through the game with screenshots.
