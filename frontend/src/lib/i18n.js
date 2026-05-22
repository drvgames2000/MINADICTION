// Lightweight i18n for MINADICTION. Supports ES (Spain) and EN.
// Usage:
//   import { t, setLocale, getLocale, useLocale } from "../lib/i18n";
//   t("settings.title")
// The locale is persisted in localStorage. Switching locale dispatches a
// "minadiction:locale" event so components re-render via the useLocale hook.

import { useEffect, useState } from "react";

const STORAGE_KEY = "minadiction_locale";

const DICT = {
  es: {
    "settings.title": "AJUSTES",
    "settings.audio": "AUDIO",
    "settings.volume_sfx": "Volumen efectos",
    "settings.mute": "Silenciar todo",
    "settings.music": "MÚSICA",
    "settings.music_on": "Música de fondo",
    "settings.music_volume": "Volumen música",
    "settings.language": "IDIOMA",
    "settings.lang_es": "Español",
    "settings.lang_en": "English",
    "ads.title": "ANUNCIOS",
    "ads.watch_for_gems": "Ver anuncio (+5 ♦)",
    "ads.cooldown": "Recarga: {m}m {s}s",
    "ads.reward_credited": "¡Anuncio visto! +5 ♦",
    "ads.error": "No se pudo cargar el anuncio",
    "common.close": "Cerrar",
  },
  en: {
    "settings.title": "SETTINGS",
    "settings.audio": "AUDIO",
    "settings.volume_sfx": "SFX volume",
    "settings.mute": "Mute everything",
    "settings.music": "MUSIC",
    "settings.music_on": "Background music",
    "settings.music_volume": "Music volume",
    "settings.language": "LANGUAGE",
    "settings.lang_es": "Español",
    "settings.lang_en": "English",
    "ads.title": "ADS",
    "ads.watch_for_gems": "Watch ad (+5 ♦)",
    "ads.cooldown": "Cooldown: {m}m {s}s",
    "ads.reward_credited": "Ad watched! +5 ♦",
    "ads.error": "Could not load the ad",
    "common.close": "Close",
  },
};

let _locale = localStorage.getItem(STORAGE_KEY) || (navigator.language?.startsWith("es") ? "es" : "en");

export function getLocale() { return _locale; }
export function setLocale(loc) {
  if (loc !== "es" && loc !== "en") return;
  _locale = loc;
  try { localStorage.setItem(STORAGE_KEY, loc); } catch (_) {}
  window.dispatchEvent(new CustomEvent("minadiction:locale", { detail: loc }));
}

export function t(key, vars) {
  const d = DICT[_locale] || DICT.en;
  let s = d[key] ?? DICT.en[key] ?? key;
  if (vars) for (const k in vars) s = s.replace(`{${k}}`, vars[k]);
  return s;
}

export function useLocale() {
  const [loc, setLoc] = useState(_locale);
  useEffect(() => {
    const h = (e) => setLoc(e.detail);
    window.addEventListener("minadiction:locale", h);
    return () => window.removeEventListener("minadiction:locale", h);
  }, []);
  return loc;
}
