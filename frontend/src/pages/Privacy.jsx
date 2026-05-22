import { Link } from "react-router-dom";

/**
 * Public Privacy Policy page — accessible WITHOUT login at /privacy.
 * Required by Google Play / AdMob. Mirrors /app/PRIVACY_POLICY.md.
 * Replace [PLACEHOLDERS] before publishing.
 */
export default function Privacy() {
  return (
    <div className="min-h-screen bg-black text-white/85 font-mono px-5 py-10 sm:px-10" data-testid="privacy-page">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4 border-b border-amber-300/30 pb-4">
          <h1 className="font-display text-3xl sm:text-4xl font-black tracking-tight text-amber-300" data-testid="privacy-title">
            Política de Privacidad
          </h1>
          <Link
            to="/login"
            className="text-xs uppercase tracking-widest text-amber-300 hover:text-amber-200 border border-amber-300/40 px-3 py-2"
            data-testid="privacy-back"
          >
            ← Volver
          </Link>
        </div>

        <p className="text-xs text-white/50">Última actualización: 13 de febrero de 2026 · Versión 1.0</p>

        <Section title="1. Quiénes somos">
          MINADICTION (&laquo;el Juego&raquo;) es un videojuego móvil 2D de minería desarrollado por <b>[NOMBRE_DEL_DESARROLLADOR]</b>,
          con sede en <b>[PAÍS]</b>. Contacto: <Email />.
        </Section>

        <Section title="2. Datos que recopilamos">
          <ul className="list-disc pl-6 space-y-1 text-sm">
            <li><b>Cuenta</b>: correo electrónico, nombre de usuario y contraseña (cifrada con bcrypt).</li>
            <li><b>Progreso</b>: nivel, XP, monedas, gemas, inventario, mejoras, reliquias, extractores, hitos y habilidades.</li>
            <li><b>Preferencias locales</b>: idioma y volumen (solo en tu dispositivo).</li>
            <li><b>Identificadores técnicos</b>: ID de publicidad de Android (AAID) usado por AdMob, IP truncada.</li>
            <li><b>Compras</b>: ID de transacción y de producto (Google Play Billing). NO recibimos tu nombre, dirección ni datos de tarjeta.</li>
          </ul>
          <p className="text-sm mt-2">
            <b>No recopilamos</b>: nombre real, dirección, teléfono, contactos, fotos, micrófono, cámara, ubicación GPS ni historial de navegación.
          </p>
        </Section>

        <Section title="3. Para qué los usamos">
          Crear y autenticar tu cuenta, guardar tu progreso en la nube, procesar compras de gemas, mostrar anuncios recompensados,
          prevenir fraude y responder a tus solicitudes de soporte. <b>No vendemos tus datos</b> ni creamos perfiles publicitarios fuera del juego.
        </Section>

        <Section title="4. Anuncios (AdMob)">
          MINADICTION muestra únicamente <b>anuncios recompensados opcionales</b> servidos por Google AdMob. Tú decides cuándo verlos
          pulsando el botón <i>Ver anuncio</i> a cambio de 5 gemas. AdMob puede usar tu AAID para personalizar anuncios; puedes
          restablecerlo en <i>Ajustes de Android → Google → Anuncios</i>. En Android 13+ y la UE, Google solicitará tu consentimiento
          en el primer arranque. Política de AdMob:{" "}
          <a className="text-amber-300 underline" href="https://support.google.com/admob/answer/6128543" target="_blank" rel="noreferrer">
            support.google.com/admob/answer/6128543
          </a>.
        </Section>

        <Section title="5. Compras dentro de la aplicación">
          Las compras se procesan íntegramente por Google Play Billing. Solo recibimos el ID de la transacción y de producto para
          acreditar las gemas. Para reembolsos, consulta{" "}
          <a className="text-amber-300 underline" href="https://support.google.com/googleplay/answer/2479637" target="_blank" rel="noreferrer">
            support.google.com/googleplay/answer/2479637
          </a>.
        </Section>

        <Section title="6. Con quién compartimos">
          <ul className="list-disc pl-6 space-y-1 text-sm">
            <li><b>Google LLC</b> — AdMob, Play Billing, Play Services.</li>
            <li><b>Proveedor de hosting</b> — almacenamiento del servidor de juego.</li>
            <li><b>Autoridades públicas</b> — solo si una ley o resolución judicial lo exige.</li>
          </ul>
        </Section>

        <Section title="7. Conservación">
          Mantenemos tu cuenta mientras esté activa. Si no inicias sesión durante <b>24 meses</b>, podremos eliminarla con aviso previo.
          Conservamos datos de transacciones <b>5 años</b> por obligaciones fiscales y logs técnicos hasta <b>90 días</b>.
        </Section>

        <Section title="8. Tus derechos">
          En la UE/EEE, Reino Unido y California tienes derecho a acceder, rectificar, eliminar, portar tus datos, oponerte al
          tratamiento y retirar el consentimiento para anuncios personalizados. Escríbenos a <Email /> desde el correo de tu cuenta;
          respondemos en 30 días. También puedes reclamar ante tu autoridad de protección de datos (en España, <a className="text-amber-300 underline" href="https://www.aepd.es" target="_blank" rel="noreferrer">AEPD</a>).
        </Section>

        <Section title="9. Menores">
          MINADICTION no está dirigido a menores de 13 años (16 en la UE donde aplique). No recopilamos conscientemente datos de
          menores. Si lo hacemos, los eliminaremos sin demora. Padres y tutores pueden contactarnos en <Email />.
        </Section>

        <Section title="10. Seguridad">
          Contraseñas con bcrypt, HTTPS/TLS, JWT con expiración de 30 días, verificación de compras en el servidor. En caso de brecha
          que te afecte, te lo notificaremos en un plazo de 72 horas conforme al RGPD.
        </Section>

        <Section title="11. Almacenamiento local">
          Guardamos en tu dispositivo: token JWT, idioma, volumen, temporizador de la próxima gema gratuita y enfriamiento de anuncios.
          Puedes borrarlo todo desinstalando la app o limpiando sus datos en Ajustes de Android.
        </Section>

        <Section title="12. Cambios">
          Si modificamos esta política de forma sustancial, te avisaremos dentro del juego y actualizaremos la fecha al principio del documento.
        </Section>

        <Section title="13. Contacto">
          <b>[NOMBRE_DEL_DESARROLLADOR]</b> · <Email /> · <b>[PAÍS]</b>
        </Section>

        <div className="pt-8 border-t border-white/10 text-center">
          <Link to="/login" className="text-amber-300 hover:underline" data-testid="privacy-back-bottom">
            ← Volver al inicio de sesión
          </Link>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="space-y-2">
      <h2 className="font-display text-lg font-bold uppercase tracking-wider text-amber-200/90">{title}</h2>
      <div className="text-sm leading-relaxed text-white/75">{children}</div>
    </section>
  );
}

function Email() {
  return <a className="text-amber-300 underline" href="mailto:[TU_EMAIL_DE_CONTACTO]">[TU_EMAIL_DE_CONTACTO]</a>;
}
