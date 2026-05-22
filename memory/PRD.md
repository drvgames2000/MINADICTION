# MINADICTION — PRD

## Original Problem Statement (es)
Juego de minería 2D ("MINADICTION") con tablero 15×15, click-y-arrastre para minar, 12 minerales progresivos, cuentas de usuario (MongoDB+JWT), mejoras (spawn speed, fortune, magic mine), tienda, estadísticas, hitos por mineral y reliquias.

## Implemented (cumulative)
- ✅ JWT auth, MongoDB user store, Game state CRUD with auto-save.
- ✅ 15×15 grid with **drag-mine cursor INTERPOLATION** — between consecutive mousemove events, samples every 10px so fast cursor drags never skip cells (with per-batch dedup).
- ✅ 12 minerals with progressive level unlocks, 9 rarities + milestones.
- ✅ Auto-mining (unlocks at 100K XP), 10 levels per mineral.
- ✅ Shop upgrades: spawn_speed, fortune, magic_mine.
- ✅ Market: per-mineral qty + MAX + Sell All + **🔓/🔒 padlock per mineral** to block from selling.
- ✅ Hitos, Stats, Awards, Wikia, Leaderboard tabs.
- ✅ Relic system with `kind` taxonomy:
  - **Super Coal Pickaxe** (sell) — coal sell ×1.5^L. Cost cascade from coal.
  - **Copper Gear** (sell) — copper sell ×1.5^L. Cost cascade from copper (no coal).
  - **Helmet of Knowledge** (xp) — XP gain ×(1+0.1·L), reaches ×2 at L10. Cost growth +1000 each level and adds the next mineral.
  - **Gran Veta** (spawn_boost) — manual mining of iron/silver/gold/platinum triggers a 1s spawn-rate boost of 4%·L (single non-stacking window). Cost: 4000 of each of the 4 heavy metals at L1, ×4 per level.
- ✅ **Relic PIN** (one at a time) reserves next-level cost from selling.
- ✅ Relic art: detailed SVGs — Pickaxe, Copper Gear, Knowledge Helmet, and **Gran Veta as a rocky ore vein** with 4 distinct deposits (iron/silver/gold/platinum).
- ✅ PIN button positioned absolute top-right of card so names never get truncated.

## Architecture
- Backend: FastAPI + MongoDB (motor). JWT bearer.
- Frontend: React 19 + Tailwind. Custom SVGs, procedural Web Audio sparks.
- Relics config: `/app/frontend/src/lib/gameConfig.js` (`kind: sell | xp | spawn_boost`).
- Spawn boost is implemented via refs (`spawnBoostUntilRef`, `spawnBoostMultRef`) so it doesn't trigger React re-renders. The spawn loop's `scheduleNext` checks `Date.now() < spawnBoostUntilRef.current` and multiplies the interval by the cached factor.
- Migration: `ensureFields` rewrites legacy `relics.gran_beta` → `relics.gran_veta` and `pinned_relic === "gran_beta"` → `"gran_veta"`.

## Tests Passing
- pytest backend: 4/4 pin/lock (iteration 6) + 5/5 gran_veta (iteration 7, renamed from gran_beta) + 8/8 mining_backend regression = **17/17 backend green**.
- Frontend e2e (iteration 6): PIN + padlock features 100%.
- Frontend iteration 7: code review confirmed every cost formula, effect string, SVG branch, and ref-based trigger match spec (Playwright UI run hit sandbox egress 403 — not an app bug).
- Visual confirmation: Gran Veta renders as a rocky chunk with the 4 metal deposits embedded.

## P1 Backlog
- Refactor `Game.jsx` (~1240 lines) into per-panel files.
- Auto-clear `pinned_relic` when relic reaches max level.
- Sound effects per mineral type (Web Audio API).
- Visual indicator (badge/glow) when Gran Veta spawn boost is active.

## P2 Backlog
- Daily login bonus / streaks.
- Prestige reset for late game.
- Sound volume slider, email password reset.
- More relics (gem-tier passive — e.g. ruby crit-double, mythril rarity-bias).

## Test Credentials
See `/app/memory/test_credentials.md` — `miner@test.com / miner123`.
