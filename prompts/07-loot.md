# 07 Equipment and boxes
**Model:** Sonnet, medium effort. **Needs:** 06.
**Read:** `docs/design/progression.md` (Skill first, Equipment, Boxes).

- Item generation: slot, tier, rarity, affixes. Loot tables, safety-net counters, dust, crafting a chosen item.
- Boss and merchant boxes, opening animation, inventory with comparison, merchant panel.
- 15 hand-made items, at least 3 with rule-changing effects, to prove the effect system. Items change how you play; they must stay inside the damage limits that `tests/progression.test.ts` enforces. Bulk items come in step 10.

**Done when:** a test opens 100,000 boxes and matches the published odds before the safety net, and proves the 12 and 60 limits always hold.
