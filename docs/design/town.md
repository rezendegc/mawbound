# Town and helpers

One screen the player walks around in, Maw at the center. Everything is reachable in under 5 s. A town visit should take 30-90 s between runs.

## Places
| Place | Use | Available |
|---|---|---|
| The Maw | Pick a map and enter | Start |
| Training yard | Permanent upgrades, talents | Start |
| Keep | King, story, bounties | Start |
| Merchant | Merchant and style boxes, sword | Start |
| Tavern | Hire and assign helpers | Boss 1 |
| Forge | Improve gear +1 to +10, craft, turn items to dust | Boss 1 |
| Alchemist | One flask per run: 1 heart, 50 Focus or bonus gold | Boss 2 |

## Helpers
Hire up to 8. The first costs 100 gold, each next one 1.35x more. The one waiting at the tavern has a name, a job (woodcutter, miner, herbalist, scholar) with skill 1-5, and one trait. Numbers and the 12 traits are in `src/data/helpers.ts`. Portraits are not drawn yet.

| Site | Job | Resource | Used for |
|---|---|---|---|
| Old Woods | woodcutter | Wood | Weapons and boots |
| Quarry | miner | Ore | Armor |
| Garden | herbalist | Herbs | Flasks, charms |
| Ruins (after boss 3) | scholar | Essence | Relics, forging +7 and above |

**One unit of time: the shift.** A shift passes when a run ends, plus one per 10 real minutes with the game closed, at most 12 per absence. Yield per helper per shift: `2 + skill level`; away from their own job the level counts as 1. Skill rises every 10 shifts worked. Playing is always the faster way. Material doors give wood and ore.

Each site holds 4 helpers. A helper can instead staff a building: forge (-10% cost), alchemist (+1 flask use), merchant (+1 stock at the next refill). Sending one takes two clicks (helper, place); **Repeat last** sends everyone resting back.

## Frayed sites: the management decision
When the Maw reaches a site (`story.md`, Maw stages) it becomes **frayed**:
- Yield is x1.5.
- Each shift, 15% chance that one helper there is pulled in.

A lost helper appears behind a "caged helper" door on the next run: it takes the second door at every choice until taken. Taking it frees the one who has waited longest, with a second, stronger trait (the four that only the Maw teaches). Helpers **never die**, cannot be dismissed and wait as long as needed. So the choice is safe and slow, or richer with a rescue to do.

Shifts that pass while the game is closed count frayed sites as ordinary ones: no extra yield, nobody pulled in. Being away is never punished.

## Forging
Each + makes what is special about the item 3% stronger (+30% at +10): its trait or rule, never its drawback, damage or hearts. Armor that only gives a heart instead widens the circle of bullets wiped when hit. It never fails and never breaks. It costs the slot's material (relics take herbs until the ruins open), grows with level and tier, and +7 and above adds essence. Moving a level onto another item of the same slot costs 20% of the materials. Numbers are in `src/data/forge.ts`.

## Flasks
The alchemist brews one flask for herbs; it is drunk by itself and used up in the run that uses it.
- **Heart:** after an arena, heals 1 lost heart. Never in a boss fight and never above the maximum, so the boss heart limit holds.
- **Focus:** +50 Focus at the start of the next fight.
- **Gold:** +20% gold from the run.

## Finale
Before the last fight, assign helpers to **Stand with you** (in the tavern, after boss 6): one of each job at most, so never more than one extra heart. They do not work while they wait there. Each gives one assist in Vael's third phase, by job, when it is useful and at least 5 s apart: a woodcutter blocks a volley, a miner breaks the closing walls, a herbalist drops a heart once you are hurt, a scholar slows bullets for 3 s. Vael can be beaten with none.

After the ending every building and district is back and nothing is frayed. A small scar is left of the Maw, and every map can still be entered through it.

## Rules
- Nothing decays, and there are no punishments for being away.
- Every timer is counted in runs first, real time second.
- Assigning helpers takes at most 2 clicks, and "repeat last" is one.
