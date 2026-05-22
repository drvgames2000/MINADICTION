# MINADICTION — Android (Capacitor)

Proyecto Android nativo generado con Capacitor 7. Wraps la app web React de `/frontend`.

## Para compilar el AAB

Sigue las instrucciones detalladas en **[`/BUILD_ANDROID.md`](../../BUILD_ANDROID.md)** (en la raíz del repo).

## IDs configurados

- **AdMob App ID**: `ca-app-pub-7045542429129154~2557418137` (en `AndroidManifest.xml`)
- **AdMob Rewarded Unit**: `ca-app-pub-7045542429129154/6560242326` (en `frontend/src/lib/admob.js`)
- **Application ID (package)**: `com.minadiction.game` (en `capacitor.config.ts`)

## Plugins instalados

- `@capacitor-community/admob@7.2.0` — anuncios recompensados
- `@capacitor/app@7.1.2` — eventos de ciclo de vida (auto-guardado al salir)
- `PlayBillingPlugin` (custom) — Google Play Billing v8. **Hay que registrarlo manualmente la primera vez** (ver paso 3 de `BUILD_ANDROID.md`).

## NO HAGAS

- ❌ No edites archivos en `app/src/main/assets/public/` — son los assets web sincronizados desde `frontend/build/`. Para cambiarlos: edita `frontend/src/*`, `yarn build`, `npx cap sync android`.
- ❌ No subas el keystore (`.jks`) ni sus contraseñas a git. Está en `.gitignore`.
- ❌ No cambies el `applicationId` en `app/build.gradle` después del primer release — Play Console lo bloquea para siempre.
