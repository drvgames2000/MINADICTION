# MINADICTION — PRD

## Original Problem Statement (es)
Juego de minería 2D ("MINADICTION") con tablero 15×15, click-y-arrastre para minar, 12 minerales progresivos, cuentas de usuario (MongoDB+JWT), mejoras (spawn speed, fortune, magic mine), tienda, estadísticas, hitos por mineral y reliquias.

## Implemented (cumulative)
- ✅ JWT auth (email+password+username), bcrypt, MongoDB user store.
- ✅ Game state CRUD (GET/PUT/reset), auto-save ~5s + on unload.
- ✅ 15×15 grid, drag-to-mine via global mousemove + elementFromPoint.
- ✅ 12 minerals with custom SVGs and progressive level unlocks.
- ✅ Dynamic XP thresholds, 100 max level.
- ✅ 9 rarities, per-mineral milestone system, rarity visuals.
- ✅ Auto-mining (unlocks at 100K XP), 10 levels per mineral.
- ✅ Shop upgrades: spawn_speed, fortune, magic_mine.
- ✅ Custom info panel (bottom-centered, click-to-open).
- ✅ Market: per-mineral quantity + MAX toggle + Sell All button.
- ✅ Hitos, Stats, Awards, Wikia, Leaderboard tabs.
- ✅ **Relic PIN** — pin one relic to reserve its next-level cost from selling (state.pinned_relic).
- ✅ **Mineral SELL LOCK** — padlock 🔓/🔒 per mineral in Market, blocks individual sell and Sell All exclusion (state.sell_locks).
- ✅ **(2026-02) 3 relics shipped:**
  - **Super Coal Pickaxe** (kind: sell) — coal sell ×1.5 per level. Cost cascade starting at coal (1000 base ×5 each tier back).
  - **Copper Gear** (kind: sell) — copper sell ×1.5 per level. Same cascade but starting at copper (no coal ever used).
  - **Helmet of Knowledge** (kind: xp) — XP gain ×(1+0.1·L) at LV L (×1.1 → ×2.0 at LV 10). Cost: at level L uses minerals 0..L+1 with `cost(i) = (L+2-i)×1000` (L1: 3K coal/2K copper/1K iron; L2: +silver; ... L10: all 12 minerals).
- ✅ **(2026-02) Relic visual redesign**: new SVGs — Pickaxe with horizontal head + vertical wooden handle + coal lump; Copper Gear with 8 teeth + spokes + hex bolt; Helmet with headlamp + light beams + emblem.
- ✅ **(2026-02) PIN button moved to absolute top-right** — relic names no longer truncated.
- ✅ **(2026-02) XP relic multiplier applied** in `applyMine` — `xpGain = round(baseXpGain × relicXpMultiplier(state))`.

## Architecture
- Backend: FastAPI + MongoDB (motor). JWT bearer.
- Frontend: React 19 + Tailwind. Custom SVGs, procedural Web Audio sparks.
- Relics config: `/app/frontend/src/lib/gameConfig.js` (RELICS object with `kind: "sell"|"xp"`, `targetMineral` optional, `cost(toLevel)`).
- Relic art: `/app/frontend/src/components/RelicArt.jsx` (locked = black silhouette, unlocked = full color).

## Tests Passing
- pytest backend: 4/4 pin/lock persistence.
- 8/8 auth + state CRUD + leaderboard.
- Frontend e2e (iteration_6.json): 100% on pin/lock features.
- Visual confirmation: all 3 relics render correctly unlocked at LV 3/2/1; PIN button non-overlapping.
- Math verified: helmet cost formula exact; gear cascade skips coal; pickaxe unchanged.

## P1 Backlog
- Refactor `Game.jsx` (>1200 lines) into per-panel files.
- Auto-clear `pinned_relic` when relic reaches max level.
- Sound effects per mineral type (Web Audio API).

## P2 Backlog
- Daily login bonus / streaks.
- Prestige reset for late game.
- Sound volume slider, email password reset.
- More relics (iron, silver, gold tier — each could have a unique passive).

## Test Credentials
See `/app/memory/test_credentials.md` — `miner@test.com / miner123`.
