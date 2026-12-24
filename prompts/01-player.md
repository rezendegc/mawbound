# 01 Player feel
**Model:** Opus, medium effort. **Needs:** 00.
**Read:** `docs/design/combat.md` (Screen and player, Dash, Weapon families), `docs/design/presentation.md` (Impact).

Build the player in one test arena with a training dummy: movement, aim, hearts, invulnerability, dash, the dagger and the sword, and hit impact. Keyboard and mouse plus gamepad.
- Weapons are data plus one shared melee behavior. The other five families come later, so leave room for range, arc and pierce.
- Buffer inputs for 0.12 s so a dash or attack pressed slightly early still happens.
- `scripts/make-sprites.mjs` and placeholder sprites for player and dummy.
- All values in `src/data/`, so I can tune them.

**Done when:** core tests cover dash timing, invulnerability and hit arcs. Then give me a list of 5 things to feel for while playing and which value changes each.
