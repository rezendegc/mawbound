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
Hire up to 8. The first costs 100 gold, each next one 1.35x more. Each has a name, a portrait, one job skill (level 1-5, improves by working) and one trait.

| Site | Resource | Used for |
|---|---|---|
| Old Woods | Wood | Weapons, buildings |
| Quarry | Ore | Forging, armor |
| Garden | Herbs | Flasks, charms |
| Ruins (after boss 3) | Essence | Relics, forging +7 and above |

**One unit of time: the shift.** A shift passes when a run ends, plus one per 10 real minutes away, at most 12 stored. Yield per helper per shift: `2 + skill level`. Playing is always the faster way.

Each site holds 4 helpers. A helper can also staff a building: forge (-10% cost), alchemist (+1 flask use), merchant (+1 stock).

## Frayed sites: the management decision
When the Maw reaches a site (`story.md`, Maw stages) it becomes **frayed**:
- Yield is x1.5.
- Each shift, 15% chance that one helper there is pulled in.

A lost helper appears behind a "caged helper" door on the next run. Freeing them brings them back with a second, stronger trait. Helpers **never die** and wait as long as needed. So the choice is safe and slow, or richer with a rescue to do.

## Forging
Each + improves what makes the item special (range, duration or size of its effect), never its damage. It never fails and never breaks. Cost rises with tier and level; +7 and above needs essence. Moving an item's level to another of the same slot costs 20% of the materials.

## Finale
Before the last fight, assign helpers to **Stand with you**. Each gives one assist in Vael's third phase, by job: a woodcutter blocks a volley, a miner breaks a wall, a herbalist drops a heart, a scholar slows bullets for 3 s. Vael can be beaten with none.

## Rules
- Nothing decays, and there are no punishments for being away.
- Every timer is counted in runs first, real time second.
- Assigning helpers takes at most 2 clicks, and "repeat last" is one.
