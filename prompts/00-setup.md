# 00 Setup
**Model:** Sonnet, low effort. **Needs:** nothing.
**Read:** `docs/tech.md`.

Scaffold the project here without touching the existing docs.
- Check that Node (LTS) is installed. If not, give me `winget install OpenJS.NodeJS.LTS` to run and stop.
- Vite, Phaser 4, TypeScript strict, Vitest: current stable versions, pinned exactly.
- Folders from `docs/tech.md`. Scripts: `dev`, `build`, `check` (types and tests, quiet), `sim` (stub).
- `.claude/launch.json` for port 5173.
- Boot scene at 480x270 with integer scaling and crisp pixels, a moving test square, and the `window.__game` debug hook with `state()` and `goto()`.
- `src/core/rng.ts` (seeded) with a test.
- `git init` if this is not a repository yet.

**Done when:** `npm run check` and `npm run build` pass; the dev server opens; `window.__game.state()` returns JSON.
