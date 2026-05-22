# Política de Privacidad — MINADICTION

**Última actualización: 13 de febrero de 2026**
**Versión: 1.0**

> ⚠️ Antes de publicar: sustituye los marcadores `[NOMBRE_DEL_DESARROLLADOR]`, `[TU_EMAIL_DE_CONTACTO]`, `[PAÍS]` y `[URL_PÚBLICA_DE_ESTA_POLÍTICA]` por tus datos reales. Google Play exige que esta URL sea pública (sin login) y esté enlazada en la ficha de la app y dentro del juego.

---

## 1. Quiénes somos

MINADICTION ("el Juego", "nosotros") es un videojuego móvil 2D de minería desarrollado y publicado por **[NOMBRE_DEL_DESARROLLADOR]** ("el Desarrollador"), con sede en **[PAÍS]**. Esta política explica qué datos recopilamos, por qué los recopilamos, con quién los compartimos y qué derechos tienes.

Si tienes cualquier duda, escríbenos a **[TU_EMAIL_DE_CONTACTO]**.

---

## 2. Datos que recopilamos

### 2.1 Datos que tú nos das directamente
Al crear una cuenta para jugar:
- **Correo electrónico** (identificador único de tu cuenta).
- **Nombre de usuario** elegido por ti.
- **Contraseña** (almacenada cifrada con `bcrypt`, nunca en texto plano; nadie del equipo puede leerla).

### 2.2 Datos generados por tu uso del Juego
- **Progreso de juego**: nivel, experiencia (XP), monedas, gemas, inventario de minerales, mejoras, reliquias, extractores, hitos desbloqueados y habilidades activas.
- **Estadísticas de partida**: número de minerales extraídos, hitos completados, tiempo de juego acumulado a nivel de cuenta (no a nivel de sesión).
- **Identificador de dispositivo** (cuando juegas en Android, recibido de Google Play Services).
- **Idioma** preferido y **volumen** configurado (guardados localmente en tu dispositivo).

### 2.3 Datos recopilados automáticamente por terceros
Los siguientes proveedores recopilan datos según sus propias políticas (ver §5):

| Proveedor | Finalidad | Datos típicos |
|---|---|---|
| **Google AdMob** | Mostrar anuncios recompensados (gemas a cambio de ver un anuncio) | ID de publicidad de Android (AAID), IP truncada, tipo de dispositivo, idioma, interacción con anuncios |
| **Google Play Billing** | Procesar compras dentro de la app (packs de gemas) | ID de la transacción, ID de producto, token de compra (no recibimos tu nombre, dirección ni número de tarjeta) |
| **Google Play Services** | Distribuir el juego, verificar la integridad del dispositivo | Identificador de dispositivo, versión del sistema |
| **Servidor propio** (FastAPI + MongoDB) | Guardar tu progreso para que no se pierda al cambiar de dispositivo | Email, hash de contraseña, progreso (ver §2.1 y §2.2) |

**No recopilamos**: tu nombre real, dirección postal, número de teléfono, contactos, fotos, micrófono, cámara, ubicación GPS precisa, historial de navegación fuera del juego ni datos financieros.

---

## 3. Para qué usamos tus datos

| Finalidad | Base legal (UE/RGPD) |
|---|---|
| Crear tu cuenta y autenticarte | Ejecución de contrato |
| Guardar tu progreso de juego en la nube | Ejecución de contrato |
| Procesar compras de gemas (Google Play Billing) | Ejecución de contrato |
| Mostrar anuncios y otorgarte gemas por verlos | Interés legítimo / consentimiento (UE) |
| Prevenir fraude, abuso o reembolsos indebidos | Interés legítimo |
| Responder a tus solicitudes de soporte | Interés legítimo |
| Cumplir obligaciones legales o requerimientos judiciales | Obligación legal |

**No vendemos tus datos personales.** **No usamos tus datos para crear perfiles publicitarios fuera del juego.**

---

## 4. Anuncios (AdMob)

MINADICTION muestra **anuncios recompensados opcionales**: tú decides cuándo verlos pulsando un botón para recibir 5 gemas. No mostramos anuncios intersticiales ni de banner forzados.

- Los anuncios los sirve **Google AdMob**. AdMob puede usar tu **ID de publicidad de Android (AAID)** para mostrarte anuncios más relevantes.
- Puedes **restablecer o eliminar tu AAID** en cualquier momento desde *Ajustes de Android → Google → Anuncios*.
- En la primera ejecución (Android 13+ y UE), Google solicitará tu consentimiento para personalización de anuncios (UMP / consentimiento de Google). Si lo rechazas, seguirás viendo anuncios pero **no personalizados**.
- Política de AdMob: <https://support.google.com/admob/answer/6128543>
- Centro de privacidad de Google: <https://policies.google.com/privacy>

---

## 5. Compras dentro de la aplicación (IAP)

Las compras de packs de gemas se procesan **íntegramente por Google Play Billing**. Nosotros recibimos solamente:
- El **ID de la transacción** y el **ID del producto** comprado, para acreditar las gemas en tu cuenta.
- Una marca de verificación del servidor de Google que confirma que el pago se completó.

**No recibimos** tu nombre, dirección, número de tarjeta ni datos bancarios. Toda la información financiera la gestiona Google según su propia política: <https://payments.google.com/payments/apis-secure/u/0/get_legal_document?ldo=0&ldt=privacynotice>.

Para devoluciones, consulta: <https://support.google.com/googleplay/answer/2479637>.

---

## 6. Con quién compartimos tus datos

Solo compartimos datos con los proveedores estrictamente necesarios para operar el juego:

1. **Google LLC** — AdMob, Play Billing, Play Services (publicidad, pagos, distribución).
2. **Proveedor de hosting** ([EJ. AWS / Hetzner / DigitalOcean]) — almacenamiento del servidor de juego y base de datos.
3. **Autoridades públicas** — únicamente si una ley o resolución judicial nos obliga.

Nunca alquilamos ni vendemos tus datos a anunciantes externos ni a brokers de datos.

---

## 7. Transferencias internacionales

Nuestros servidores y los servidores de Google pueden estar ubicados fuera del Espacio Económico Europeo (EEE). Cuando esto ocurre, nos apoyamos en las **Cláusulas Contractuales Tipo de la Comisión Europea** o en mecanismos equivalentes para garantizar un nivel de protección adecuado.

---

## 8. Cuánto tiempo conservamos tus datos

- **Cuenta activa**: mientras mantengas la cuenta abierta.
- **Cuenta inactiva**: si no inicias sesión durante **24 meses consecutivos**, podremos eliminar tu cuenta y su progreso previo aviso al correo electrónico registrado.
- **Datos de transacciones (IAP)**: hasta **5 años** desde la compra, por obligaciones fiscales y de defensa frente a reclamaciones.
- **Logs técnicos**: hasta **90 días**.

---

## 9. Tus derechos

Si resides en la UE/EEE, Reino Unido, Suiza, California (CCPA/CPRA) o cualquier jurisdicción con normativa equivalente, tienes derecho a:

- **Acceder** a tus datos personales.
- **Rectificar** datos inexactos.
- **Eliminar** tu cuenta y todos sus datos asociados ("derecho al olvido").
- **Limitar** u **oponerte** al tratamiento.
- **Portabilidad**: recibir tus datos en formato JSON.
- **Retirar el consentimiento** de personalización de anuncios en cualquier momento.
- **Presentar una reclamación** ante la autoridad de protección de datos de tu país (en España, la AEPD: <https://www.aepd.es>).

Para ejercer cualquiera de estos derechos, escribe a **[TU_EMAIL_DE_CONTACTO]** desde el correo de tu cuenta. Responderemos en un plazo máximo de **30 días**.

---

## 10. Menores de edad

MINADICTION **no está dirigido a menores de 13 años** (16 años en países de la UE donde aplique el RGPD con esa edad mínima). No recopilamos conscientemente datos de menores. Si descubrimos que hemos recibido datos de un menor sin el consentimiento verificable de sus padres o tutores, eliminaremos esa información sin demora.

Si eres padre, madre o tutor y crees que tu hijo/a nos ha proporcionado datos, contáctanos en **[TU_EMAIL_DE_CONTACTO]**.

---

## 11. Seguridad

- Contraseñas cifradas con **bcrypt**.
- Comunicaciones cliente ↔ servidor sobre **HTTPS/TLS**.
- Autenticación mediante **JSON Web Tokens (JWT)** con expiración de 30 días.
- Verificación de compras del lado del servidor para evitar fraude.
- Acceso interno a la base de datos restringido por credenciales y red privada.

Ningún sistema es 100 % seguro. En caso de brecha de seguridad que afecte tus datos, te lo notificaremos en un plazo de **72 horas** desde su detección, conforme al RGPD.

---

## 12. Almacenamiento local en tu dispositivo

Guardamos en el dispositivo (no en nuestro servidor):
- Tu **token JWT** de sesión.
- El **idioma** seleccionado y el **volumen** de efectos.
- El temporizador de la próxima gema gratuita.
- El temporizador de enfriamiento del último anuncio visto.

Puedes borrarlo en cualquier momento desinstalando la app o borrando los datos de la app desde *Ajustes de Android*.

---

## 13. Cambios en esta política

Podemos actualizar esta política cuando añadamos nuevas funcionalidades o cambiemos proveedores. Cuando los cambios sean **sustanciales**, te avisaremos:
- Dentro del juego mediante un aviso en pantalla la próxima vez que inicies sesión.
- Actualizando la fecha de "Última actualización" al inicio de este documento.

El historial de versiones públicas estará disponible en **[URL_PÚBLICA_DE_ESTA_POLÍTICA]**.

---

## 14. Contacto

**[NOMBRE_DEL_DESARROLLADOR]**
Correo: **[TU_EMAIL_DE_CONTACTO]**
País: **[PAÍS]**

---

---

# Privacy Policy — MINADICTION (English)

**Last updated: February 13, 2026**
**Version: 1.0**

> ⚠️ Before publishing: replace `[DEVELOPER_NAME]`, `[YOUR_CONTACT_EMAIL]`, `[COUNTRY]` and `[PUBLIC_URL_OF_THIS_POLICY]` with your real information. Google Play requires this URL to be public (no login) and linked from both the store listing and inside the app.

## 1. Who we are
MINADICTION (the "Game", "we") is a 2D mobile mining game developed and published by **[DEVELOPER_NAME]** (the "Developer"), based in **[COUNTRY]**. This policy explains what data we collect, why, who we share it with and what rights you have.

For any question, contact us at **[YOUR_CONTACT_EMAIL]**.

## 2. Data we collect

**Provided by you:** email, username, password (stored hashed with `bcrypt`).
**Generated by gameplay:** level, XP, coins, gems, inventory, upgrades, relics, extractors, milestones, skills, device language and volume.
**Collected automatically by third parties:**

| Provider | Purpose | Typical data |
|---|---|---|
| Google AdMob | Rewarded ads (gems for watching) | Android Advertising ID (AAID), truncated IP, device type |
| Google Play Billing | In-app purchases (gem packs) | Transaction ID, product ID, purchase token |
| Google Play Services | Distribution & integrity checks | Device identifier, OS version |
| Our server (FastAPI + MongoDB) | Cloud-save your progress | Email, password hash, game progress |

**We do NOT collect**: real name, postal address, phone number, contacts, photos, microphone, camera, precise GPS location, browsing history outside the game, financial data.

## 3. Why we use your data
Account creation, cloud saving, gem purchases, rewarded ads, fraud prevention, support and legal compliance. **We do not sell your data.** **We do not build advertising profiles outside the game.**

## 4. Ads (AdMob)
MINADICTION shows **opt-in rewarded ads** only. AdMob may use your **Advertising ID (AAID)** to serve relevant ads. You can reset or delete it from *Android Settings → Google → Ads*. In Android 13+ and the EU, Google will request your consent for personalized ads on first launch. If you decline, you will still see ads but **non-personalized**.

AdMob policy: <https://support.google.com/admob/answer/6128543>
Google Privacy Center: <https://policies.google.com/privacy>

## 5. In-app purchases (IAP)
Gem-pack purchases are processed **entirely by Google Play Billing**. We only receive the transaction ID, the product ID and a server-side verification confirming payment. We do **not** receive your name, address, card or banking data.

Refunds: <https://support.google.com/googleplay/answer/2479637>

## 6. Who we share data with
1. **Google LLC** — AdMob, Play Billing, Play Services.
2. **Hosting provider** ([E.G. AWS / Hetzner / DigitalOcean]) — game server and database.
3. **Public authorities** — only if compelled by law.

We never rent or sell your data to third-party advertisers or data brokers.

## 7. International transfers
Our servers and Google's servers may be located outside the EEA. When this happens we rely on **EU Standard Contractual Clauses** or equivalent safeguards.

## 8. Retention
- Active account: as long as you keep it open.
- Inactive account: deleted after **24 months** of inactivity with prior email notice.
- Transaction data (IAP): **5 years** (tax obligations).
- Technical logs: up to **90 days**.

## 9. Your rights
EU/UK/Switzerland/California residents (and equivalent jurisdictions) have the right to access, rectify, erase, restrict, object, portability, and to withdraw consent for personalized ads at any time. To exercise any of these rights, email **[YOUR_CONTACT_EMAIL]** from your account address. We respond within **30 days**.

You may also file a complaint with your local data-protection authority.

## 10. Children
MINADICTION is **not directed to children under 13** (16 in EU countries that set that age under GDPR). We do not knowingly collect data from minors. If we learn that we have, we will delete it without delay. Parents/guardians can contact us at **[YOUR_CONTACT_EMAIL]**.

## 11. Security
bcrypt-hashed passwords, TLS in transit, JWT auth (30-day expiry), server-side IAP verification, restricted DB access. No system is 100% secure; in the event of a data breach affecting your data we will notify you within **72 hours** of detection, as required by GDPR.

## 12. Local device storage
We store on-device: JWT session token, language and volume preferences, next-free-gem timer, ad cooldown timer. You can wipe everything by uninstalling the app or clearing its data in Android Settings.

## 13. Changes
We may update this policy when we add features or change providers. For **material** changes we will notify you inside the game and update the "Last updated" date.

## 14. Contact
**[DEVELOPER_NAME]**
Email: **[YOUR_CONTACT_EMAIL]**
Country: **[COUNTRY]**
