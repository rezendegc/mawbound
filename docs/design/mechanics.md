# Mechanics catalog

The shared vocabulary for enemies and bosses. Names here are the names used in code. Every mechanic follows **teach, test, twist**: a regular enemy or arena shows it safely, the boss tests it, a later boss combines it with something else.

## 1. Projectile patterns
| Name | Shape | How you beat it |
|---|---|---|
| `fan` | 3-9 bullets in a cone at you | Small sidestep |
| `ring` | Full circle with a gap | Find the gap |
| `spiral` | 1-4 rotating arms | Circle with the arms |
| `counterspiral` | Two spirals turning opposite ways | Move in the diamond gaps |
| `star` | 4-8 directions at once, angle shifts each volley | Step half a gap each volley |
| `flower` | Bullets curve out and back like petals | Enter on the way out, leave before the return |
| `rain` | Falls from one side, uneven columns | Read ahead, not at your feet |
| `snake` | Stream moving in a sine wave | Follow the curve |
| `stopgo` | Bullets freeze, then re-aim or resume | Remember where they will go |
| `split` | One big bullet bursts into many | Get distance, or stand right beside it |
| `homing` | Slow orbs that turn poorly | Lead them, then cut back |
| `boomerang` | Goes out, returns to the thrower | Do not stand behind yourself |
| `bounce` | Reflects off walls | Watch the wall, not the bullet |

## 2. Ground attacks
Red outline fills up, then it hits.
| Name | What it does | How you beat it |
|---|---|---|
| `footfall` | Marks your feet 4-8 times in a row | Keep moving, do not run into a corner |
| `eruption` | Several circles at once | Walk to clean floor |
| `safezone` | Everything explodes *except* one marked area | Get in, in time |
| `checker` | Alternating tiles, then the opposite tiles | Step across on the switch |
| `crack` | Lines split the floor and stay for 5 s | Do not cut off your own exit |
| `mirrors` | Plants panes of glass for some seconds; `bounce` shots turn on them. They never hurt | Read the panes before the shots |
| `shockwave` | Ring expanding along the floor | Dash through it |

## 3. Big attacks
| Name | What it does | How you beat it |
|---|---|---|
| `wave` | Crescent 60-200 px wide that crosses the arena | Go around it, or dash through |
| `tide` | Wall-to-wall wave with 1-2 gaps | Reach the gap |
| `surge` | Wall-to-wall wave with **no** gap, striped white | Must dash through |
| `boulder` | Large rolling ball that bounces once | Step aside; it can hit other enemies |
| `sweep` | Rotating laser or arm | Run with it, or dash across |
| `shrink` | The safe floor gets smaller | Fight closer than you like |
| `gust` | Wind pushes you and bullets away from the thrower, or towards it. It never hurts | Lean against it |

**White stripes always mean "you must dash".** They first appear in map 2, and the map 2 gate asks for Dash (30 gold, paid by the first run).

## 4. Set pieces
Short sequences that change the rules, 10-20 s, usually between boss phases. The start always takes 1 s: bullets clear, the camera moves, and an icon shows the keys. Set piece time is not counted in a boss's target seconds.

### `lanes`: the rhythm section
The boss flies to the top of the screen and the player snaps to **5 squares** at the bottom. One key press moves exactly one square. Notes fall on the beat of the music and land on the squares.

- **Row:** five squares side by side, A and D. Notes fall from the top.
- **Turns:** in the finale the squares change between row and cross during the song. The player is put in the middle, and the bar that starts there is empty.
- **Cross:** one center square and four around it, W A S D. Notes come from all four sides.

| Note | Meaning |
|---|---|
| Red | Not here on this beat |
| Long red | This square is blocked for several beats |
| Wide red | Covers 2-4 squares |
| Gold | Be here on this beat: damages the boss and gives 10 Focus |
| White striped | Whole row: press dash on the beat |

- A step takes 0.08 s and early presses are buffered 0.1 s. Holding a key does not repeat.
- Notes are visible for at least 2 beats. Speed comes from the song: 100 bpm in map 2, up to 150 in the finale.
- Charts are written to the music: repeat a figure, then vary it. The player should feel the melody through their fingers.
- Every beat has a square reachable with one step. A full gold run stuns the boss for 3 s, so skill is rewarded with damage.
- Each step plays a note of the song's scale, so following the gold plays the tune.
- A hit costs 1 heart and gives one bar of safety. No attacking here.

### `cage`: break free
A thrown cage (dodgeable) or a scripted grab locks you in place. Alternate **A and D** to fill the bar, which drains slowly. A slow, heavy attack is on its way. Needs about 5 presses per second for 2.5 s. Failing costs 1 heart and frees you.

### `leeches`: do not hit the boss
2-4 minions attach with a **green beam** and the boss turns green. While any lives, hitting the boss **heals** it by the same amount, up to 10% of its health per set. Kill them all to stun the boss for 2 s. After 20 s the rest let go, without a stun. They move and shoot, so it is a dodging test with a target order.

### `sequence`: memory
The floor is 6 by 4 tiles. 4-7 of them light up in order (0.5 s each), each a neighbor of the one before, the first beside the player. Then the whole floor bursts every 1.15 s, except for the next tile of that path. A filling red says when, never where. A burst costs 1 heart; three hits fail it, none is perfect and stuns the boss for 3 s. The boss can be hit meanwhile.

### `rally`: tennis (needs Parry, map 4 onward)
The player is carried to the bottom of the room and stands still; the boss fires one orb. Press parry as the ring around the player closes (0.22 s, then 0.6 s of rest, so mashing fails). It returns faster, 5 times: the flights take 1.5 s down to 1 s. With two bodies they return it in turn. Winning stuns the boss for 3 s; missing costs 1 heart. It needs no Focus and ignores Parry's normal cooldown.

### `chase`
The floor runs like a belt towards a crusher for 15 s, with rows of crates on it. Walk through the gaps; a crate carries you back, the crusher costs 1 heart. Untouched is perfect and stuns the boss for 3 s.

### `mirror`
Glass splits the arena; a reflection copies your movement on the other half. Neither of you may be hit. 8 volleys of tiles (4 by 4 per half): most tiles burst on one half only, and the one place clean on both is always one tile away. Untouched is perfect and stuns the boss for 3 s; 3 hits fail it.

### `freeze`: red light
Built as a step like the big attacks, so a pattern or an enemy can use it. An eye opens and moving hurts for 1-1.5 s; the first 0.12 s are forgiven, and being pushed does not count. Bullets already in flight are aimed to miss you **only** if you stopped in a good place.

## 5. Regular enemies by the answer they demand
Each arena mixes 2-3 roles, so the player must choose what to deal with first.
| Role | Behavior | Answer |
|---|---|---|
| Charger | Walks around rocks until it has a clear run, shows a line, then rushes along it, stopping a little past the player; dazed, and for longer if it hits a wall | Step aside, punish |
| Stomper | Jumps and makes a `shockwave` | Dash through it |
| Digger | Follows with 3 `footfall` strikes from underground, each hurting for 0.35 s | Keep moving, hit it when it surfaces |
| Shooter | One projectile pattern | Dodge, close in |
| Shield | Blocks the front | Get behind it |
| Healer | Green beam to another enemy | Kill first |
| Snatcher | Throws a `cage` | Dodge it, or mash |
| Thornback | Walks at you; raises spines that hurt on touch, stop hits and answer them with a `ring` | Stop attacking, step back, wait |
| Bomber | Runs at you and explodes, hurting enemies too | Lead it into them |
| Caster | Charges a large attack for 2 s | Interrupt it with any 3 hits |
| Blower | Keeps its distance and throws a `gust` | Walk into the wind, or wait it out |
| Blot | Shoots a little, then takes the shape of the last enemy killed, tinted, with its own health. Never a second of a kind limited to one | Choose what to kill before it |
| Watcher | Uses `freeze` within 140 px. The other enemies stand still for it too, and it never starts while one is about to charge | Stop moving, or leave its circle |

## 6. Rules for combining
1. Never two set pieces at once. At most one pattern, one ground attack and one big attack together.
2. A new mechanic appears alone the first time (not a Healer: alone it has nothing to heal).
3. Every boss has at least one moment that asks for movement, one for attack choice, and one that changes the rules.
4. After each set piece there is a real opening, so it feels like something was won.
