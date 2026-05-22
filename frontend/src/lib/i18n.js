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
    // ─── Common ─────────────────────────────────────────────
    "common.close": "Cerrar",
    "common.cancel": "Cancelar",
    "common.confirm": "Confirmar",
    "common.lv": "Nv",
    "common.max": "MÁX",
    "common.maxed": "AL MÁX",
    "common.maxtier": "MÁX NIVEL",
    "common.locked": "BLOQUEADO",
    "common.cost": "Coste",
    "common.level": "Nivel",
    "common.xp": "XP",
    "common.coins": "Monedas",
    "common.gems": "Gemas",
    "common.out": "Salir",
    "common.idle": "// INACTIVO",
    "common.idle_hint": "Toca cualquier pestaña para abrirla. Pulsa la misma para cerrar.",

    // ─── Top tabs ───────────────────────────────────────────
    "tab.inventory": "Inv",
    "tab.sell": "Vender",
    "tab.shop": "Tienda",
    "tab.auto": "Auto",
    "tab.hitos": "Hitos",
    "tab.relics": "Reliquias",
    "tab.skills": "Habilidades",
    "tab.store": "Gemas",
    "tab.settings": "Ajustes",
    "tab.stats": "Stats",
    "tab.awards": "Logros",
    "tab.wikia": "Wiki",
    "tab.leaders": "Ránking",

    // ─── Login / Register ───────────────────────────────────
    "auth.login_subtitle": "DESCIENDE A LA MINA",
    "auth.register_subtitle": "FORJA UNA NUEVA CUENTA",
    "auth.email": "Email",
    "auth.password": "Contraseña",
    "auth.username": "Nombre de minero",
    "auth.descend": "DESCENDER",
    "auth.begin": "EMPEZAR EXCAVACIÓN",
    "auth.connecting": "Conectando…",
    "auth.forging": "Forjando…",
    "auth.new_miner": "¿Nuevo minero?",
    "auth.register_here": "Regístrate aquí",
    "auth.already_mining": "¿Ya minas?",
    "auth.sign_in": "Inicia sesión",
    "auth.privacy_policy": "Política de privacidad",
    "auth.welcome_back": "Bienvenido de vuelta, minero.",
    "auth.register_consent": "Al registrarte aceptas nuestra",
    "auth.login_failed": "Error al iniciar sesión",
    "auth.register_failed": "Error en el registro",

    // ─── Panels ─────────────────────────────────────────────
    "panel.market": "MERCADO",
    "panel.automine": "AUTO-MINADO",
    "panel.stats": "ESTADÍSTICAS",
    "panel.awards": "LOGROS",
    "panel.top": "MEJORES MINEROS",
    "panel.shop": "TIENDA",
    "panel.hitos": "HITOS",
    "panel.wikia": "WIKI",
    "panel.relics": "RELIQUIAS",
    "panel.inventory": "INVENTARIO",
    "panel.skills": "HABILIDADES",
    "panel.gem_store": "TIENDA DE GEMAS",

    // ─── Settings ───────────────────────────────────────────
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
    "settings.legal": "LEGAL",
    "settings.privacy_link": "POLÍTICA DE PRIVACIDAD",
    "settings.exit": "SALIR DEL JUEGO",
    "settings.exit_hint": "Guarda y cierra la sesión. Tu progreso se conserva.",
    "settings.exit_confirm": "¿Salir? Tu progreso se guardará.",
    "settings.exit_saving": "Guardando…",
    "settings.exit_saved": "¡Guardado! Hasta pronto.",

    // ─── Ads ────────────────────────────────────────────────
    "ads.title": "ANUNCIOS",
    "ads.watch_for_gems": "Ver anuncio (+5 ♦)",
    "ads.cooldown": "Recarga: {m}m {s}s",
    "ads.reward_credited": "¡Anuncio visto! +5 ♦",
    "ads.error": "No se pudo cargar el anuncio",

    // ─── Inventory ──────────────────────────────────────────
    "inv.hint": "Toca un mineral para ver detalles e hitos.",
    "inv.empty": "Aún no hay minerales.",

    // ─── Market / Sell ──────────────────────────────────────
    "market.sell_all": "VENDER TODO",
    "market.sell_x": "Vender {n}",
    "market.locked": "bloqueado",
    "market.reserved": "Reservado para forjar reliquia",
    "market.sold": "Vendidos {n} × {name}",
    "market.sold_all": "Vendido todo lo vendible",
    "market.nothing": "Nada para vender (bloqueos / reservas)",
    "market.locked_toast": "{name} está bloqueado",
    "market.coins_earned": "+{n} monedas",

    // ─── Shop / Upgrades ────────────────────────────────────
    "shop.upgrades": "MEJORAS",
    "shop.extractors": "EXTRACTORES",
    "shop.buy": "COMPRAR",
    "shop.need_coins": "No tienes monedas suficientes",
    "shop.lv_up": "{name} → Nv {lvl}",
    "shop.unlock_at": "Se desbloquea al nivel {lvl}",
    "shop.extractor_desc": "+1 base por cada 100 minados a mano",

    // ─── Auto-mine ──────────────────────────────────────────
    "auto.locked": "Auto-minado bloqueado hasta 100K XP",
    "auto.unlocked": "¡Auto-minado desbloqueado!",
    "auto.visit_tab": "Visita la pestaña Auto para automatizar.",
    "auto.lv_up": "{name} auto-minado Nv {lvl}",

    // ─── Hitos ──────────────────────────────────────────────
    "hitos.next": "Siguiente: {name}",
    "hitos.progress": "{cur} / {tgt}",
    "hitos.unlocked_at": "Desbloqueado a Nv {lvl}",
    "hitos.rarity_unlocked": "{mineral}: ¡{rarity} desbloqueada!",

    // ─── Relics ─────────────────────────────────────────────
    "relics.forge": "FORJAR",
    "relics.upgrade": "MEJORAR",
    "relics.pin": "FIJAR",
    "relics.unpin": "QUITAR FIJADO",
    "relics.pinned": "FIJADA",
    "relics.reserved_for": "Reservado para esta reliquia",
    "relics.craft_progress": "Progreso de forja",
    "relics.need_materials": "Te faltan materiales",
    "relics.lv_x": "Nv {lvl}",

    // ─── Skills ─────────────────────────────────────────────
    "skills.hint": "Habilidades activas. Compra y mejora con ♦ gemas. Bordes: normal / épico.",
    "skills.activate": "ACTIVAR",
    "skills.cooldown": "Recarga",
    "skills.active": "ACTIVA",
    "skills.ready": "LISTA",
    "skills.locked": "Compra esta habilidad primero",
    "skills.cooldown_active": "Habilidad en recarga",
    "skills.not_enough_gems": "Te faltan gemas",
    "skills.upgrade_to_lv": "Mejorar a Nv {lvl}",
    "skills.maxed": "AL MÁXIMO",

    // ─── Gem Store ──────────────────────────────────────────
    "store.hint_native": "Compra ♦ gemas vía Google Play. Toca un pack para abrir Play Store.",
    "store.hint_web": "Compra ♦ gemas vía Google Play. Abre la app Android para comprar.",
    "store.web_only": "Abre la app Android para comprar gemas",
    "store.purchase_ok": "¡Compra realizada! +{n} ♦",
    "store.purchase_fail": "Compra cancelada o fallida",
    "store.footer": "Pagos por Google Play Billing v8. Las compras se verifican en el servidor. Las gemas se acreditan automáticamente.",
    "store.gems_label": "gemas",

    // ─── Stats ──────────────────────────────────────────────
    "stats.account": "CUENTA",
    "stats.username": "Usuario",
    "stats.level": "Nivel",
    "stats.total_xp": "XP total",
    "stats.coins": "Monedas",
    "stats.gems": "Gemas",
    "stats.mined": "Minerales extraídos",
    "stats.milestones": "Hitos desbloqueados",

    // ─── Awards / Achievements ──────────────────────────────
    "awards.locked": "Bloqueado",
    "awards.unlocked": "¡Logro desbloqueado!",
    "awards.unlocked_full": "Logro: {name}",

    // ─── Leaderboard ────────────────────────────────────────
    "top.rank": "#",
    "top.miner": "Minero",
    "top.level": "Nv",
    "top.xp": "XP",
    "top.you": "(tú)",

    // ─── Wikia ──────────────────────────────────────────────
    "wikia.title": "WIKI DE MINERALES",
    "wikia.unlock_at": "Se desbloquea al nivel {lvl}",
    "wikia.xp_per_unit": "XP por unidad",
    "wikia.sell_price": "Precio de venta",

    // ─── Level-up ───────────────────────────────────────────
    "levelup.toast": "¡Subes a nivel {lvl}!",
    "levelup.new_mineral": "Nuevo mineral desbloqueado: {name}",

    // ─── Gem on grid ────────────────────────────────────────
    "gem.collected": "¡Gema recogida! +1 ♦",
    "gem.next_in": "♦ próxima en {m}:{s}",

    // ─── Offline mining welcome ─────────────────────────────
    "offline.title": "¡BIENVENIDO DE VUELTA!",
    "offline.subtitle": "Tus auto-mineros trabajaron mientras dormías",
    "offline.away_for": "Ausente: {d}",
    "offline.duration_h": "{h} h {m} min",
    "offline.duration_m": "{m} min",
    "offline.mined": "Minado mientras estabas fuera",
    "offline.total_units": "{n} minerales en total",
    "offline.total_xp": "+{n} XP",
    "offline.rules": "Auto-mineros offline: ¼ velocidad, solo comunes, máx. 24 h. Sin afectar el tablero.",
    "offline.claim": "RECOGER Y CONTINUAR",
  },

  en: {
    // ─── Common ─────────────────────────────────────────────
    "common.close": "Close",
    "common.cancel": "Cancel",
    "common.confirm": "Confirm",
    "common.lv": "Lv",
    "common.max": "MAX",
    "common.maxed": "MAXED",
    "common.maxtier": "MAX TIER",
    "common.locked": "LOCKED",
    "common.cost": "Cost",
    "common.level": "Level",
    "common.xp": "XP",
    "common.coins": "Coins",
    "common.gems": "Gems",
    "common.out": "Out",
    "common.idle": "// IDLE",
    "common.idle_hint": "Tap any tab above to open it here. Tap the same tab again to close.",

    // ─── Top tabs ───────────────────────────────────────────
    "tab.inventory": "Inv",
    "tab.sell": "Sell",
    "tab.shop": "Shop",
    "tab.auto": "Auto",
    "tab.hitos": "Hitos",
    "tab.relics": "Relics",
    "tab.skills": "Skills",
    "tab.store": "Gems",
    "tab.settings": "Set",
    "tab.stats": "Stats",
    "tab.awards": "Awards",
    "tab.wikia": "Wikia",
    "tab.leaders": "Top",

    // ─── Login / Register ───────────────────────────────────
    "auth.login_subtitle": "RE-ENTER THE MINE",
    "auth.register_subtitle": "FORGE A NEW ACCOUNT",
    "auth.email": "Email",
    "auth.password": "Password",
    "auth.username": "Miner name",
    "auth.descend": "DESCEND",
    "auth.begin": "BEGIN EXCAVATION",
    "auth.connecting": "Connecting…",
    "auth.forging": "Forging…",
    "auth.new_miner": "New miner?",
    "auth.register_here": "Register here",
    "auth.already_mining": "Already mining?",
    "auth.sign_in": "Sign in",
    "auth.privacy_policy": "Privacy policy",
    "auth.welcome_back": "Welcome back, miner.",
    "auth.register_consent": "By signing up you accept our",
    "auth.login_failed": "Login failed",
    "auth.register_failed": "Registration failed",

    // ─── Panels ─────────────────────────────────────────────
    "panel.market": "MARKET",
    "panel.automine": "AUTO-MINE",
    "panel.stats": "STATISTICS",
    "panel.awards": "ACHIEVEMENTS",
    "panel.top": "TOP MINERS",
    "panel.shop": "SHOP",
    "panel.hitos": "MILESTONES",
    "panel.wikia": "WIKIA",
    "panel.relics": "RELICS",
    "panel.inventory": "INVENTORY",
    "panel.skills": "SKILLS",
    "panel.gem_store": "GEM STORE",

    // ─── Settings ───────────────────────────────────────────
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
    "settings.legal": "LEGAL",
    "settings.privacy_link": "PRIVACY POLICY",
    "settings.exit": "EXIT GAME",
    "settings.exit_hint": "Saves and signs you out. Your progress is kept.",
    "settings.exit_confirm": "Exit? Your progress will be saved.",
    "settings.exit_saving": "Saving…",
    "settings.exit_saved": "Saved! See you soon.",

    // ─── Ads ────────────────────────────────────────────────
    "ads.title": "ADS",
    "ads.watch_for_gems": "Watch ad (+5 ♦)",
    "ads.cooldown": "Cooldown: {m}m {s}s",
    "ads.reward_credited": "Ad watched! +5 ♦",
    "ads.error": "Could not load the ad",

    // ─── Inventory ──────────────────────────────────────────
    "inv.hint": "Tap a mineral to see details and milestones.",
    "inv.empty": "No minerals yet.",

    // ─── Market / Sell ──────────────────────────────────────
    "market.sell_all": "SELL ALL",
    "market.sell_x": "Sell {n}",
    "market.locked": "locked",
    "market.reserved": "Reserved for relic crafting",
    "market.sold": "Sold {n} × {name}",
    "market.sold_all": "Sold everything sellable",
    "market.nothing": "Nothing sellable (check locks / reserved)",
    "market.locked_toast": "{name} is locked",
    "market.coins_earned": "+{n} coins",

    // ─── Shop / Upgrades ────────────────────────────────────
    "shop.upgrades": "UPGRADES",
    "shop.extractors": "EXTRACTORS",
    "shop.buy": "BUY",
    "shop.need_coins": "Not enough coins",
    "shop.lv_up": "{name} → Lv {lvl}",
    "shop.unlock_at": "Unlocks at level {lvl}",
    "shop.extractor_desc": "+1 base per 100 hand-mined",

    // ─── Auto-mine ──────────────────────────────────────────
    "auto.locked": "Auto-mining locked until 100K XP",
    "auto.unlocked": "Auto-mining unlocked!",
    "auto.visit_tab": "Visit the Auto tab to start automating.",
    "auto.lv_up": "{name} auto-mine Lv {lvl}",

    // ─── Hitos ──────────────────────────────────────────────
    "hitos.next": "Next: {name}",
    "hitos.progress": "{cur} / {tgt}",
    "hitos.unlocked_at": "Unlocked at Lv {lvl}",
    "hitos.rarity_unlocked": "{mineral}: {rarity} unlocked!",

    // ─── Relics ─────────────────────────────────────────────
    "relics.forge": "FORGE",
    "relics.upgrade": "UPGRADE",
    "relics.pin": "PIN",
    "relics.unpin": "UNPIN",
    "relics.pinned": "PINNED",
    "relics.reserved_for": "Reserved for this relic",
    "relics.craft_progress": "Craft progress",
    "relics.need_materials": "Not enough materials",
    "relics.lv_x": "Lv {lvl}",

    // ─── Skills ─────────────────────────────────────────────
    "skills.hint": "Active abilities. Unlock & upgrade with ♦ gems. Borders: normal / epic.",
    "skills.activate": "ACTIVATE",
    "skills.cooldown": "Cooldown",
    "skills.active": "ACTIVE",
    "skills.ready": "READY",
    "skills.locked": "Buy this skill first",
    "skills.cooldown_active": "Skill on cooldown",
    "skills.not_enough_gems": "Not enough gems",
    "skills.upgrade_to_lv": "Upgrade to Lv {lvl}",
    "skills.maxed": "MAXED",

    // ─── Gem Store ──────────────────────────────────────────
    "store.hint_native": "Buy ♦ gems via Google Play. Tap a pack to open the Play sheet.",
    "store.hint_web": "Buy ♦ gems via Google Play. Open the Android app to purchase.",
    "store.web_only": "Open the Android app to purchase gems",
    "store.purchase_ok": "Purchase complete! +{n} ♦",
    "store.purchase_fail": "Purchase cancelled or failed",
    "store.footer": "Powered by Google Play Billing v8. Purchases are verified server-side. Gems are credited automatically.",
    "store.gems_label": "gems",

    // ─── Stats ──────────────────────────────────────────────
    "stats.account": "ACCOUNT",
    "stats.username": "Username",
    "stats.level": "Level",
    "stats.total_xp": "Total XP",
    "stats.coins": "Coins",
    "stats.gems": "Gems",
    "stats.mined": "Minerals mined",
    "stats.milestones": "Milestones unlocked",

    // ─── Awards / Achievements ──────────────────────────────
    "awards.locked": "Locked",
    "awards.unlocked": "Achievement unlocked!",
    "awards.unlocked_full": "Achievement: {name}",

    // ─── Leaderboard ────────────────────────────────────────
    "top.rank": "#",
    "top.miner": "Miner",
    "top.level": "Lv",
    "top.xp": "XP",
    "top.you": "(you)",

    // ─── Wikia ──────────────────────────────────────────────
    "wikia.title": "MINERAL WIKIA",
    "wikia.unlock_at": "Unlocks at level {lvl}",
    "wikia.xp_per_unit": "XP per unit",
    "wikia.sell_price": "Sell price",

    // ─── Level-up ───────────────────────────────────────────
    "levelup.toast": "Level up to {lvl}!",
    "levelup.new_mineral": "New mineral unlocked: {name}",

    // ─── Gem on grid ────────────────────────────────────────
    "gem.collected": "Gem collected! +1 ♦",
    "gem.next_in": "♦ next in {m}:{s}",

    // ─── Offline mining welcome ─────────────────────────────
    "offline.title": "WELCOME BACK!",
    "offline.subtitle": "Your auto-miners kept working while you were away",
    "offline.away_for": "Away for: {d}",
    "offline.duration_h": "{h} h {m} min",
    "offline.duration_m": "{m} min",
    "offline.mined": "Mined while you were away",
    "offline.total_units": "{n} minerals total",
    "offline.total_xp": "+{n} XP",
    "offline.rules": "Offline auto-miners: ¼ speed, common rarity only, max 24 h. Grid unaffected.",
    "offline.claim": "CLAIM & CONTINUE",
  },
};

// Localized mineral names (used by toasts and panels that show MINERALS[k].name)
export const MINERAL_NAMES = {
  es: {
    coal: "Carbón", copper: "Cobre", iron: "Hierro", silver: "Plata",
    gold: "Oro", platinum: "Platino", ruby: "Rubí", emerald: "Esmeralda",
    diamond: "Diamante", mythril: "Mitrilo", alexandrite: "Alejandrita",
    blackopal: "Ópalo Negro",
  },
  en: {
    coal: "Coal", copper: "Copper", iron: "Iron", silver: "Silver",
    gold: "Gold", platinum: "Platinum", ruby: "Ruby", emerald: "Emerald",
    diamond: "Diamond", mythril: "Mythril", alexandrite: "Alexandrite",
    blackopal: "Black Opal",
  },
};

// Localized rarity names
export const RARITY_NAMES = {
  es: {
    common: "Común", uncommon: "Poco común", rare: "Raro", epic: "Épico",
    legendary: "Legendario", mythic: "Mítico", heroic: "Heroico",
    divine: "Divino", ultimate: "Definitivo",
  },
  en: {
    common: "Common", uncommon: "Uncommon", rare: "Rare", epic: "Epic",
    legendary: "Legendary", mythic: "Mythic", heroic: "Heroic",
    divine: "Divine", ultimate: "Ultimate",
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

// Translate a mineral key → localized name (falls back to key if unknown).
export function tMineral(key) {
  return (MINERAL_NAMES[_locale] && MINERAL_NAMES[_locale][key]) || key;
}

// Translate a rarity key → localized name.
export function tRarity(key) {
  return (RARITY_NAMES[_locale] && RARITY_NAMES[_locale][key]) || key;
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
