# MINADICTION — Android Release Checklist

> Esto es lo que TIENES QUE HACER antes de subir el juego a Google Play.
> El código del proyecto ya está preparado para Google Play Billing v8.

## 1. Crear los productos en Google Play Console

En Play Console → Monetize → Products → **In-app products**, crea estos 4 productos **MANAGED (one-time)** con los IDs EXACTOS:

| Product ID       | Tipo     | Gemas que entrega | Precio sugerido |
| ---------------- | -------- | ----------------- | --------------- |
| `gems_starter`   | Managed  | 100               | $1.99           |
| `gems_miner`     | Managed  | 500               | $7.99           |
| `gems_tycoon`    | Managed  | 1500              | $19.99          |
| `gems_magnate`   | Managed  | 5000              | $49.99          |

> Los IDs **DEBEN** coincidir letra por letra con los del backend (`PLAY_PRODUCTS` en `/app/backend/server.py`). Si los cambias, también cambia el backend.

## 2. Service Account JSON (verificación servidor-a-servidor)

El backend valida cada compra contra la Play Developer API antes de acreditar gemas. Para que funcione:

1. **Google Cloud Console** → APIs & Services → Library → habilita **Google Play Android Developer API**.
2. APIs & Services → Credentials → **Create Service Account**.
3. Genera una clave JSON (Keys → Add key → JSON). Descárgala.
4. **Play Console** → Setup → API access → vincula el proyecto de Google Cloud y otorga permisos al service account:
   - "View financial data, orders, and cancellation survey responses"
   - "Manage orders and subscriptions"
5. Sube el JSON al servidor en una de estas dos rutas:
   - `/app/backend/google_play_sa.json` (default), o
   - cualquier ruta que pongas en la variable de entorno `GOOGLE_PLAY_SA_JSON`.
6. Reinicia el backend: `sudo supervisorctl restart backend`.

> ⚠️ MIENTRAS NO HAYA JSON, el backend funciona en modo "skip verification" (acepta cualquier `purchase_token` válido formato). Esto es para test/desarrollo. **NO subas el juego a producción sin este JSON en su sitio.**

## 3. Application ID & Package Name

- En `/app/frontend/capacitor.config.ts`: `appId: 'com.minadiction.game'` (cambia si quieres otro).
- En `/app/backend/.env`: `ANDROID_PACKAGE_NAME=com.minadiction.game` (DEBE coincidir con el del paso anterior y con el del manifest que Capacitor genera).

## 4. Exportar el proyecto a Android Studio

```bash
cd /app/frontend
yarn build                            # genera /build con el bundle React
npx cap add android                   # primera vez: genera /android con Gradle
# Después de cada cambio en el código React:
yarn build && npx cap sync android    # copia el bundle nuevo al proyecto Android
```

## 5. Editar `android/app/build.gradle`

Capacitor crea `android/app/build.gradle`. Abre ese fichero y AÑADE dentro del bloque `dependencies { … }`:

```gradle
dependencies {
    // ... lo que Capacitor ya puso ...
    def billing_version = "8.3.0"
    implementation "com.android.billingclient:billing:${billing_version}"
}
```

## 6. Copiar el plugin nativo de Billing

Copia `/app/frontend/android-native/PlayBillingPlugin.java` a:

```
android/app/src/main/java/com/minadiction/game/PlayBillingPlugin.java
```

Capacitor lo detecta automáticamente por el `@CapacitorPlugin(name = "PlayBilling")`. Sync Gradle en Android Studio.

## 7. Abrir en Android Studio y publicar

```bash
npx cap open android
```

- En Android Studio: **Build → Generate Signed Bundle / APK → Android App Bundle** (.aab) — formato requerido por Play Store.
- Sube el .aab al **Internal testing** track primero. Verifica que el flujo de compra funciona con una cuenta de tester licenciada en Play Console (Setup → License testing).
- Cuando todo bien → promueve a Production.

## 8. Probar el flujo end-to-end (Internal testing)

1. Logueado como tester en el dispositivo, abre la app.
2. Pestaña ♦ STORE → pulsa un pack.
3. Aparece el sheet nativo de Google Play.
4. Confirma compra (tester = $0).
5. El backend recibe `/api/payments/play/verify`, valida con Google Play API, acredita gemas.
6. La app llama a `PlayBilling.acknowledge(purchaseToken)` para finalizar (sin esto Google reembolsa a las 72h).

## Estado actual del código

✅ Backend (`server.py`):
- Endpoint `GET /api/payments/products` (catálogo público)
- Endpoint `POST /api/payments/play/verify` (validación + acreditación idempotente)
- Colección MongoDB `play_purchases` con `purchase_token` como `_id` (anti-duplicado)
- Mode "skip verification" si no hay JSON aún (logging warning)

✅ Frontend (`/app/frontend`):
- `src/lib/playBilling.js` — bridge JS↔Native
- `pages/Game.jsx` — `GemStorePanel` adaptado, detecta plataforma
- `capacitor.config.ts` — listo
- `android-native/PlayBillingPlugin.java` — plugin Java BillingClient v8.3.0
- `android-native/build.gradle.snippet` — recordatorio de dependencia

❌ Por hacer (ANTES de publicar):
- [ ] Crear los 4 productos en Play Console
- [ ] Subir Service Account JSON a `/app/backend/google_play_sa.json`
- [ ] Registrar testers en Internal testing track
- [ ] Verificar firmas SHA-256 del .aab si usas Play App Signing
- [ ] Privacy policy URL en Play Console
- [ ] Icono adaptativo + screenshots para la ficha de Play Store
