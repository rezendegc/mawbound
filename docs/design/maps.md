# Maps and bosses

Names in `code` are defined in `mechanics.md`.

## Shape of a run
Five short arenas (about 3 minutes), then the boss. After each arena, pick one of two doors with the reward shown: gold, material, heart, event, or caged helper.

**Checkpoints:** one after every third arena, never after the last (5 arenas: after 3; 9 arenas: after 3 and 6). Clearing it is enough; from then on a run can start at the next arena, with full hearts. Skipped arenas pay nothing.

**Boss gate:** once you have *reached* a boss, you can start at its door from then on, and retry straight from the defeat screen. Learning a hard boss must never mean replaying the arenas. Clearing arenas is still the way to earn gold, materials and hearts.

**On death:** keep all gold and XP, keep half the materials gathered. Boss boxes only come from a win.

| # | Map | Idea taught | Regular enemies | Boss |
|---|---|---|---|---|
| 1 | Hollow Meadow | Read telegraphs, choose targets | Boar (Charger), Sprout (Shooter, `fan`), Crow healer (Healer), Mole (Digger) | Old Thresher |
| 2 | Drowned Mine | Rings, waves, dash timing | Crab (Stomper), Lampfish (Shooter, `ring`), Netter (Snatcher), Shell guard (Shield) | Lanternmaw |
| 3 | Ember Foundry | Dangerous floor, positioning | Slag (Bomber), Turret (`sweep`), Bellows imp (pushes you), Smelter (Caster) | The Bellows |
| 4 | Glass Orchard | Bouncing shots, restraint | Prism (Shooter, `split`), Thornback, Glass boar (Charger, bounces twice), Watcher | The Twin Gardeners |
| 5 | Clockwork Chapel | Rhythm, changing speed | Pendulum (`sweep` on the beat), Ticker (Shooter, `stopgo`), Acolyte (Healer), Bell ringer (Stomper on the beat) | The Metronome |
| 6 | Starless Library | Everything combined | Ink blot (weak `fan`, then becomes the last enemy killed), Page storm (Shooter, `flower`), Censor (`safezone`), Binder (Snatcher) | Your Shadow |
| 7 | The Swallowed Plaza | Mastery | None | Vael |

One arena per map is a mini set piece that introduces what its boss will use.

## Bosses
Three phases unless noted, starting at 100%, 65% and 30% health. Changing phase clears all bullets. One heart drops at the start of the last phase.

**1. Old Thresher**, a scarecrow with a scythe. *Teaches the basics honestly.*
- P1: `fan`, then `footfall` as roots chase your feet. His scythe sticks in the ground (opening).
- Set piece: `leeches`. Crows attach to him; hitting him feeds him.
- P2: `wave` from each scythe swing, then rows of wheat with gaps (`tide`), then a `fan` over the wheat. Not `wave` over `tide`: both are big attacks.
- P3: slow single-arm `spiral` while walking at you, with `boulder` hay bales, then with `footfall`.

**2. Lanternmaw**, an anglerfish that carries the only light. *First rhythm boss.*
- P1: `ring`, `shockwave` from each landing, thrown `cage` nets.
- Set piece: `lanes`, Row, 100 bpm. It swims up to the surface and spits to the beat.
- P2: puts out its light; `homing` orbs glow, the boss does not. First `surge`.
- P3: `counterspiral` from two lanterns; breaking one stuns it.

**3. The Bellows**, a living furnace fixed to the wall. *The floor is the enemy.*
- P1: `sweep` lasers and `eruption`.
- P2: inhales and exhales, pushing you and the `rain` of embers.
- Set piece: `chase` along a conveyor belt with a crusher behind.
- P3: `shrink` to 60% of the arena, `checker` floor, `star` volleys.

**4. The Twin Gardeners**, two bodies, one health bar. *Choose who to hit.*
- P1: one plants `mirrors`, one fires `bounce` shots. The one glowing green heals if hit (up to 3% of the health per glow), and they swap.
- Set piece: `mirror`.
- P2: `boomerang` shears from both sides, `crack` lines. One is still green.
- Set piece: `rally`, with both twins returning the orb.
- P3: joined by a beam that turns as a `sweep`, with `flower` patterns, then shears. Nobody is green.

**5. The Metronome**, a clock face. *The main rhythm boss.* Everything lands on the beat, and must be readable with the sound off.
- P1, 110 bpm: `star` on each beat, `stopgo` on the off-beats.
- Set piece: `lanes`, Row, 120 bpm.
- P2, 120 bpm: clock hands as two `sweep`s of different speeds with one `shockwave`, then `shockwave` alone on each bar.
- Set piece: `lanes`, Cross, 130 bpm.
- P3, 130 bpm: `spiral` that reverses direction on the bar.

**6. Your Shadow**, the prologue champion. *Beat the way you used to play.*
- P1: your dash, dagger, spear and Burst. Your hits charge its Burst, shown as a ring around it, unless they land in an opening, so spamming feeds it. No damage is lost. `star` volleys between the strikes.
- Set piece: `cage`, then `rally`.
- P2: glaive as `boomerang`, staff as `snake`, plus `freeze`: it walks up to you while you may not move, then cuts.
- P3: one signature move from each earlier boss, in order (`wave`, leap and `shockwave`, `sweep` with `eruption`, `mirrors` with `bounce`, the clock's `spiral`), ending with 8 bars of `lanes`, Row, 130 bpm.

**7. Vael.** The prologue uses phases 1-2. The finale has four phases, at 100%, 70%, 40% and 15% health.
- P1, Hollow Hands: `counterspiral`, `footfall`, wide `wave`s.
- Set piece: `lanes`, Row, 130 bpm, 12 s. Also in the prologue, as a taste of what is coming.
- P2, Theft: locks one of your abilities for 10 s at a time (heavy strike, parry, spells or Dawn; never the dash, which some attacks need); `cage`; `leeches` shaped like townsfolk.
- P3, The Maw: `sequence` first, then `shrink` with `star`, pieces of earlier maps falling from the top wall as `boulder`s with `fan`, `ring` over `crack`s, and `sequence` again. Helpers assist here.
- Set piece: `lanes`, Row, Cross, Row, 150 bpm, 19 s.
- P4, Hollow: no gimmicks, no set pieces. Three patterns, very dense, that you can only beat by dodging well: `counterspiral`, `ring`, `snake`.
- There are no arenas: the gate leads straight to him, also after a loss.

## Boss health
`expected DPS x 0.5 uptime x target seconds`. Expected DPS is `32 x 1.027^(map-1)`: the starting dagger, plus the little a normal kit adds. Computed by `bossHealth`.

| Boss | 1 | 2 | 3 | 4 | 5 | 6 | Vael |
|---|---|---|---|---|---|---|---|
| Target seconds | 90 | 90 | 105 | 120 | 135 | 150 | 240 |
| Health | 1,440 | 1,479 | 1,772 | 2,080 | 2,403 | 2,742 | 4,506 |
| Attempts to win, typical | 3-6 | 5-8 | 8-12 | 10-15 | 10-15 | 15-20 | 20-30 |

Prologue Vael ends at 40% of the finale health and every hit costs 2 hearts. The champion has 6 hearts and every upgrade, so it is about 2.5 minutes with room for 2 mistakes. Target: under 5% of first-time players win.
