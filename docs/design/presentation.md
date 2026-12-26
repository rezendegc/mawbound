# Art, audio, UI, accessibility

## Art
- One 32-color palette for the whole game, in `src/data/palette.ts`. Backgrounds stay dark and low-saturation so bullets stand out.
- Sizes: player 16x24, enemies 16-32, bosses 48-96, bullets 6-12, icons 16.
- The player is an archer’s figure in a blue feathered hat and coat with a gold band (the weapon is whatever they carry). The First Dawn look is the same in gold and white.
- Art in use: CC0 packs (`docs/CREDITS.md`) for the player, king, townsfolk, most enemies, floors, walls and town buildings; bosses and a few objects are still text grids. Floor patterns are drawn thin, in the map's own dark colors.
- Animation: 4-frame walk, 2-frame idle, 3-frame attack. Sell impact with effects, not frame count.
- **Stage 1, placeholders:** `scripts/make-sprites.mjs` turns text grids plus the palette into PNG atlases. Good enough until the game is fun.
- **Stage 2, real art:** swap atlases with the same names and sizes. Use a CC0 pack, a commissioned artist, or your own work. Record source and license in `docs/CREDITS.md`.

## Impact
No hit stop on swings (it read as the game stalling), white flash, damage numbers, knockback on small enemies. No screen shake on ordinary hits; 1 px on Burst and big boss moments, 2 px when the player is hit, fading out in 0.12 s. When the player is hit: no freeze, red edge flash, nearby bullets cleared within 32 px.

## Audio
Sound effects are generated in code at first. Priority order: dash, graze tick, hit, player hurt, telegraph, Burst, box opening. One music track per map in 2 layers, with the second added in boss fights. Rhythm sections need a track with a fixed tempo and a clear beat; the chart is written to it. Graze ticks rise in pitch with a streak.

## UI
- Desktop fight HUD: hearts top left, Focus bar under the player, dash pips beside it, boss health along the bottom. Nothing else.
- Town menus: one panel at a time, usable with keyboard or gamepad alone.
- Always show the change an item or upgrade makes ("DPS 42 -> 47").

## Touch (phones and tablets)
- Left thumb: a joystick that sits where the thumb lands. Right thumb: dash, Burst and each owned ability (heavy strike, weapon swap, parry, spell, Dawn), with its cooldown or Focus cost, red and dashed while Vael holds it. Pause top right.
- The player attacks all the time, the way they last moved. No attack button, no aiming. Heavy strike is held on its own button.
- `lanes` and `cage` replace the joystick with arrows; `rally` shows only Parry. Town: joystick, ENTER, KIT, MENU. Menus are tapped, with BACK and -/+ buttons; dialogue and credits have SKIP.
- The HUD ability list is replaced by the buttons, and the boss bar moves to the top. Options that only concern keys (CONTROLS) are hidden.
- OPTIONS has FULL SCREEN on the title and in town, not in a paused fight. Once on, it stays on during fights. Browsers turn it off when the page closes, so it is not a saved option.

## Accessibility (part of version 1)
Game speed 70-100%, extra hearts, screen shake slider, flash reduction, bullet outline strength, three bullet color sets, always-visible hitbox, remappable controls, hold instead of mashing in `cage`, audio delay calibration for `lanes`, wider timing in `lanes`. None of these disable rewards.

Settled when built (step 14): extra hearts are 0-5 and toggling them never heals. Game speed also slows the `lanes` song. Hold to attack is a Training yard upgrade, not an option (`progression.md`); with it, Heavy Strike is charged on its own button (V), which also works without it. Options are kept in the browser apart from the save, so a new save or an import does not change them. Volume and mute never stop the beat clock.
