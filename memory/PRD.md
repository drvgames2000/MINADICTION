# MINADICTION — PRD

## Original Problem Statement (es)
Juego de minería 2D ("MINADICTION") con tablero, swipe/drag para minar, 12 minerales progresivos, mejoras, tienda, estadísticas, hitos por mineral y reliquias. Moneda premium (Gemas) + Red Gems, habilidades activas, ajustes (volumen/idioma/música), AdMob recompensado (máx 20/día con UMP), política de privacidad para Google Play, banda sonora pegadiza. **Auth: Firebase Google Sign-In (sin email/password). Gems y Ranking sincronizados a Firestore.**

## Architecture (current — Feb 2026)
- **Frontend**: React 19 + Tailwind. Manual DOM hit-testing for drag-to-mine. Procedural Web Audio (SFX + music).
- **Auth**: Firebase Authentication (Google Sign-In ONLY). `@codetrix-studio/capacitor-google-auth` on native Android, `signInWithPopup` on web.
- **Data**: Firestore (`users/{uid}`) for game state + leaderboard. MongoDB (legacy) for ad-cooldown/daily-streak/IAP idempotency only.
- **Backend**: FastAPI verifies Firebase ID tokens via Google JWKS (RS256, PyJWT). No Firebase Admin SDK needed.
- **Mobile**: Capacitor 7 (Android), AdMob v7 + UMP consent, Google Play Billing v8 plugin.
- **Grid**: 10×10 (was 15×15; reduced to fix lag on full board).

## Implemented (cumulative)
- ✅ Firebase Google Sign-In (web + Android) replaces JWT/email-password (Feb 2026).
- ✅ Firestore sync for game state, gems, leaderboard.
- ✅ Backend FastAPI now verifies Firebase ID tokens (PyJWT + JWKS, no admin SDK).
- ✅ Grid resized to 10×10 (`GRID_SIZE = 10` in `gameConfig.js`) — same physical space, larger cells, ~55% fewer DOM nodes when full.
- ✅ 12 minerals, 9 rarities + milestones, 100-level XP curve, auto-mining v2 (direct yield, every 10s).
- ✅ Shop upgrades, Market w/ padlock, 4 relics + PIN, 12 Extractors, 3 active skills.
- ✅ Gem upgrades (incl. infinite "Idle Miner" +1% XP mult).
- ✅ AdMob rewarded ads scaled by level (5 base + max(0, lvl-6)), 10-min cooldown, **20/day cap**, UMP consent flow.
- ✅ Daily login streak (7-day cycles, day-7 reward scales by cycle).
- ✅ Pueblo (Town): tiered quests yielding Red Gems, NPC potion shop (gems), House cosmetics (gems→stat buffs).
- ✅ Bilingual EN/ES + Privacy Policy.

## Last working item — Feb 2026 (Firebase migration)
**Done in this session:**
- [Frontend] `/app/frontend/src/lib/api.js`: axios interceptor now grabs the current Firebase ID token via `auth.currentUser.getIdToken()` (async). No more `mining_token` localStorage.
- [Frontend] `/app/frontend/src/lib/gameConfig.js`: `GRID_SIZE = 10`.
- [Frontend] `/app/frontend/capacitor.config.ts`: added `plugins.GoogleAuth.serverClientId` (OAuth Web Client ID).
- [Frontend] `/app/frontend/.env`: added `REACT_APP_GOOGLE_OAUTH_WEB_CLIENT_ID`.
- [Frontend] `/app/frontend/src/pages/Game.jsx`:
  - Removed sendBeacon `/api/game/state` save (Firestore SDK persists writes offline).
  - `visibilitychange`/`pagehide`/Capacitor `appStateChange` → calls `saveState()` → `updateUserState()` (Firestore).
  - IAP refresh + AdGemButton + DailyStreak claim now apply gem credit to Firestore via `updateUserState({ gems: ... })` so credit is never lost.
  - AdGemButton sends `?level=N` query param to backend (backend no longer reads game_state).
- [Frontend] Deleted legacy `Login.jsx`, `Register.jsx` (only `LoginGoogle.jsx` is mounted).
- [Backend] `/app/backend/server.py`:
  - Removed `bcrypt`, `JWT_SECRET`, `/api/auth/register`, `/api/auth/login`.
  - `get_current_user` verifies Firebase ID tokens via `PyJWKClient` (Google's public RS256 keys); auto-provisions a MongoDB user keyed by Firebase uid on first call.
  - Dropped unique index on `email` (Firebase users may have no email).
  - `/ads/reward/{status,claim}`: take `?level=N` from client; gem credit applied client-side to Firestore.
  - `/daily/{status,claim}`: store streak in dedicated `daily_streaks` collection (keyed by uid); gem credit client-side.
  - `/payments/play/verify`: no longer touches game_states; gem credit client-side.
- [Backend `.env`]: removed `JWT_SECRET`, added `FIREBASE_PROJECT_ID=minadiction`.
- Backend smoke: `curl /api/payments/products` → 200; `curl /api/auth/me` with invalid token → 401 `"Invalid token: Not enough segments"`. ✅

## REQUIRED USER ACTION (Firebase console)
1. Enable **Google** sign-in provider.
2. Authorized domains → add `mineral-tycoon.preview.emergentagent.com`.
3. Firestore → enable, paste security rules from `test_credentials.md`.

## Key API Endpoints (post-migration)
- GET  /api/auth/me                        — returns `{id, email, username, photo_url}` from Firebase token.
- GET  /api/payments/products              — public catalogue.
- POST /api/payments/play/verify           — validates Play token, returns `gems_credited`.
- GET  /api/ads/reward/status?level=N      — cooldown + daily cap state, next reward preview.
- POST /api/ads/reward/claim?level=N       — enforces cooldown/cap, returns `gems_credited`.
- GET  /api/daily/status                   — streak preview.
- POST /api/daily/claim                    — enforces one-per-day, returns `gems_credited` + new streak.

## Firestore Schema
- `users/{uid}` — full game state. Mirrored `public` subfield holds `username/level/xp/photoURL` for leaderboard.
- Indexes: `public.xp` desc (for leaderboard query).

## P0 — Upcoming
- USER must enable Google provider + add authorized domain in Firebase Console.
- USER to verify Google Sign-In on web + Android once console is configured.

## P1 — Backlog
- Pytest tests for new backend endpoints (Firebase token verification mocks + daily/ads cooldown/cap).
- Native UMP/AdMob real-device test (Android).
- Refactor `Game.jsx` (~2700 lines) into smaller panel components.
- Real Google Play Developer API verification (drop service-account JSON into `/app/backend/google_play_sa.json`).

## P2 — Backlog
- Fill `[PLACEHOLDERS]` in `/app/PRIVACY_POLICY.md`.
- B-section variation in the music every 4 loops.
- Prestige reset.
