# Map N (run once per map: `/step map 2` to `/step map 6`)
**Model:** Sonnet, medium effort for maps 2, 3 and 5. **Opus, medium effort for maps 4 and 6.** **Needs:** 09, and the previous map.
**Read:** the row and boss entry for map N in `docs/design/maps.md`, the mechanics it names in `docs/design/mechanics.md`, `src/data/bosses/README.md`, the N-th boss rows in `docs/design/combat.md` (Weapon families, Abilities) and `story.md` (Maw stages).

Build map N as data, following map 1: tiles, 6 arena layouts, its regular enemies, one arena that introduces the set piece, its boss in three phases with set pieces, the unlock granted, the Maw stage change, and 2-3 lines from the king or townsfolk. Set pieces this map uses that do not exist yet are built here as reusable modules and added to the practice menu. Write `lanes` charts to the music, and give each a figure that repeats and then varies.

**Done when:** the fairness test passes; a simulated player deals the boss's health within 15% of its target time; every new chart passes the path test; beating it moves the town to the right stage. Tell me what to playtest.
