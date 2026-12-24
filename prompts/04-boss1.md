# 04 Boss framework and Old Thresher
**Model:** Opus, medium effort. **Needs:** setpieces.
**Read:** `docs/design/maps.md` (Bosses, boss 1, Boss health), `docs/design/combat.md` (Hard but fair), `docs/design/mechanics.md` (section 6).

- Boss framework: phases by health, bullet clear on change, openings, health bar, intro and defeat sequence. Bosses are data plus optional custom steps.
- Boss gate: start at the boss once reached, and instant retry.
- Old Thresher, all three phases and his set piece, as the reference example for every later boss.
- Short guide at the top of `src/data/bosses/README.md`: how to add a boss, under 40 lines.

**Done when:** the fairness test passes; `goto('boss', { id: 1 })` works; a simulated player with 50% uptime deals the damage in 65-90 s, not counting the set piece. Tell me the three values that most change difficulty.
