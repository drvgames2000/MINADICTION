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
- ✅ Custom info panel (bottom-centered, click-to-open, click-outside or × to close).
- ✅ Market: per-mineral quantity + MAX toggle + Sell All button.
- ✅ Hitos (milestones), Stats, Awards, Wikia, Leaderboard tabs.
- ✅ **Relics system** — "Super Coal Pickaxe": multi-mineral cost cascading (L1: 1000 coal; L2: 5000 coal + 1000 copper; L3: 25000/5000/1000; ...), coal sell price ×1.5^level multiplicative, custom rounding (truncate to 0.1, then round half-up).
- ✅ **(2026-02) Relic PIN**: 📌 PIN button per relic — when pinned, the relic's next-level cost is RESERVED from inventory. Only one relic pinned at a time (other PIN buttons disabled). Reservation deducted from sellable in both individual SELL and SELL ALL. State field: `pinned_relic`.
- ✅ **(2026-02) Mineral SELL LOCK**: 🔓/🔒 padlock per mineral row in Market. Default open. Locking disables the mineral's SELL/MAX/qty controls AND excludes from SELL ALL. State field: `sell_locks` (Dict[str,bool]).

## Architecture
- Backend: FastAPI + MongoDB (motor). JWT bearer. Endpoints: `/api/auth/{register,login,me}`, `/api/game/{state,reset}`, `/api/leaderboard`.
- Frontend: React 19 + Tailwind. Custom SVGs, procedural Web Audio sparks. State via React hooks.

## Tests Passing
- pytest backend: 4/4 (pin/lock persistence — `/app/backend/tests/test_pin_lock.py`).
- Earlier: 8/8 (auth + state CRUD + leaderboard).
- Frontend e2e (testing_agent_v3_fork iteration_6): 100% — pin toggle, padlock toggle, reservation display "2.50K (-1K)", MAX clamping, disabled rose-bordered locked rows, sell-all exclusion all verified.

## P1 Backlog
- Refactor `Game.jsx` (>1200 lines) — split each panel into its own file.
- Auto-clear `pinned_relic` when relic reaches max level.
- Daily login bonus / streaks.
- Prestige reset for late game.
- Sound effects per mineral type (Web Audio API).

## P2 Backlog
- Sound volume slider.
- Email password reset.
- More relics for other minerals.

## Test Credentials
See `/app/memory/test_credentials.md` — `miner@test.com / miner123`.
