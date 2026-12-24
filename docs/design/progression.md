# Progression, loot and economy

Starting values, to be tuned with `npm run sim` (see Targets).

## Skill first
The game is hard, and the player gets better more than the character does. These limits are fixed; tune everything else around them.
1. A player with only the starting dagger and Dash can beat every boss. It just takes longer, at most 3x as long.
2. The expected kit for a map raises an average player's win chance by **at most 15 points** over an empty kit.
3. Power buys **shorter fights and new options**, not permission to stop dodging. No upgrade, item or talent gives damage reduction, regeneration in fights, or permanent invulnerability.
4. The best possible kit never gives more than 7 hearts.

Expected DPS grows about 1.18x per map: 1.10x from item tier (tier = map number, base `20 x 1.10^(tier-1)`, so the starting dagger does 32 DPS) and 1.07x from upgrades, forging and affixes together.

## Training yard (gold)
Cost of the next level: `base x growth^level`.

| Upgrade | Per level | Max | Base | Growth |
|---|---|---|---|---|
| Dash (unlock) | - | 1 | 30 | - |
| Might | +2% damage | 15 | 40 | 1.25 |
| Haste | +1% attack speed | 10 | 60 | 1.30 |
| Swiftness | +2 px/s move speed | 10 | 50 | 1.35 |
| Dash recovery | -0.06 s cooldown | 10 | 60 | 1.35 |
| Extra dash | +1 charge | 1 | 2500 | - |
| Vitality | +1 heart | 2 | 500 | 4.00 |
| Focus | +3% Focus gained | 10 | 80 | 1.30 |
| Fortune | +4% gold | 10 | 70 | 1.30 |

**XP:** 10 per arena cleared and 50 per boss win, x1.2 per map; level n costs `40 + 10n`. Kept on death; a lost gate fight gives a little for the health removed. **XP levels** give one talent point each, up to level 30. Three branches of 10: *Edge* (close range), *Drift* (dash and graze), *Arcana* (spells and range). Free respec. Talents change *how* you play; all of them together add at most 5% DPS.

## Equipment
Five slots: weapon, armor, boots, charm, relic. Items are mostly about style: a new way to use a dash, a graze or a Burst. Affix values are small (2-4% each), and armor gives at most 1 heart.

| Rarity | Chance | Affixes |
|---|---|---|
| Common | 55% | 0 |
| Uncommon | 27% | 1 |
| Rare | 12% | 2 |
| Epic | 5% | 2 + a unique effect |
| Legendary | 1% | 3 + a unique effect that changes a rule |

Example legendary effects: *dash leaves a blade trail*; *Burst refunds 50 Focus if it clears 20 bullets*; *at 1 heart, graze range doubles*.

**The Dawn Set** (the prologue gear) is dropped whole by Your Shadow on the first kill, not random.

## Boxes
| Box | Source | Contains |
|---|---|---|
| Boss box | Every boss win; two on the first | Equipment from that boss's pool, at that map's tier |
| Merchant box | Gold; 3 in stock, refreshed every 3 runs | Equipment from any beaten map |
| Style box | Style tokens: no-hit phases, achievements, bounties | Cosmetics only |

- **Never sold for real money.** Odds are shown on the box.
- Never mix cosmetics into an equipment box.
- Safety net per box type: Epic or better at least every 12 boxes, Legendary at least every 60. Show the counter.
- Duplicates and unwanted items become **dust**. Dust plus materials crafts a *chosen* item from a pool you have opened, so bad luck has an end.
- Opening takes under 2.5 s and can be skipped. Rarity color is revealed before the item.

Cosmetics: capes, hats, dash trails, hit effects, bell sounds, town banners. No stats.

## Gold
A full clear pays `100 x 1.4^(map-1)`. Each arena is worth 15% and the boss 25%, so a failed run pays for what was cleared. The very first run always pays at least 30 gold (the price of Dash). Starting at the boss gate pays 40% for a win, and up to 20% for a loss, in proportion to the health you removed.

Door rewards come on top, paid when the door is taken: gold adds 10% of a full clear, heart restores 1, material gives 2.

## Depth tiers
After beating a boss, its map gets Depth 1-10. Each level: +5% enemy health, +15% gold, better box odds, and one modifier (an extra arm on spirals, faster songs, shorter openings, no hearts, and so on). Difficulty comes from the modifiers. It is optional and never required for the story.

## Targets for the simulator
Model learning, not only stats. Win chance against a boss starts near 5% and climbs with each attempt; the kit moves it by at most 15 points (rule 2 above).
- Attempts per boss match the table in `maps.md`, for about 8-12 hours to the ending.
- Something affordable after at least 80% of sessions of 3 attempts.
- About half of the Training yard is bought by the ending.
- With an empty kit, attempts needed go up by no more than half.
