# Combat

All numbers are starting values. They live in `src/data/`, never in logic.

## Screen and player
- Internal resolution 480x270, integer-scaled. Tiles 16 px. Boss arenas about 416x224.
- Player sprite 16x24, **hitbox a 3 px radius circle**, drawn as a bright dot while bullets are near.
- Move 90 px/s, up to about 115. Instant start and stop, no slide. Attacking never slows you.
- Health is **hearts**: 4 at the start, at most 5 in a boss fight and 7 in the arenas. A normal bullet costs 1, a heavy hit 2. 1.0 s of invulnerability after a hit.
- Keyboard and mouse: WASD, aim with mouse, LMB attack (hold: Heavy Strike), RMB parry, F spell, Space dash, Q burst, R Dawn, E swap/interact. Gamepad: twin-stick.

## Dash
64 px in 0.13 s, invulnerable for 0.18 s, cooldown 1.5 s down to 1.0 s, charges 1 up to 2. Not owned at the start of map 1: it is the **first thing the player buys**, for 30 gold, which even a failed first run pays for.

## Focus: the core hook
- **Graze:** a bullet passing within 14 px of the hitbox gives 5 Focus, once per bullet, at most 40 per second. Tiny spark and tick sound.
- Hitting an enemy from under 40 px away gives 3 Focus.
- Focus is 0-100 and does not drain during a fight.
- **Burst** (100 Focus, owned from the start): clears bullets within 48 px and deals 0.9 s of weapon damage.
- Heavy Strike, spells and staffs spend Focus too, so aggressive dodging fuels damage.

## Weapon families
Seconds of weapon damage: abilities are measured in how long normal attacks would need for the same damage, so slow weapons do not get stronger ones. One weapon is taken into a fight, two after boss 2; they are chosen in the kit.

Range increases with each unlock, but damage falls with range, so short weapons stay worth using. Item tier never changes damage.

| Family | Unlocked by | Range | DPS factor | Feel |
|---|---|---|---|---|
| Dagger | Start | 22 px | 1.60 | Fast stabs, the most damage at the closest range |
| Sword | Merchant, 120 gold | 34 px | 1.35 | 120 degree arc, third hit is wider |
| Spear | Boss 1 | 52 px | 1.15 | Thrust, pierces; 70% damage closer than the last 20 px |
| Chain | Boss 2 | 76 px | 1.00 | Slow sweep, erases small bullets it touches |
| Glaive | Boss 3 | 110 px | 0.80 | Thrown, returns, half damage each way; one at a time |
| Staff | Boss 4 | 240 px | 0.75 | Bolts; Heavy Strike costs 20 Focus |
| Grimoire | Boss 5 | Orbit, 60 px | 0.65 | Strikes the nearest enemy every 0.3 s by itself; frees you to only dodge |

## Abilities stolen in the prologue
| Returned by | Ability | Effect |
|---|---|---|
| Boss 1 | Heavy Strike | Hold attack 0.6 s, costs 25 Focus, 1.2 s of weapon damage, longer and wider |
| Boss 2 | Second weapon slot | Swap instantly, once per second; a swap within 0.5 s of a hit gives the next swing +30% |
| Boss 3 | Parry | 0.15 s window, sends bullets up to 4 px back at your aim, 4 s cooldown |
| Boss 4 | Spells | One spell slot, 3 s cooldown: Nova (40 Focus, 80 px blast), Frost Field (35, bullets at half speed for 4 s) or Chain Spark (30, jumps to 3 more) |
| Boss 5 | Blink | Dash crosses rocks and lasers: 0.26 s invulnerable |
| Boss 6 | Dawn (ultimate) | Once per fight: 4 s of double damage and no Focus costs (Burst at most once per second) |

## Hard but fair
Difficulty comes from reading, positioning and rhythm. The player should always know what hit them and what to do next time. Retry takes under 2 s.

Rules for every enemy and boss (mechanics are listed in `mechanics.md`):
1. Every attack has a telegraph: at least 0.6 s in maps 1-3, 0.45 s in maps 4-6, 0.4 s in the finale.
2. Everything can be avoided at base move speed with no upgrades. Only white-striped attacks need the dash, never two within the *base* dash cooldown.
3. Nothing spawns within 40 px of the player. A bullet that appears closer, such as from a `split`, is faded and harmless until it is 40 px away. Exception: bullets fired from an attacker's own body, which its telegraph marks, so hugging a boss is never a safe spot.
4. Each boss pattern ends in an **opening** of 1-2.5 s. Attack uptime for an average player should be about 50%.
5. Bullet colors: enemy = magenta or orange with a white rim; player = cyan; floor danger = red outline that fills up; white stripes = must dash; green beam or glow = hitting it heals. Nothing else uses these colors.
6. Bullet speed 70-90 px/s in map 1, at most 160 in the final fight. Raise density and combination before speed.

## Performance
1,500 live bullets at 60 fps on an average laptop.
