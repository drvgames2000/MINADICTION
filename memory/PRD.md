# MINADICTION — PRD

## Original Problem Statement (es)
Juego de minería 2D ("MINADICTION") con tablero 15×15, click-y-arrastre para minar, 12 minerales progresivos, cuentas de usuario (MongoDB+JWT), mejoras, tienda, estadísticas, hitos por mineral y reliquias. Moneda premium (Gemas) vía Google Play Billing, habilidades activas, ajustes (volumen/idioma/música), AdMob para gemas recompensadas, política de privacidad para Google Play y banda sonora pegadiza estilo mina.

## Implemented (cumulative)
- ✅ JWT auth, MongoDB game state with auto-save.
- ✅ 15×15 grid with drag-mine (pointermove + queueMicrotask).
- ✅ 12 minerals, 9 rarities + milestones, 100-level XP curve.
- ✅ Auto-mining (unlocks at 100K XP), 10 levels per mineral.
- ✅ Shop upgrades (spawn_speed, fortune, magic_mine), Market with 🔓/🔒 padlock.
- ✅ 4 relics + PIN system (Super Coal Pickaxe, Copper Gear, Helmet of Knowledge, Gran Veta).
- ✅ 12 Extractors (rarity-ignored, manual-only counter).
- ✅ Mobile-vertical layout.
- ✅ Premium currency Gemas (♦) + 3 active skills (Hitomanía, Prisa Minera, Super Value).
- ✅ Google Play Billing v8 scaffold + Capacitor Android.
- ✅ Settings panel: SFX volume, music ON/OFF + volume, EN/ES i18n.
- ✅ AdMob rewarded ads: +5 ♦ with 10-min server-enforced cooldown.
- ✅ Custom pickaxe SVG cursor on the grid.
- ✅ **(2026-02) Gem spawn bug FIXED**: single `gemNextAtRef` timestamp gate. At most 1 gem on grid; on collect the 5-min timer resets.
- ✅ **(2026-02) AdMob installed** `@capacitor-community/admob@7.2.0`; craco silences harmless source-map warnings.
- ✅ **(2026-02) Welcome toast** moved to bottom-center.
- ✅ **(2026-02) Privacy Policy**:
  - `/app/PRIVACY_POLICY.md` (bilingual ES/EN, Google Play / AdMob / IAP compliant, GDPR + CCPA + COPPA sections, with `[PLACEHOLDERS]` for developer name, email, country).
  - In-app page `/privacy` (public, no auth) — `/app/frontend/src/pages/Privacy.jsx`.
  - Links from Login, Register and Settings panel.
- ✅ **(2026-02) Background music** — procedural "Cave March":
  - `/app/frontend/src/lib/music.js` — Web Audio loop, A-minor pentatonic, 82 BPM, 8-bar loop with lead pluck + low bass + kick + soft hi-hat. No external files.
  - Autostarts on first user gesture (Web Audio policy).
  - Settings: ON/OFF toggle + volume slider. Persisted in localStorage.

## Architecture
- Backend: FastAPI + MongoDB. Pydantic GameStateIn accepts skills/gems/extractors/hand_mine_count/relics/pinned_relic/sell_locks.
- Frontend: React 19 + Tailwind. Manual DOM hit-testing (pointermove + queueMicrotask) for drag-to-mine. Procedural Web Audio (SFX in `audio.js`, music in `music.js`).
- Mobile: Capacitor (Android), custom Java plugin for Google Play Billing v8, AdMob via `@capacitor-community/admob`.

## Key DB Schema
- users: { email, password_hash, xp, level, coins, gems, inventory, upgrades, relics, extractors, hitos_claimed, skills }
- ad_rewards: { _id: user_id, last_claim_at, total_claims }
- iap_transactions: { _id: tx_id, user_id, product_id, gems, verified_at }

## Key API Endpoints
- POST /api/auth/{register,login}, GET /api/auth/me
- GET/PUT /api/game/state, POST /api/game/reset
- POST /api/ads/reward/claim, GET /api/ads/reward/status (10-min cooldown)
- POST /api/game/verify_play_billing
- GET /api/leaderboard

## Tests Passing
- Backend pytest: 27/27 green.
- Frontend e2e (iteration 8): gem spawn, AdMob credit & cooldown, Settings EN/ES, volume, pickaxe cursor — all PASS.

## P1 Backlog
- Refactor `Game.jsx` (~2080 lines) → extract SettingsPanel, SkillsPanel, GemStorePanel, AdGemButton, SpawnLoop into `/components/`.
- Real Google Play Developer API verification (currently stubbed when no SA JSON).
- Replace `[PLACEHOLDERS]` in privacy policy with the developer's real name, email, country and public URL before Play Store submission.

## P2 Backlog
- Music: B-section / variation every 4 loops to avoid earworm fatigue.
- Optional `seconds_left` in 429 body of `/api/ads/reward/claim`.
- Expose `window.__minadiction_master_gain` for e2e tests of volume slider.
- Daily login bonus / streaks, prestige reset.

## Test Credentials
See `/app/memory/test_credentials.md` — `miner@test.com / miner123`.
