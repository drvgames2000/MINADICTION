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
    "login.subtitle": "Inicia sesión con tu cuenta de Google para empezar a minar.",
    "login.with_google": "Iniciar sesión con Google",
    "login.busy": "Conectando…",
    "login.legal_pre": "Al continuar aceptas nuestra",
    "login.privacy": "Política de Privacidad",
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
    "auto.hint": "Genera minerales cada 10s. Mejora para producir cantidades y rarezas mayores.",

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
    "offline.rules": "Auto-mineros offline: ¼ velocidad, máx. 24 h. Producen los minerales y rarezas correspondientes a su nivel.",
    "offline.claim": "RECOGER Y CONTINUAR",

    // ─── Daily login streak ─────────────────────────────────
    "daily.title": "RACHA DIARIA",
    "daily.subtitle": "Vuelve cada día para ganar más gemas",
    "daily.day_label": "Día {n}",
    "daily.bonus": "BONUS",
    "daily.claim_today": "RECOGER HOY (+{n} ♦)",
    "daily.claimed_today": "YA RECOGIDO HOY",
    "daily.next_in": "Próxima recompensa en {h}h {m}m",
    "daily.streak_x": "Racha: {n} día(s)",
    "daily.cycle_x": "Ciclo {n}",
    "daily.miss_warn": "Si te saltas un día, la racha se reinicia.",
    "daily.claimed_toast": "¡Día {d} reclamado! +{n} ♦",

    // ─── Town / Pueblo ──────────────────────────────────────
    "tab.town": "Pueblo",
    "panel.town": "PUEBLO",
    "town.locked": "Se desbloquea al nivel {lvl}",
    "town.sub.quests": "Misiones",
    "town.sub.shop":   "Tienda",
    "town.sub.house":  "Casa",
    "town.quests.title": "MISIONES DIARIAS",
    "town.quests.hint": "3 misiones nuevas cada día (00:00 UTC). Toca RECOGER al completarlas.",
    "town.quests.hint_v2": "3 misiones de minado con tiempos de refresco propios (1h / 6h / 24h). El temporizador se reinicia al recoger la recompensa.",
    "town.quests.next_in": "Próxima en {h}h {m}m",
    "town.quests.claim_done": "¡Misión completada!",
    "town.quests.refresh_in": "Nuevas misiones en {h}h {m}m",
    "town.quests.empty": "Generando misiones…",
    "town.quests.claim": "RECOGER",
    "town.quests.claimed": "COMPLETADA",
    "town.quests.progress": "{cur} / {tgt}",
    "town.quests.claim_toast": "¡Misión completada! +{n} {unit}",
    "town.quests.not_done": "Misión incompleta",
    "town.shop.title": "TIENDA NPC",
    "town.shop.hint": "Pociones que dan boosts temporales. Rota cada 12h.",
    "town.shop.refresh_in": "Rota en {h}h {m}m",
    "town.shop.buy": "COMPRAR",
    "town.shop.bought": "AGOTADO",
    "town.shop.too_poor": "Recursos insuficientes",
    "town.shop.buy_toast": "¡Compra realizada!",
    "town.shop.activated": "{name} activado durante {m} min",
    "town.house.title": "TU CASA",
    "town.house.hint": "Colecciona cosméticos. Cada uno da un bonus permanente (XP, oro o gemas extra) al desbloquearlo.",
    "town.house.bonus_xp": "+{n}% XP",
    "town.house.bonus_gold": "+{n}% oro",
    "town.house.bonus_gem": "+{n} gema/s por recogida",
    "buffs.active": "Pociones activas",
    "buffs.xp": "XP ×{m}",
    "buffs.gold": "Oro ×{m}",
    "buffs.spawn": "Aparición ×{m}",
    "buffs.rarity": "Rareza +{n}",
    "buffs.min_left": "{m}m",
    "town.house.owned": "POSEÍDO",
    "town.house.buy_toast": "{name} desbloqueado",
    "town.house.equip": "EQUIPAR",
    "town.house.equipped": "EQUIPADO",
    "town.house.equip_toast": "{name} equipado",
    "town.house.unequipped": "Cosmético quitado",

    // ─── Gem upgrades (in shop sub-tab) ─────────────────────
    "shop.gem_upgrades": "MEJORAS ♦",
    "shop.spend_gems": "Gasta gemas para mejoras permanentes.",
    "shop.gem_lv_up": "{name} → Nv {lvl}",
    "shop.not_enough_gems": "Te faltan gemas",
  },

  en: {
    // ─── Common ─────────────────────────────────────────────
    "common.close": "Close",
    "common.cancel": "Cancel",
    "login.subtitle": "Sign in with your Google account to start mining.",
    "login.with_google": "Sign in with Google",
    "login.busy": "Connecting…",
    "login.legal_pre": "By continuing you agree to our",
    "login.privacy": "Privacy Policy",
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
    "auto.hint": "Generates minerals every 10s. Upgrade to produce greater amounts and rarities.",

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
    "offline.rules": "Offline auto-miners: ¼ speed, max 24 h. Produce minerals and rarities matching their level.",
    "offline.claim": "CLAIM & CONTINUE",

    // ─── Daily login streak ─────────────────────────────────
    "daily.title": "DAILY STREAK",
    "daily.subtitle": "Come back every day to earn more gems",
    "daily.day_label": "Day {n}",
    "daily.bonus": "BONUS",
    "daily.claim_today": "CLAIM TODAY (+{n} ♦)",
    "daily.claimed_today": "ALREADY CLAIMED",
    "daily.next_in": "Next reward in {h}h {m}m",
    "daily.streak_x": "Streak: {n} day(s)",
    "daily.cycle_x": "Cycle {n}",
    "daily.miss_warn": "Miss a day and the streak resets.",
    "daily.claimed_toast": "Day {d} claimed! +{n} ♦",

    // ─── Town / Pueblo ──────────────────────────────────────
    "tab.town": "Town",
    "panel.town": "TOWN",
    "town.locked": "Unlocks at level {lvl}",
    "town.sub.quests": "Quests",
    "town.sub.shop":   "Bazaar",
    "town.sub.house":  "House",
    "town.quests.title": "DAILY QUESTS",
    "town.quests.hint": "3 fresh quests every day (00:00 UTC). Tap CLAIM once complete.",
    "town.quests.hint_v2": "3 mining quests with individual refresh timers (1h / 6h / 24h). The timer resets on claim.",
    "town.quests.next_in": "Next in {h}h {m}m",
    "town.quests.claim_done": "Quest complete!",
    "town.quests.refresh_in": "New quests in {h}h {m}m",
    "town.quests.empty": "Generating quests…",
    "town.quests.claim": "CLAIM",
    "town.quests.claimed": "DONE",
    "town.quests.progress": "{cur} / {tgt}",
    "town.quests.claim_toast": "Quest done! +{n} {unit}",
    "town.quests.not_done": "Quest incomplete",
    "town.shop.title": "NPC BAZAAR",
    "town.shop.hint": "Potions granting temporary boosts. Rotates every 12h.",
    "town.shop.refresh_in": "Rotates in {h}h {m}m",
    "town.shop.buy": "BUY",
    "town.shop.bought": "SOLD OUT",
    "town.shop.too_poor": "Not enough resources",
    "town.shop.buy_toast": "Purchase complete!",
    "town.shop.activated": "{name} active for {m} min",
    "town.house.title": "YOUR HOUSE",
    "town.house.hint": "Collect cosmetics. Each unlocked one grants a permanent bonus (XP, gold or extra gems).",
    "town.house.bonus_xp": "+{n}% XP",
    "town.house.bonus_gold": "+{n}% gold",
    "town.house.bonus_gem": "+{n} gem/s per pickup",
    "buffs.active": "Active potions",
    "buffs.xp": "XP ×{m}",
    "buffs.gold": "Gold ×{m}",
    "buffs.spawn": "Spawn ×{m}",
    "buffs.rarity": "Rarity +{n}",
    "buffs.min_left": "{m}m",
    "town.house.owned": "OWNED",
    "town.house.buy_toast": "{name} unlocked",
    "town.house.equip": "EQUIP",
    "town.house.equipped": "EQUIPPED",
    "town.house.equip_toast": "{name} equipped",
    "town.house.unequipped": "Cosmetic unequipped",

    // ─── Gem upgrades (in shop sub-tab) ─────────────────────
    "shop.gem_upgrades": "GEM UPGRADES",
    "shop.spend_gems": "Spend gems for permanent boosts.",
    "shop.gem_lv_up": "{name} → Lv {lvl}",
    "shop.not_enough_gems": "Not enough gems",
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

// ──────────────────────────────────────────────────────────────────────────
// Localized names + descriptions for static config entries
// (RELICS, SHOP_UPGRADES, SKILLS, ACHIEVEMENTS, GEM_PACKS).
// Looked up via `tCfg(category, id, field)`.
// ──────────────────────────────────────────────────────────────────────────
export const CFG_I18N = {
  es: {
    relics: {
      super_coal_pickaxe: { name: "Pico Súper del Carbón", desc: "Herramienta de minero impregnada de carbón. Multiplica el precio de venta del carbón ×1.5 por nivel (multiplicativo)." },
      copper_gear:        { name: "Engranaje de Cobre",     desc: "Un intrincado piñón de cobre. Multiplica el precio de venta del cobre ×1.5 por nivel (multiplicativo)." },
      knowledge_helmet:   { name: "Casco del Conocimiento", desc: "Casco resplandeciente de minero. Multiplica la XP obtenida al minar (+0.1 por nivel, ×2 al Nv 10)." },
      gran_veta:          { name: "Gran Veta",              desc: "Veta de mineral rica. Minar a mano hierro, plata, oro o platino activa un boost de aparición del 4% por nivel durante 1 segundo (ventana única, se refresca con cada activación)." },
    },
    shop: {
      spawn_speed:   { name: "Aparición Acelerada", desc: "Aparición de minerales más rápida (-0.01s por nivel)." },
      fortune:       { name: "Fortuna Rara",        desc: "Aumenta la probabilidad de aparición de minerales no-carbón." },
      magic_mine:    { name: "Veta Mágica",         desc: "Probabilidad de mejorar el mineral aparecido al siguiente nivel de rareza." },
      money_pickaxe: { name: "Pico de Dinero",      desc: "50% de probabilidad por minado de soltar +nivel monedas extra." },
      gem_mine:      { name: "Mina de Gemas",       desc: "Genera ♦ gemas mientras juegas. Toca aquí para recoger (bandeja máx 10)." },
    },
    extractors: {
      coal:        { name: "Carbonador" },
      copper:      { name: "Cobreador" },
      iron:        { name: "Hierrador" },
      silver:      { name: "Plateador" },
      gold:        { name: "Dorador" },
      platinum:    { name: "Platinador" },
      ruby:        { name: "Rubiador" },
      emerald:     { name: "Esmeraldador" },
      diamond:     { name: "Diamantador" },
      mythril:     { name: "Mitrilador" },
      alexandrite: { name: "Alejandrinador" },
      blackopal:   { name: "Opalonador" },
    },
    skills: {
      hitomania:    { name: "Hitomanía",    desc: "Las celdas que aparecen suben un nivel de rareza (hasta tu rareza desbloqueada) con +10% de probabilidad por nivel. Dura 30s; recarga de 9m30s." },
      prisa_minera: { name: "Prisa Minera", desc: "Velocidad de aparición de minerales +10% por nivel. Dura 1 minuto; recarga de 9 minutos." },
      super_value:  { name: "Super Value",  desc: "El minado manual da ×(1+nivel) XP y progreso de hitos durante 1 minuto. Habilidad épica." },
    },
    achievements: {
      first_mine:      { name: "Primer Golpe",         desc: "Mina tu primer mineral." },
      miner_100:       { name: "Aprendiz",             desc: "Mina 100 minerales." },
      miner_1k:        { name: "Minero Veterano",      desc: "Mina 1.000 minerales." },
      miner_10k:       { name: "Triturador de Montañas", desc: "Mina 10.000 minerales." },
      lvl_5:           { name: "Buscador de Oro",      desc: "Alcanza el nivel 5." },
      lvl_10:          { name: "Señor del Mitrilo",    desc: "Alcanza el nivel 10." },
      lvl_20:          { name: "Veterano de las Profundidades", desc: "Alcanza el nivel 20." },
      rich_10k:        { name: "Calderilla",           desc: "Gana 10.000 monedas." },
      rich_1m:         { name: "Magnate de las Monedas", desc: "Gana 1.000.000 monedas." },
      first_uncommon:  { name: "Un Toque de Color",    desc: "Mina tu primer poco común." },
      first_rare:      { name: "Tesoro Oculto",        desc: "Mina tu primer raro." },
      first_epic:      { name: "Hallazgo Épico",       desc: "Mina tu primer épico." },
      first_legendary: { name: "Nacido Leyenda",       desc: "Mina tu primer legendario." },
      first_mythic:    { name: "Mito Hecho Realidad",  desc: "Mina tu primer mítico." },
      first_heroic:    { name: "Viaje del Héroe",      desc: "Mina tu primer heroico." },
      first_divine:    { name: "Tocado por los Dioses", desc: "Mina tu primer divino." },
      first_ultimate:  { name: "Más Allá de la Realidad", desc: "Mina tu primer definitivo." },
      automine:        { name: "Mecanizado",           desc: "Desbloquea el auto-minado (100K XP)." },
    },
    packs: {
      gems_starter: { name: "Pack Inicial" },
      gems_miner:   { name: "Pack Minero" },
      gems_tycoon:  { name: "Pack Magnate" },
      gems_magnate: { name: "Pack Megamagnate" },
    },
    gem_upgrades: {
      spawn_gem:      { name: "El Tiempo es Mineral", desc: "Reduce el tiempo de aparición de minerales en 0.01s por nivel." },
      money_gem:      { name: "Me Gusta el Dinero",   desc: "Aumenta el precio de venta de minerales un 10% por nivel (multiplicativo)." },
      the_idle_miner: { name: "The Idle Miner",       desc: "Aumenta la ganancia de XP un 1% por nivel (multiplicativo). Nivel infinito." },
    },
    quests: {
      mine_1k:  { name: "Mina 1.000 minerales" },
      mine_5k:  { name: "Mina 5.000 minerales" },
      mine_25k: { name: "Mina 25.000 minerales" },
    },
    npc_offers: {
      potion_xp_30m:   { name: "Poción de XP",          desc: "×2 XP durante 30 min" },
      potion_xp_1h:    { name: "Poción de XP+",         desc: "×2 XP durante 1 h" },
      potion_mega_xp:  { name: "Poción Mega XP",        desc: "×3 XP durante 1 h" },
      potion_gold_30m: { name: "Poción de Oro",         desc: "×2 oro al vender durante 30 min" },
      potion_gold_1h:  { name: "Poción de Oro+",        desc: "×2 oro al vender durante 1 h" },
      potion_spawn_30m:{ name: "Poción de Aparición",   desc: "×2 velocidad de aparición durante 30 min" },
      potion_rarity:   { name: "Poción de Rareza",      desc: "+1 nivel de rareza durante 15 min" },
    },
    house: {
      frame_amber:   { name: "Marco Ámbar" },
      frame_emerald: { name: "Marco Esmeralda" },
      frame_ruby:    { name: "Marco Rubí" },
      skin_gold:     { name: "Pico Dorado" },
      skin_ruby:     { name: "Pico de Rubí" },
      skin_diamond:  { name: "Pico de Diamante" },
      bg_cave:       { name: "Fondo Cueva" },
      bg_deep:       { name: "Fondo Abismo" },
      bg_lava:       { name: "Fondo Lava" },
    },
  },
  en: {
    relics: {
      super_coal_pickaxe: { name: "Super Coal Pickaxe", desc: "A coal-laced miner's tool. Boosts coal sell price ×1.5 per level (multiplicative)." },
      copper_gear:        { name: "Copper Gear",        desc: "An intricate copper cog. Boosts copper sell price ×1.5 per level (multiplicative)." },
      knowledge_helmet:   { name: "Helmet of Knowledge", desc: "A radiant miner's helm. Multiplies XP gained from mining (+0.1 per level, ×2 at LV 10)." },
      gran_veta:          { name: "Gran Veta",          desc: "A rich ore vein. Hand-mining iron, silver, gold or platinum triggers a 1-second spawn-rate boost of 4% per level (single window, refreshes on every trigger)." },
    },
    shop: {
      spawn_speed:   { name: "Spawn Acceleration", desc: "Faster mineral spawning (-0.01s per level)." },
      fortune:       { name: "Rare Fortune",       desc: "Boosts non-coal spawn rates." },
      magic_mine:    { name: "Magic Vein",         desc: "Chance to upgrade spawned mineral to the next tier." },
      money_pickaxe: { name: "Money Pickaxe",      desc: "50% chance per mine to drop +level extra coins." },
      gem_mine:      { name: "Gem Mine",           desc: "Generates ♦ gems while you play. Tap to collect (tray max 10)." },
    },
    extractors: {
      coal:        { name: "Coal Extractor" },
      copper:      { name: "Copper Extractor" },
      iron:        { name: "Iron Extractor" },
      silver:      { name: "Silver Extractor" },
      gold:        { name: "Gold Extractor" },
      platinum:    { name: "Platinum Extractor" },
      ruby:        { name: "Ruby Extractor" },
      emerald:     { name: "Emerald Extractor" },
      diamond:     { name: "Diamond Extractor" },
      mythril:     { name: "Mythril Extractor" },
      alexandrite: { name: "Alexandrite Extractor" },
      blackopal:   { name: "Black Opal Extractor" },
    },
    skills: {
      hitomania:    { name: "Hitomanía",    desc: "Spawned cells are upgraded one rarity tier (toward your unlocked milestones) with +10% chance per level. Lasts 30s; 9m30s cooldown." },
      prisa_minera: { name: "Prisa Minera", desc: "Mineral spawn rate +10% per level. Lasts 1 minute; 9-minute cooldown." },
      super_value:  { name: "Super Value",  desc: "Manual mining gives ×(1+level) XP and milestone progress for 1 minute. Epic skill." },
    },
    achievements: {
      first_mine:      { name: "First Strike",      desc: "Mine your first mineral" },
      miner_100:       { name: "Apprentice",        desc: "Mine 100 minerals" },
      miner_1k:        { name: "Seasoned Miner",    desc: "Mine 1,000 minerals" },
      miner_10k:       { name: "Mountain Crusher",  desc: "Mine 10,000 minerals" },
      lvl_5:           { name: "Goldseeker",        desc: "Reach player level 5" },
      lvl_10:          { name: "Mythril Lord",      desc: "Reach player level 10" },
      lvl_20:          { name: "Deep Veteran",      desc: "Reach player level 20" },
      rich_10k:        { name: "Pocket Change",     desc: "Earn 10,000 coins" },
      rich_1m:         { name: "Coin Tycoon",       desc: "Earn 1,000,000 coins" },
      first_uncommon:  { name: "A Splash of Color", desc: "Mine your first uncommon" },
      first_rare:      { name: "Hidden Treasure",   desc: "Mine your first rare" },
      first_epic:      { name: "Epic Find",         desc: "Mine your first epic" },
      first_legendary: { name: "Legend Born",       desc: "Mine your first legendary" },
      first_mythic:    { name: "Myth Made Real",    desc: "Mine your first mythic" },
      first_heroic:    { name: "Hero's Journey",    desc: "Mine your first heroic" },
      first_divine:    { name: "Touched by Gods",   desc: "Mine your first divine" },
      first_ultimate:  { name: "Beyond Reality",    desc: "Mine your first ultimate" },
      automine:        { name: "Mechanized",        desc: "Unlock auto-mining (100K XP)" },
    },
    packs: {
      gems_starter: { name: "Starter Pack" },
      gems_miner:   { name: "Miner Pack" },
      gems_tycoon:  { name: "Tycoon Pack" },
      gems_magnate: { name: "Magnate Pack" },
    },
    gem_upgrades: {
      spawn_gem:      { name: "Time is Mineral", desc: "Reduce mineral spawn time by 0.01s per level." },
      money_gem:      { name: "I Like Money",    desc: "Boost mineral sell price by +10% per level (multiplicative)." },
      the_idle_miner: { name: "The Idle Miner",  desc: "Boost XP gain by +1% per level (multiplicative). Infinite levels." },
    },
    quests: {
      mine_1k:  { name: "Mine 1,000 minerals" },
      mine_5k:  { name: "Mine 5,000 minerals" },
      mine_25k: { name: "Mine 25,000 minerals" },
    },
    npc_offers: {
      potion_xp_30m:   { name: "XP Potion",         desc: "×2 XP for 30 min" },
      potion_xp_1h:    { name: "XP Potion+",        desc: "×2 XP for 1 h" },
      potion_mega_xp:  { name: "Mega XP Potion",    desc: "×3 XP for 1 h" },
      potion_gold_30m: { name: "Gold Potion",       desc: "×2 gold on sales for 30 min" },
      potion_gold_1h:  { name: "Gold Potion+",      desc: "×2 gold on sales for 1 h" },
      potion_spawn_30m:{ name: "Spawn Potion",      desc: "×2 spawn speed for 30 min" },
      potion_rarity:   { name: "Rarity Potion",     desc: "+1 rarity tier for 15 min" },
    },
    house: {
      frame_amber:   { name: "Amber Frame" },
      frame_emerald: { name: "Emerald Frame" },
      frame_ruby:    { name: "Ruby Frame" },
      skin_gold:     { name: "Gold Pickaxe" },
      skin_ruby:     { name: "Ruby Pickaxe" },
      skin_diamond:  { name: "Diamond Pickaxe" },
      bg_cave:       { name: "Cave Background" },
      bg_deep:       { name: "Abyss Background" },
      bg_lava:       { name: "Lava Background" },
    },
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

// Localized config lookup. Usage:
//   tCfg("relics", "relic_super_coal_pickaxe", "name")
//   tCfg("skills", "hitomania", "desc")
// Falls back through current locale → en → the raw fallback string (or "").
export function tCfg(category, id, field, fallback = "") {
  const here = CFG_I18N[_locale]?.[category]?.[id];
  const there = CFG_I18N.en[category]?.[id];
  return (here?.[field]) ?? (there?.[field]) ?? fallback;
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
