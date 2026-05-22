# MINADICTION — Cómo compilar el AAB para Google Play

Este documento te lleva paso a paso desde "acabo de clonar el repo" hasta "tengo un `.aab` firmado listo para subir a Play Console". Tiempo estimado: 30-45 min la primera vez (descargar el SDK), 2 min las siguientes.

---

## 0. Pre-requisitos

Instala en tu ordenador:

- **Android Studio** (Hedgehog 2023.1.1 o más reciente) → https://developer.android.com/studio
- **JDK 17** (Android Studio lo incluye, no hace falta instalarlo aparte si usas la JVM embebida).
- **Node.js 18+** y `yarn` o `npm` (solo si quieres regenerar los assets web — el repo ya los trae compilados).

> Si solo vas a compilar lo que ya viene, **no necesitas Node ni yarn** — abres la carpeta `frontend/android` directamente en Android Studio.

---

## 1. Estructura del repo tras clonar

```
/MINADICTION/
├── backend/                 (FastAPI — corre en tu servidor)
├── frontend/
│   ├── android/             ← Este es el proyecto Android nativo
│   │   ├── app/
│   │   │   └── src/main/
│   │   │       └── AndroidManifest.xml     ← App ID AdMob ya incluido
│   │   ├── capacitor.settings.gradle
│   │   └── build.gradle
│   ├── android-native/
│   │   └── PlayBillingPlugin.java          ← Plugin custom para IAP
│   ├── build/                              ← Assets web compilados (ya generados)
│   ├── src/                                ← Código React (fuente)
│   └── capacitor.config.ts
├── ANDROID_RELEASE_CHECKLIST.md            ← Checklist Play Console
├── PRIVACY_POLICY.md                       ← Política para subir al Play Store
└── BUILD_ANDROID.md                        ← Este archivo
```

---

## 2. Abre el proyecto en Android Studio

1. Inicia Android Studio.
2. **File → Open** → selecciona la carpeta `frontend/android/` (NO `frontend/` ni la raíz).
3. Android Studio detectará Gradle y empezará a descargar el SDK + dependencias (la primera vez tarda 5-15 min).
4. Espera al mensaje **"Gradle sync finished"** en la barra de estado.

> Si te pregunta por la versión del SDK: acepta la sugerida (debería ser Android 14 / API 34). Si te pide instalar componentes, dale OK a todo.

---

## 3. Conecta el plugin de Google Play Billing (custom)

El repo incluye `frontend/android-native/PlayBillingPlugin.java`, que **NO** se copia automáticamente al hacer `cap sync`. Hazlo a mano una vez:

1. En Android Studio, abre el árbol `app/java/com.minadiction.game/`.
2. Botón derecho → **New → Java Class**.
3. Nombre: `PlayBillingPlugin`. Pega el contenido completo del archivo `frontend/android-native/PlayBillingPlugin.java` del repo.
4. Abre `MainActivity.java` y dentro de `onCreate()` (después de `super.onCreate(savedInstanceState)`) añade:
   ```java
   registerPlugin(PlayBillingPlugin.class);
   ```
5. En `app/build.gradle` añade la dependencia de Google Play Billing v8 dentro de `dependencies { … }`:
   ```gradle
   implementation 'com.android.billingclient:billing:8.3.0'
   ```
6. Click "Sync Now" en la barra amarilla que aparece arriba.

> ⏭️ Si solo quieres probar AdMob sin IAP, puedes saltarte este paso completo. El botón "Tienda de gemas" en la app simplemente no hará nada en Android sin este plugin.

---

## 4. Genera la clave de firma (solo la primera vez)

1. **Build → Generate Signed Bundle / APK → Android App Bundle**.
2. En "Key store path" pulsa **Create new...**:
   - Path: `~/MINADICTION-keystore.jks` (guárdalo a buen recaudo, **es irrecuperable**).
   - Password: elige una contraseña fuerte (apúntala).
   - Alias: `minadiction`.
   - Validity: 25 años.
   - Certificate → First/Last Name, Organization, City, Country: rellena con tus datos reales.
3. Apunta la contraseña en **un gestor de contraseñas**. Si pierdes este `.jks` no podrás volver a actualizar la app en Play Store nunca más.

---

## 5. Compila el AAB de release

1. **Build → Generate Signed Bundle / APK → Android App Bundle**.
2. Selecciona el keystore que acabas de crear, introduce las contraseñas.
3. Build Variants: **release**.
4. Encryption key options: **Export encrypted key for enrolling published apps in Google Play App Signing** (recomendado).
5. **Finish**.
6. Tras 1-3 min aparece la notificación "AAB(s) generated". Click "locate" → encontrarás el archivo en:
   ```
   frontend/android/app/release/app-release.aab
   ```

Ese `.aab` es lo que subes a Play Console.

---

## 6. (Opcional) Compila un APK para pruebas en tu móvil

Si quieres probar la app en tu propio dispositivo sin pasar por Play Store:

1. **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
2. Notificación "APK(s) generated" → "locate" → `app/build/outputs/apk/debug/app-debug.apk`.
3. Cópialo a tu móvil (USB / Drive / WhatsApp).
4. Habilita "Instalar de fuentes desconocidas" en tu Android y abre el APK.

---

## 7. Antes del primer build de release — revisa esto

| Archivo / config | Qué cambiar |
|---|---|
| `frontend/android/app/build.gradle` | `versionCode` y `versionName` cada vez que subas una nueva build a Play (1 → 2 → 3…). |
| `frontend/android/app/src/main/res/values/strings.xml` | `app_name` debe decir "MINADICTION". |
| `frontend/android/app/src/main/AndroidManifest.xml` | El App ID de AdMob YA está puesto. No tocar. |
| `PRIVACY_POLICY.md` | Reemplaza `[NOMBRE_DEL_DESARROLLADOR]`, `[TU_EMAIL_DE_CONTACTO]`, `[PAÍS]` por tus datos. Súbelo a GitHub Pages, Notion público, o cualquier URL pública. |
| `frontend/src/lib/admob.js` | `USE_TEST_ADS = false` (ya está). Si quieres probar con anuncios de test, pon `true`. |

---

## 8. Sube a Play Console

1. Crea la app en https://play.google.com/console (si no la tienes ya).
2. **App content** → completa todos los formularios:
   - Política de privacidad → pega la URL pública de tu `PRIVACY_POLICY.md`.
   - Anuncios → marca "Esta app contiene anuncios" (porque usas AdMob).
   - Audiencia objetivo, COPPA, restricciones publicitarias, etc.
3. **Production → Create new release**.
4. Sube el `app-release.aab`.
5. Notas de la versión (en español + inglés mínimo).
6. Revisar → Lanzar.

> Primera publicación: Play tarda 1-3 días en revisar. Actualizaciones posteriores: pocas horas.

---

## 9. Solución de problemas comunes

### "Gradle sync failed"
- Asegúrate de que Android Studio tiene JDK 17 seleccionado: **File → Settings → Build, Execution, Deployment → Build Tools → Gradle → Gradle JDK**.
- Si Internet va lento, espera; la primera sync descarga ~2 GB.

### "Missing APPLICATION_ID meta-data" al arrancar la app
- Significa que el AndroidManifest.xml no tiene la línea de AdMob App ID. Comprueba que existe y tiene exactamente:
  ```xml
  <meta-data
      android:name="com.google.android.gms.ads.APPLICATION_ID"
      android:value="ca-app-pub-7045542429129154~2557418137" />
  ```

### "Cannot find symbol PlayBillingPlugin"
- Te saltaste el paso 3. Vuelve a crear la clase Java y registrarla en `MainActivity`.

### El anuncio de prueba no aparece
- Tienes que poner `USE_TEST_ADS = true` en `frontend/src/lib/admob.js`, ejecutar `cd frontend && yarn build && npx cap sync android` y volver a compilar el APK.
- Si no, AdMob te puede banear por hacer "self-click" en tus propios anuncios reales.

### Mi app crashea cuando abro la pestaña de Tienda
- El plugin de IAP no se ha registrado. Repite el paso 3.

---

## 10. ¿Cuándo tienes que regenerar los assets web?

Solo si cambias el código React (cualquier cosa en `frontend/src/`). En ese caso:

```bash
cd frontend
yarn install        # si es la primera vez
yarn build
npx cap sync android
```

Luego vuelves a Android Studio → **Build → Make Project**, recompilas el AAB.

Si solo retocas el `AndroidManifest.xml` o cosas del proyecto Android, **no** hace falta regenerar nada — Android Studio compila directamente.

---

¿Atascado en algo? Vuelve al chat de Emergent y comparte el error de Gradle / logcat.
