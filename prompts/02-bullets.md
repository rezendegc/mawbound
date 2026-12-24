# 02 Bullets, patterns and Focus
**Model:** Opus, high effort. **Needs:** 01.
**Read:** `docs/tech.md` (Bullets, Pattern format), `docs/design/combat.md` (Focus, Hard but fair, Performance), `docs/design/mechanics.md` (sections 1-3 and 6).

The most important system in the game: everything later is built on it.
- Bullet pool, movement and collision in `core`; one renderer in `game`.
- Pattern runner for every projectile pattern, ground attack and big attack in the catalog, deterministic from a seed. Build them from a few composable emitters.
- Graze, Focus and Burst, with their feedback.
- Practice menu (see `docs/tech.md`) that plays any of them, each with an easy and a hard version, also reachable with `window.__game.goto('pattern', { id })`.
- The headless fairness test with the dodging bot, described in `docs/tech.md`.

**Done when:** the fairness test passes on every easy and hard version; graze counts once per bullet; 1,500 live bullets measured in the browser with the fps reported to me.
