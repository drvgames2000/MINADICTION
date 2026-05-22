# MINADICTION — PRD

## Original Problem Statement (es)
Juego de minería 2D ("MINADICTION") con tablero 15×15, click-y-arrastre para minar, 12 minerales progresivos, cuentas de usuario (MongoDB+JWT), mejoras, tienda, estadísticas, hitos por mineral y reliquias. Moneda premium (Gemas) vía Google Play Billing, habilidades activas, ajustes (volumen + idioma), y AdMob para gemas recompensadas. Mobile-vertical estricto.

## Implemented (cumulative)
- ✅ JWT auth, MongoDB game state with auto-save.
- ✅ 15×15 grid with drag-mine cursor INTERPOLATION (pointermove + queueMicrotask).
- ✅ 12 minerals, 9 rarities + milestones, 100-level XP curve.
- ✅ Auto-mining (unlocks at 100K XP), 10 levels per mineral.
- ✅ Shop upgrades: spawn_speed, fortune, magic_mine.
- ✅ Market with 🔓/🔒 padlock per mineral.
- ✅ 4 relics (Super Coal Pickaxe, Copper Gear, Helmet of Knowledge, Gran Veta) + PIN.
- ✅ 12 Extractors (rarity-ignored, manual-only counter, threshold = sell·50).
- ✅ Mobile-vertical layout (top menu → scrollable panel → mini-inventory → skills bar → fixed grid).
- ✅ Premium currency Gemas (♦), 3 active skills (Hitomanía, Prisa Minera, Super Value) with cooldown/duration.
- ✅ Google Play Billing v8 scaffold (Capacitor Android, custom Java plugin, server-side verification stub).
- ✅ Settings panel: master volume slider (Web Audio gain), EN/ES i18n with live toggle.
- ✅ AdMob rewarded ads: +5 ♦ with 10-min server-enforced cooldown. Web stub falls back to 2s simulated ad.
- ✅ Custom pickaxe SVG cursor on the grid.
- ✅ **(2026-02) Gem spawn bug FIXED**: replaced accumulating `gemPendingRef` with a single `gemNextAtRef` timestamp gate. At most 1 gem on grid; on collect the 5-min timer resets. Legacy `minadiction_gem_pending` localStorage key is cleared on mount.
- ✅ **(2026-02) AdMob package** `@capacitor-community/admob@7.2.0` installed (v8 requires Node 22).
- ✅ **(2026-02) UX** Welcome toast moved to bottom-center so it no longer overlays the top tab strip.
- ✅ **(2026-02) Build** craco config silences source-map warnings from third-party packages.

## Architecture
- Backend: FastAPI + MongoDB. Pydantic GameStateIn accepts skills/gems/extractors/hand_mine_count/relics/pinned_relic/sell_locks.
- Frontend: React 19 + Tailwind. Manual DOM hit-testing (pointermove + queueMicrotask) for drag-to-mine. Custom SVGs, procedural Web Audio with master gain.
- Mobile: Capacitor (Android), custom Java plugin for Google Play Billing v8, AdMob via @capacitor-community/admob.

## Key DB Schema
- users: { email, password_hash, xp, level, coins, gems, inventory, upgrades, relics, extractors, hitos_claimed, skills }
- ad_rewards: { _id: user_id, last_claim_at, total_claims }
- iap_transactions: { _id: tx_id, user_id, product_id, gems, verified_at }

## Key API Endpoints
- POST /api/auth/{register,login}, GET /api/auth/me
- GET/PUT /api/game/state, POST /api/game/reset
- POST /api/ads/reward/claim, GET /api/ads/reward/status (10-min cooldown)
- POST /api/game/verify_play_billing (server-side stub when no SA JSON)
- GET /api/leaderboard

## Tests Passing
- Backend pytest: 22 (mining + pin/lock + gran_veta + extractors) + 5 (ad rewards + skills regression) = **27/27 green**.
- Frontend e2e (iteration 8): gem spawn 1-at-a-time + 5-min reset on collect, AdMob credit & cooldown, Settings EN/ES toggle, volume slider, pickaxe cursor — all PASS.

## P1 Backlog
- Refactor `Game.jsx` (2032 lines) → extract SettingsPanel, SkillsPanel, GemStorePanel, AdGemButton, SpawnLoop into `/components/`.
- Real Google Play Developer API verification (currently `skipped_verification: true` when no SA JSON).
- Optionally return `seconds_left` inside the 429 response body of /api/ads/reward/claim.
- Optionally expose `window.__minadiction_master_gain` to allow e2e tests of the volume slider.

## P2 Backlog
- Daily login bonus / streaks, prestige reset.
- Email password reset.
- More relics (gem-tier passives: ruby crit-double, mythril rarity-bias).
- Auto-clear pinned_relic when relic reaches max level.

## Test Credentials
See `/app/memory/test_credentials.md` — `miner@test.com / miner123`.
