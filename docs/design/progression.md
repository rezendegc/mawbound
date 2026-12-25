# Progression, loot and economy

Starting values, to be tuned with `npm run sim` (see Targets).

## Skill first
The game is hard, and the player gets better more than the character does. These limits are fixed; tune everything else around them.
1. A player with only the starting dagger and Dash can beat every boss. It just takes longer, at most 1.25x as long.
2. No kit, not even the best one, raises win chance against a boss by more than **40 points** over an empty kit, at any skill level. A normal kit is worth **20-33 points from map 4 on**, and little before that. That means at most **+30% damage from everything together**, plus one heart. A test enforces it.
3. Power buys **shorter fights and new options**, not permission to stop dodging. No upgrade, item or talent gives damage reduction, regeneration in fights, or permanent invulnerability.
4. **Only one extra heart counts against a boss** (5 in total). The rest (up to 7) only count in the arenas. That one heart alone is worth about 19 points, so it is the biggest single upgrade.

The damage is split: Might 15%, Haste 6%, damage affixes 2%, attack speed affixes 2%, talents 2%. Item tier and forging never add damage. Expected DPS grows about 1.027x per map from the dagger's 32.

## Training yard (gold)
Cost of the next level: `base x growth^level`.

| Upgrade | Per level | Max | Base | Growth |
|---|---|---|---|---|
| Dash (unlock) | - | 1 | 30 | - |
| Might | +3% damage | 5 | 50 | 2.00 |
| Haste | +2% attack speed | 3 | 80 | 2.50 |
| Swiftness | +2 px/s move speed | 10 | 50 | 1.50 |
| Dash recovery | -0.05 s cooldown | 10 | 60 | 1.50 |
| Extra dash | +1 charge | 1 | 4000 | - |
| Vitality | +1 heart; only one extra counts against bosses | 2 | 300 | 4.00 |
| Focus | +3% Focus gained | 10 | 80 | 1.50 |
| Fortune | +4% gold | 10 | 70 | 1.45 |

**XP:** 10 per arena cleared and 50 per boss win, x1.2 per map; level n costs `40 + 10n`. Kept on death; a lost gate fight gives a little for the health removed. **XP levels** give one talent point each, up to level 30. Three branches of 10: *Edge* (close range), *Drift* (dash and graze), *Arcana* (spells and range). Free respec. Talents change *how* you play; all of them together add at most 2% DPS.

## Equipment
Five slots: weapon, armor, boots, charm, relic. Items are mostly about style: a new way to use a dash, a graze or a Burst. Affixes are small and capped in total across everything worn: damage 2%, attack speed 2%, move speed 4%, Focus 10%, gold 20%. A higher tier unlocks new effects, not bigger numbers. Armor gives at most 1 heart, under the same boss limit. Unique effects must not add steady damage either. Every item, even a common one, has a small trait of its own; epic and legendary traits change how you play. The items are in `src/data/items/`.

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
- Duplicates and unwanted items become **dust**. Dust plus the slot's material (see `town.md`) crafts a *chosen* item from a pool you have opened, so bad luck has an end.
- Opening takes under 2.5 s and can be skipped. Rarity color is revealed before the item.

Cosmetics: capes, hats, dash trails, hit effects, bell sounds, town banners. No stats.

## Gold
A full clear pays `100 x 1.4^(map-1)`. Each arena is worth 15% and the boss 25%, so a failed run pays for what was cleared. The very first run always pays at least 30 gold (the price of Dash). Starting at the boss gate pays 40% for a win, and up to 20% for a loss, in proportion to the health you removed.

Door rewards come on top, paid when the door is taken: gold adds 10% of a full clear, heart restores 1, material gives 2 (one wood, one ore).

## Depth tiers
After beating a boss, its map gets Depth 1-10. Each level: +5% enemy health, +15% gold, better box odds, and one modifier (an extra arm on spirals, faster songs, shorter openings, no hearts, and so on). Difficulty comes from the modifiers. It is optional and never required for the story.

## Targets for the simulator
Model learning, not only stats. Players take fewer hits with each attempt, and a kit only makes the fight shorter. The first attempt wins about 5% of the time against boss 1 and about 1% against Vael.
- Attempts per boss match the table in `maps.md`, for about 8-12 hours to the ending.
- Something affordable after at least 80% of sessions of 3 attempts.
- About half of the Training yard, by gold cost, is bought by the ending.
- With an empty kit, attempts needed go up by no more than half.
