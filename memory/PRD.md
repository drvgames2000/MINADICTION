# MINADICTION — PRD

## Original Problem Statement (es)
Juego de minería 2D ("MINADICTION") con tablero 15×15, click-y-arrastre para minar, 12 minerales progresivos, cuentas de usuario (MongoDB+JWT), mejoras, tienda, estadísticas, hitos por mineral y reliquias. Moneda premium (Gemas) vía Google Play Billing, habilidades activas, ajustes (volumen/idioma/música), AdMob para gemas recompensadas, política de privacidad para Google Play y banda sonora pegadiza estilo mina.

## Implemented (cumulative)
- ✅ JWT auth, MongoDB game state with auto-save.
- ✅ 15×15 grid with drag-mine (pointermove + queueMicrotask).
- ✅ 12 minerals, 9 rarities + milestones, 100-level XP curve.
- ✅ Auto-mining (unlocks at 100K XP), 10 levels per mineral.
- ✅ Shop upgrades, Market with 🔓/🔒 padlock, 4 relics + PIN, 12 Extractors.
- ✅ Mobile-vertical layout.
- ✅ Premium currency Gemas (♦) + 3 active skills.
- ✅ Google Play Billing v8 scaffold + Capacitor Android.
- ✅ Settings: SFX volume, music ON/OFF + volume, EN/ES i18n.
- ✅ AdMob rewarded ads: +5 ♦ with 10-min cooldown.
- ✅ Custom pickaxe SVG cursor (cartoon, symmetric, weathered, 12° tilt).
- ✅ Background music "Cave March" (procedural Web Audio, autostarts on first gesture unless explicitly muted).
- ✅ Privacy Policy (bilingual ES/EN), `/privacy` route + links from Login/Register/Settings.
- ✅ **(2026-02) Bug fix — Ruby spawning at level 6**: `pickMineral()` magic-mine upgrade no longer bumps to a mineral the player hasn't unlocked (respects `minLevel`).
- ✅ **(2026-02) Full UI i18n EN ↔ ES**:
  - Expanded `/app/frontend/src/lib/i18n.js` dictionary with ~150 keys across all panels (tabs, login/register, market, shop, auto, hitos, relics, skills, gem store, stats, awards, leaderboard, wikia, settings, ads, level-up, toasts).
  - Added `MINERAL_NAMES` and `RARITY_NAMES` localized tables; `tMineral(key)` and `tRarity(key)` helpers.
  - Top-level `useLocale()` in `Game` component forces full re-render on language switch.
  - All Panel titles, tab labels, toasts, error messages, Wikia, Stats, Sell, Shop and Auto-mine panels now resolve via `tr()` / `tMineral()` / `tRarity()`.
  - Verified live: clicking Settings → Español flips the whole UI to Spanish without page reload.
- ✅ **(2026-02) i18n completed for Relics, Gem Packs, Shop coin upgrades & Extractors**:
  - CFG_I18N now covers `money_pickaxe` and `gem_mine` shop upgrades (name + desc) in EN and ES.
  - New `extractors` CFG_I18N category for all 12 mineral extractors (Coal/Copper/Iron/Silver/Gold/Platinum/Ruby/Emerald/Diamond/Mythril/Alexandrite/Black Opal). Game.jsx now resolves via `tCfg("extractors", mk, "name", cfg.name)`.
  - Relics (`super_coal_pickaxe`, `copper_gear`, `knowledge_helmet`, `gran_veta`) and Gem packs (`gems_starter`, `gems_miner`, `gems_tycoon`, `gems_magnate`) already aligned with backend IDs — verified end-to-end with screenshots in both locales.
- ✅ **(2026-02) Privacy Policy finalized** with developer data (Dimitri Rico Vitoria, drvgames2000@gmail.com, España) — bilingual ES/EN file at `/app/PRIVACY_POLICY.md`, served at `/privacy` route.

## Architecture
- Backend: FastAPI + MongoDB.
- Frontend: React 19 + Tailwind. Manual DOM hit-testing for drag-to-mine. Procedural Web Audio (SFX + music).
- Mobile: Capacitor (Android), custom Java plugin for Google Play Billing v8, AdMob via `@capacitor-community/admob@7.2.0`.

## Key DB Schema
- users: { email, password_hash, xp, level, coins, gems, inventory, upgrades, relics, extractors, hitos_claimed, skills }
- ad_rewards, iap_transactions

## Key API Endpoints
- POST /api/auth/{register,login}, GET /api/auth/me
- GET/PUT /api/game/state, POST /api/game/reset
- POST /api/ads/reward/claim, GET /api/ads/reward/status
- POST /api/game/verify_play_billing
- GET /api/leaderboard

## P1 Backlog
- Refactor `Game.jsx` (~2100 lines) → extract panels into `/components/`.
- Real Google Play Developer API verification.
- Fill `[PLACEHOLDERS]` in `/app/PRIVACY_POLICY.md` before Play Store submission.

## P2 Backlog
- B-section variation in the music every 4 loops.
- `seconds_left` in 429 body of `/api/ads/reward/claim`.
- Daily login streak / prestige reset.

## Test Credentials
See `/app/memory/test_credentials.md` — `miner@test.com / miner123`.
