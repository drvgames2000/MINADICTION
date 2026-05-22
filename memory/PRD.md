# MINADICTION — PRD

## Original Problem Statement (es)
Juego de minería 2D ("MINADICTION") con tablero 15×15, click-y-arrastre para minar, 12 minerales progresivos, cuentas de usuario (MongoDB+JWT), mejoras, tienda, estadísticas, hitos por mineral y reliquias.

## Implemented (cumulative)
- ✅ JWT auth, MongoDB game state with auto-save.
- ✅ 15×15 grid with drag-mine cursor INTERPOLATION (samples every 10px).
- ✅ 12 minerals, 9 rarities + milestones, 100-level XP curve.
- ✅ Auto-mining (unlocks at 100K XP), 10 levels per mineral.
- ✅ Shop upgrades: spawn_speed, fortune, magic_mine.
- ✅ Market with 🔓/🔒 padlock per mineral (excludes locked ones from Sell All).
- ✅ 4 relics with `kind` taxonomy:
  - **Super Coal Pickaxe** (sell) — coal sell ×1.5^L.
  - **Copper Gear** (sell) — copper sell ×1.5^L.
  - **Helmet of Knowledge** (xp) — XP gain ×(1+0.1·L), ×2 at L10.
  - **Gran Veta** (spawn_boost) — manual heavy-metal mining triggers a 1s spawn-rate boost of 4%·L.
- ✅ Relic PIN (one at a time) reserves next-level cost from selling.
- ✅ **(2026-02) 12 EXTRACTORS** (Carbonador, Cobreador, Hierrador, Plateador, Dorador, Platinador, Rubiador, Esmeraldador, Diamantador, Mitrilador, Alejandrinador, Opalonador):
  - Infinite levels per mineral.
  - Cost(L) = mineral.sell·50·L + (mineral.sell/2)·L(L-1)/2.
  - Effect: per-mineral counter increments by 1 on each MANUAL mine (rarity-ignored). When counter ≥ threshold (= sell·50), award `(sell/2)·level` extra units and carry the remainder.
  - Auto-mining does NOT tick the counter or trigger bonus.
  - Locked until state.level ≥ mineral.minLevel.
- ✅ **(2026-02) Audio bug fix**: silver/platinum/mythril/alexandrite/blackopal had no procedural mining sound recipes; added all 5 with distinct timbres. voidstone (orphan) removed.

## Architecture
- Backend: FastAPI + MongoDB. Pydantic GameStateIn accepts optional extractors/hand_mine_count/relics/pinned_relic/sell_locks dicts.
- Frontend: React 19 + Tailwind. Custom SVGs, procedural Web Audio.
- Extractor counter lives in state.hand_mine_count (per mineral). Bonus applied inside `applyMine` setState callback for atomic update.

## Tests Passing
- Backend pytest: 8 mining_backend + 4 pin_lock + 5 gran_veta + 5 extractors = **22/22 green**.
- Frontend e2e: PIN+padlock (it6), Gran Veta math (it7a), Extractor UI (it7b) all 100%.

## P1 Backlog
- Refactor `Game.jsx` (~1366 lines) into per-panel files.
- Visual indicator (badge/glow) when Gran Veta spawn boost is active.
- Auto-clear pinned_relic when relic reaches max level.

## P2 Backlog
- Daily login bonus / streaks, prestige reset.
- Sound volume slider, email password reset.
- More relics (gem-tier passives: ruby crit-double, mythril rarity-bias).

## Test Credentials
See `/app/memory/test_credentials.md` — `miner@test.com / miner123`.
