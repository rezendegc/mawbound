# Story and structure

Working title: **Mawbound**. City: Dawnmere. Ruler: King Aldren. Villain: Vael, the Hollow Mage. The portal is called **the Maw**.

## Pitch
You lose everything in the first fight, then earn it back one boss at a time while a portal eats the town you come home to.

## Pillars (use these to settle design arguments)
1. **Dodging is attacking.** Near-misses charge your damage. Never reward hiding in a corner.
2. **Every run moves something forward.** A loss still buys an upgrade.
3. **Skill beats gear.** Every boss can be beaten with the starting kit. Gear makes it somewhat easier and gives you new ways to play.
4. **Always something new.** Each map brings attacks, enemies and rule changes the player has not seen.
5. **The town is the progress bar.** The Maw's size, not a menu, shows how far you are.

## Beats
| # | Beat | What happens |
|---|---|---|
| 0 | Prologue | You are the king's champion at full power, fighting Vael in the plaza. All abilities, best gear, only brief control hints. Most players lose. |
| 0a | Loss | Vael tears out your gear and abilities one by one, shown on the HUD as each slot empties. The Maw opens where you fell. |
| 0b | Win (hard, possible) | Vael dies laughing and the death-curse does the same thing. You keep a unique cape and title, "First Dawn", and later dialogue acknowledges it. The story continues either way. |
| 1 | The king | Aldren: the bell tower can pull you back from the Maw each time you fall, but every toll cracks the bell. This is the last chance. |
| 2 | Maps 1-3 | Each boss was given a piece of your stolen power. Beating it returns that ability. The Maw grows after each kill and nobody can say why. |
| 3 | Twist, after map 4 | The guardians were not guarding the Maw, they were **plugging** it. Each kill widens it. Aldren knew: without your power back, nobody beats Vael, so he let the town pay for it. |
| 4 | Maps 5-6 | You go on knowing the cost. Townsfolk react: some are angry, some volunteer. |
| 5 | Map 6 boss | Your Shadow: the prologue you, wearing your stolen set and using your moves. |
| 6 | Finale | Only the keep is left. Vael fights you in the swallowed plaza, the same arena as the prologue, now in ruins. Hired helpers each step in once. Unlimited retries. |
| 7 | Ending | The Maw closes and gives back what it swallowed. The town returns district by district during the credits. |

## Maw stages
The stage equals bosses beaten + 1. Services are never lost: keepers of swallowed buildings move to tents at the keep.

| Stage | When | What the Maw takes |
|---|---|---|
| 1 | After prologue | The plaza fountain |
| 2 | Boss 1 | Market street; the merchant moves to a tent |
| 3 | Boss 2 | Old Woods becomes *frayed* (see `town.md`) |
| 4 | Boss 3 | The forge; the smith moves to a tent |
| 5 | Boss 4 | Quarry becomes frayed |
| 6 | Boss 5 | Garden becomes frayed, the houses are gone |
| 7 | Boss 6 | Everything but the keep. The final gate opens |
| After the ending | Vael | Nothing: all of it is back, and a scar is left |

## Told so far
All text is in `src/data/story.ts`: Vael before and after the prologue, the king afterwards (one version per outcome), the king after bosses 1-4 (after boss 4 he confesses: beat 3), two townsfolk with the king after boss 5 (beat 4), the smith and the king after boss 6 (beat 5), Vael before the last fight and after it (beat 6), and the king as the Maw closes and again when you are home (beat 7). The king repeats his story at the keep.

`DAWN_SCENES` holds the other words for who won the prologue: every scene after it has some. The credits are in `src/data/ending.ts`; each page names what comes back.

## Tone
Dry and warm, not grimdark. Dialogue: at most 3 boxes of 90 characters per scene, always skippable.

## Postgame
Depth tiers for every map (`progression.md`), boss rush, and a rematch of the prologue with the gear you really earned.
