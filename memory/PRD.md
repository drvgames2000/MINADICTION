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
- ✅ **(2026-02) Daily Login Streak + Town + Gem Upgrades UI**:
  - **Daily streak**: New backend endpoints `GET /api/daily/status` and `POST /api/daily/claim` enforcing 1-claim-per-UTC-day with anti-cheat. 7-day cycle (5/10/20/30/50/75 ♦) + day-7 bonus that scales per cycle (200 → 300 → 500 → 1000 ♦). Modal (`/app/frontend/src/components/DailyStreakModal.jsx`) shows a 7-day calendar, claims via API, only opens AFTER offline-summary modal is dismissed (race condition guarded by `initialLoaded` flag).
  - **Town**: New `Pueblo`/`Town` tab in top bar (icon ⌂), unlocked at level 7. Three sub-tabs:
    - *Misiones*: 3 daily quests (deterministic per user+date) from a pool of 10. Tracks progress via stats deltas (mined, coins, xp, rarity counts), gives coins or gems on claim.
    - *Tienda NPC*: 4-slot rotating bazaar refreshes every 12h (community-wide seed by epoch half-day). Offers gem-for-coins, coin-for-gems, XP packs, mineral bundles.
    - *Casa*: 9 cosmetics (3 profile frames, 3 pickaxe skins, 3 grid backgrounds) bought with coins.
  - **Gem Upgrades UI**: New sub-tab "MEJORAS ♦ / GEM UPGRADES" inside Shop panel for the existing 2 GEM_UPGRADES (`spawn_gem`, `money_gem`) — buy with gems, max levels enforced, full localization.
  - State extensions: `daily_streak`, `town: {quests, quests_date, shop, shop_expires_at, house}` added to `GameStateIn` and `new_game_state`. Auto-persisted via existing PUT /api/game/state save loop.
  - Tested: backend pytest 6/6 PASS, modal flow validated by screenshots in both ES and EN (TOWN/Town, GEM UPGRADES/MEJORAS ♦ render correctly).
- ✅ **(2026-02) Bug fix — Pico de Dinero & Mina de Gemas effect rows**: `UpgradeShopPanel` now renders `curEff`/`nxtEff` for `money_pickaxe` (`10% · +<lvl> ◆`) and `gem_mine` (`<lvl> ♦/h`).
- ✅ **(2026-02) Cosmetics — equip + visual application**:
  - New `town.equipped` state `{ profile_frame, pickaxe_skin, grid_bg }` (one active per kind).
  - House cosmetics now have BUY → EQUIPAR/EQUIPADO flow with toggle on/off.
  - 3 new cursor CSS variants `.mining-grid-cursor-{gold,ruby,diamond}` for `pickaxe_skin`.
  - 3 new grid backgrounds `.grid-bg-{cave,deep,lava}` for `grid_bg`.
  - LeaderboardPanel shows a colored ring + dot next to the player's own row matching their equipped `profile_frame`.
  - i18n: `town.house.equip`, `equipped`, `equip_toast`, `unequipped` (ES + EN).
- ✅ **(2026-02) AdMob UMP / GDPR consent flow**:
  - `ensureConsent()` + `resetConsentForTesting()` exports in `/app/frontend/src/lib/admob.js`.
  - Auto-fires on game mount BEFORE the first ad request (per Google UMP policy).
  - "GESTIONAR CONSENTIMIENTO DE ANUNCIOS / MANAGE AD CONSENT" button in Settings → Legal.
- ✅ **(2026-02) Auto-mining v2 + cosmetic re-pricing + visual polish**:
  - **Auto-mining rework**: Autominers no longer pull from the grid. Every 10s they GENERATE minerals directly into inventory + grant XP + tick milestone progress + accumulate rarity_mined stats. Yields per level scale as `[lvl, max(0,lvl-2), max(0,lvl-4), max(0,lvl-6), max(0,lvl-8)]` for `[common, uncommon, rare, epic, legendary]`. Frontend AutoMinePanel shows the yields preview per level + a "→ Nv N+1" hint. The `cell-isAutomined` visual was removed since the grid is no longer affected.
  - **Backend offline-mining sync**: `compute_offline_gains()` rewritten to mirror v2 — 1/4 speed throttle, rarity_gains dict tracked per mineral and credited via apply_offline_gains. New users have `state.buffs` seeded correctly (was missing before).
  - **Cosmetic re-pricing**: `bg_cave` 500 ♦ (+1 gem/pickup), `bg_deep` 500 ♦ (+1), `bg_lava` 1000 ♦ (+2).
  - **Visual polish**: 3 animated grid backgrounds (`cave-dust` 14s, `deep-glow` 6s, `lava-pulse` 4s) with overlay particle pseudo-elements. New `.profile-frame-badge` circle with `frame-shimmer` 2.4s animation + color variants (amber/emerald/ruby) shown next to the player's name on the leaderboard.
  - i18n: `auto.hint` added in ES + EN. Removed garbage EOF in i18n.js that was breaking the build.
  - Tested: backend pytest 6/7 → 7/7 PASS after fixes; frontend screenshots confirm: Coal lv5 shows '+5 Comú · +3 Poco · +1 Raro', inventory ticks every 10s, Casa shows updated cyan-bordered gem prices.
  - **Performance**: Extracted `GridCell` as a `React.memo` component (lines 66-95 of Game.jsx). Spawn ticks and skill-tick re-renders no longer iterate 225 cells; only the cells whose own `cell` reference changed re-render. Fixes the slowdown after long idle.
  - **Buffs system**: New state field `buffs = {xp,gold,spawn,rarity: {until, mult|tier_bonus}}`. Backend defaults + persistence; frontend `buffMult(state,kind)` + `buffRarityTierBonus(state)` applied in `applyMine` (XP & money_pickaxe), `sellQty/sellAll` (gold), spawn loop (interval divisor), and pickRarity flow (rarity tier+N).
  - **NPC Bazaar reworked**: All 7 offers are CONSUMABLE POTIONS priced in gems. Buying a potion stacks/extends the corresponding buff via `applyPotion()`. New `ActiveBuffsBar` HUD chip below skills row shows live remaining minutes per active buff.
  - **Tiered Quests**: `QUEST_POOL` has 5 tiers (easy/medium/hard/epic/legendary) each gated by min_level (1/7/15/25/40). `pickDailyQuests(userId,date,playerLevel)` picks one from each of the top-3 tiers the player qualifies for. Reward scales with tier (easy → coins 500-2.5K, legendary → 150-200 gems). Quest cards now show a colored tier badge.
  - **Cosmetic stat bonuses**: `cosmeticBonuses(state)` derives `{xpMult, goldMult, gemExtra}` from OWNED house cosmetics. 9 items: 3 frames (+5/+10/+25 % XP), 3 picks (+5/+15/+25 % gold), 3 backgrounds (+1/+2/+3 gems per pickup). Premium tier (frame_ruby/skin_ruby/skin_diamond/bg_deep/bg_lava) priced in gems (150/200/250/500/600 ♦). Cosmetic XP bonus stacks on top of relics + Super Value + XP potion; gold bonus stacks on top of relics + Pico de Dinero + gold potion; gem_extra adds to gem pickup on the grid.
  - Tested: backend pytest 6/6 PASS (buffs persistence, daily flow regression, new user defaults). Frontend verified via screenshots: tier badges, potion buy + buff chip, premium gem-priced cosmetics, bonus labels.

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
