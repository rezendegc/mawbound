# Balance proposal (step 16, all six values applied)

**Result:** the user approved the changes, and all six are in; none was left out. The targets and the simulator's code are unchanged. Rows 3-6 still need a person to judge them.

| Simulator (`npm run sim`) | Boss 4 attempts | Hours | Yard | Sessions with a purchase | Empty kit |
|---|---|---|---|---|---|
| Before | 17 (miss) | 4.7 (miss) | 53% | 89% | +70% |
| After | 14 | 4.7 (miss) | 58% | 91% | +83% |

The rest is the proposal as written before the change, so "now" means before. **There are no new playtest notes**, so every number comes from the economy simulator or from a dodging bot, not from a person. The only playtest was of map 1, before step 07.

How it was tried: each value was changed in memory or in a throwaway copy. Measured again once applied, with the same results. 4 tests that state old prices and payouts were updated.

## Where the missed targets come from

**Hours to the ending: 4.7, target 8-12.** Two causes, and neither is a game value.
1. The simulator is out of date. Corrected, it says about **6 h** (5.3 to 8.8, depending on its guesses about arena time, town time and how often people replay arenas):
   - It gives map 7 five arenas, which do not exist. That also invents a third of all gold.
   - It counts 3 minutes for the arenas of a run. The bot needs 4.7 on average, plus the opening set piece.
   - It leaves out set pieces in boss fights: 11 to 37 s, and 113 s for Vael.
2. The target contradicts the attempts table. The middle of the table is 88 attempts, so 8 h needs 5.5 minutes per attempt, with a boss gate made for quick retries.

**Boss 4: 17 attempts, target 10-15.** The extra heart decides it. Boss 4 assumes the player has it, but only 39% do, because hiring is cheaper and gets bought first. Part of the miss is counting: deaths in the arenas count as boss attempts. Corrected, it is 14, with 66% having the heart.

**Hidden by the wrong map 7:** without the invented gold, 38% of the yard is bought (target about half, accepted from 40%) and 78% of sessions have a purchase (target 80%).

## Proposed values

Rows 4 and 5 use the dodging bot reacting 5 times a second, so that it makes mistakes. Fight times are shares of the planned time.

| # | File and value | Now | Proposed | Reason | Expected effect | Who can judge |
|---|---|---|---|---|---|---|
| 1 | `upgrades.ts` Vitality `base` | 300 | 200 | The heart is worth 19 points and comes too late | 93% have it at boss 4 (was 66%); attempts 14 to 12. The second heart drops from 1,200 to 800 gold | Simulator |
| 2 | `run.ts` `gateLoss` | 0.2 | 0.3 | Learning a boss pays too little to buy anything | Yard 38% to 43%, sessions with a purchase 78% to 83% | Simulator |
| 3 | `run.ts` material door `amount` | 2 | 12 | A door gives 4% of what helpers bring in a run, so it is never the right pick | Doors give 6% of all materials instead of 1%; forge levels 33 to 34 of 50 | **Person**: is the door tempting? |
| 4 | `weapons.ts` Glaive `dpsFactor` | 0.9 | 0.8 | At full range it is hit 4.9 times a fight, the sword 17.3, and is only 30% slower | Fights 12% longer, still safe. The bot still beats Vael on 12 of 12 seeds | **Person** |
| 5 | `abilities.ts` `SPELL_COOLDOWN` | 1 s | 3 s | Up close, Focus fills so fast that Nova halves bosses 5-7: 0.27-0.38 with a dagger, 0.58-0.69 without spells | 0.36-0.43 with a dagger; sword and staff barely change | **Person**: do spells still feel strong? |
| 6 | `maps/foundry.ts` `budgets` | 1-3 mixed waves per arena | One more each: 6, 8, 10, 11, 12 | Map 3 is half as long as the others: 2.4 minutes for the bot, 4.7 on average | 3.3 minutes; hits taken 5.8 to 8.6 | **Person**: mixed waves have no fairness test |

All together, in the corrected simulator: attempts 4, 5, 8, 12, 11, 15, 22 (all in range), 6.0 h, yard 43%, sessions 83%.

## Targets to change rather than the game
- **Hours: from 8-12 to 5-8.** Reaching 8 would mean more attempts than the table allows, or longer walks back to a boss. Both are padding. Depth, bounties and the boss rush already serve players who want more.
- **Empty kit: from "no more than half" to "at most double" the attempts** in `progression.md`. The simulator already uses 100%, since gear was made stronger after the playtest. Now 70%; corrected 90%, and 94% with this proposal. The risk of change 1: players who save for the heart first reach 101-105% and beat boss 3 in 6 attempts (target 8-12). Gear should not get any stronger.

## Still open: correct the simulator (not game values)
No arenas on map 7; 5 minutes of arenas; set piece times; arena deaths apart from boss attempts; real loot. Changes 1 and 2 are tuned for this version: in the old one the yard goes to 58%, close to its limit of 60%.

## Tried and left out
- **Staff:** no change. It is hit less than the sword but needs 1.5 to 1.7 times as long. The old warning (glaive 0.88, staff 0.75) measured being in reach, not hits landed.
- **Glaive range 110 to 80-100:** more risk, as wanted, but the bot then loses to Vael on half the seeds or more.
- **Dearer helpers:** boss 4 stays at 14, with a quarter fewer materials. **More gold per map (1.4 to 1.45):** works, but change 2 does it alone.
- **Extra dash (4,000 gold):** nobody in the simulator ever buys it, even at 2,000, because it buys the cheapest thing first. Ask a player.

## What to look at when playing
1. Boss 1 or 2 with the dagger: is the fight too short? The bot stays close and needs 0.68 and 0.47 of the planned time. If you do too, boss health is the next thing to raise.
2. Boss 4 with the glaive from far away: is it dull and safe?
3. Boss 5 with Nova up close: does the boss melt?
4. How long the five arenas take on maps 1 and 3.
