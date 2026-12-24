# 10 Item content
**Model:** Haiku, medium effort. **Needs:** 07.
**Read:** the existing items file in `src/data/` and `docs/design/progression.md` (Skill first, Equipment).

Data only; do not change engine code. Using existing effect types, bring the pool to 90 equipment items (15 per map: 3 per slot) and 40 cosmetics. Names fit the map's theme, at most 24 characters. Descriptions at most 70 characters, dry humor welcome. Keep to the limits in "Skill first": prefer items that change how you play over bigger numbers.

If a good idea needs a new effect type, list it under "Later" in STATUS.md instead of building it.

**Done when:** `npm run check` passes, including a test you add for unique ids, valid effects and full pools per map.
