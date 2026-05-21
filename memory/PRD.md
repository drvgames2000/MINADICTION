# Mining Game — PRD

## Original Problem Statement (es)
Juego de minería 2D. Tablero cuadriculado donde cada segundo aparece un mineral; al tocarlo se mina al instante y suma a una mochila infinita. XP por mineral, subir de nivel desbloquea minerales más raros. Comenzando con carbón → cobre → hierro → ...

## User Choices
- Persistencia: MongoDB con cuentas de usuario (JWT).
- Estética: creativa, **luminosa con joyas, toque "avaricioso"** (gold/amber tones).
- Extras: tienda, mejoras (auto-mining), estadísticas, logros, leaderboard.
- 10 minerales (8 → 10 niveles): coal, copper, iron, silver, gold, ruby, emerald, diamond, mythril, voidstone.
- Sonido procedural (Web Audio) ~1s por mineral + chispas de partículas en cell-click.
- Tablero 15×15.

## Architecture
- **Backend**: FastAPI + MongoDB (motor). JWT bearer auth. Endpoints: `/api/auth/{register,login,me}`, `/api/game/{state,reset}`, `/api/leaderboard`.
- **Frontend**: React 19, react-router-dom v7, Tailwind. State managed via React hooks. Audio = procedural Web Audio API. Particles = DOM divs + CSS keyframes.

## Implemented (2026-02)
- ✅ JWT auth (email+password+username), bcrypt hashing, MongoDB user store.
- ✅ Game state CRUD (GET/PUT/reset), auto-save every ~5s + on unload.
- ✅ 15×15 grid spawn loop (1 spawn/s).
- ✅ 10 levels with XP thresholds and per-level mineral spawn tables.
- ✅ Per-mineral milestone system: 8 milestones (100→1B mined) unlock 8 rarities per mineral.
- ✅ 9 rarities (common…ultimate) with multipliers x1→x1,000,000 affecting units, milestone progress, and player XP.
- ✅ Rarity visuals: colored borders (uncommon/rare/epic/legendary), pulsing gold (legendary), red drop spark (mythic), gold "H" overlay (heroic), white "⚡" + pearl border (divine), spinning ✦ + rainbow border (ultimate).
- ✅ Auto-mining (unlocked at 100K XP): per-mineral 10 levels, costs 100K→300B, intervals 10s→1s, rarity caps; rainbow dot marker + gold ray-strike effect.
- ✅ Shop with quantity input + MAX button per mineral.
- ✅ Leaderboard tab (aggregated via Mongo pipeline).
- ✅ Stats panel (totals + per-rarity breakdown).
- ✅ Achievements (17 entries incl. first-rarity unlocks).
- ✅ Gold/luminous treasure-cave theme, custom fonts (Unbounded + JetBrains Mono).
- ✅ Bug fixed: nested setState in click handler caused +2 per click under React StrictMode; now +1.

## Tests Passing
- Backend pytest: 8/8 (auth, state CRUD, schema, leaderboard).
- Frontend e2e (Playwright via testing agent): 11/11 critical scenarios incl. mine-counts, milestones, automine lock/unlock, shop qty, leaderboard.

## P1 Backlog (deferred)
- Visual polish: per-mineral unique pickaxe-strike particles.
- AUTOMINE_LEVELS Lv5 and Lv6 share cost (1B) — balance adjustment.
- Mobile responsive scaling on grid for <600px screens.
- Daily login bonus / streaks.
- Prestige reset for late game.

## P2 Backlog
- Sound volume slider in settings.
- Email password reset flow.
- Social: share milestone unlocks.

## Test Credentials
See `/app/memory/test_credentials.md`.
