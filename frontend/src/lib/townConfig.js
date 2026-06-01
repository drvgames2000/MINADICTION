// MINADICTION — Town / Pueblo config
// Unlocks at level 7 (see TOWN_UNLOCK_LEVEL in gameConfig.js)
// ─────────────────────────────────────────────────────────────────

// ─── DAILY QUEST POOL ────────────────────────────────────────────
// New mining-only model: 3 fixed quests, each with its own REFRESH INTERVAL.
// All three goals are total_mined-deltas; the snapshot resets on every refresh.
// reward_kind: "red_gems" | "gems" | "coins"
// reward_extra (optional): { kind, amount } — secondary reward (e.g. normal gems)
export const QUEST_POOL = [
  {
    id: "mine_1k",
    goal_type: "total_mined",
    goal: 1_000,
    refresh_ms: 60 * 60 * 1000,            // 1 hour
    reward_kind: "red_gems",
    reward: 2,
  },
  {
    id: "mine_5k",
    goal_type: "total_mined",
    goal: 5_000,
    refresh_ms: 6 * 60 * 60 * 1000,        // 6 hours
    reward_kind: "red_gems",
    reward: 5,
  },
  {
    id: "mine_25k",
    goal_type: "total_mined",
    goal: 25_000,
    refresh_ms: 24 * 60 * 60 * 1000,       // 24 hours
    reward_kind: "red_gems",
    reward: 25,
    reward_extra: { kind: "gems", amount: 25 },
  },
];

// All 3 quests are always assigned to the player. They run on independent
// timers and are reseeded with a fresh snapshot every time `now >= refresh_at`.
// (Difference vs v1: no random pool selection; player level no longer gates them.)
export function pickDailyQuests(userId, dateStr, playerLevel = 1) {
  // Kept for backwards compatibility with TownPanel callers.
  void userId; void dateStr; void playerLevel;
  return QUEST_POOL;
}

// ─── NPC SHOP — POTIONS / BUFFS ──────────────────────────────────
// All offers are consumable items that grant temporary buffs. Bought with
// RED GEMS (earned from town quests) — see QUEST_POOL above. There is no
// other source of red gems, so the bazaar is now a closed economy of
// quest-effort → potion-power.
// kind: "buff_xp" | "buff_gold" | "buff_spawn" | "buff_rarity"
// payload.duration_ms — how long the buff lasts after activation
// payload.mult — multiplier applied during the buff window
// payload.rarity_tier_bonus — for buff_rarity, how many extra tiers higher to
//                            push spawned cells (capped at unlocked milestones)
export const NPC_SHOP_POOL = [
  // XP potions
  { id: "potion_xp_30m",   kind: "buff_xp",     price_kind: "red_gems", price: 4,  payload: { duration_ms: 30 * 60 * 1000, mult: 2 } },
  { id: "potion_xp_1h",    kind: "buff_xp",     price_kind: "red_gems", price: 10, payload: { duration_ms: 60 * 60 * 1000, mult: 2 } },
  { id: "potion_mega_xp",  kind: "buff_xp",     price_kind: "red_gems", price: 25, payload: { duration_ms: 60 * 60 * 1000, mult: 3 } },
  // Gold potions
  { id: "potion_gold_30m", kind: "buff_gold",   price_kind: "red_gems", price: 4,  payload: { duration_ms: 30 * 60 * 1000, mult: 2 } },
  { id: "potion_gold_1h",  kind: "buff_gold",   price_kind: "red_gems", price: 10, payload: { duration_ms: 60 * 60 * 1000, mult: 2 } },
  // Spawn-speed potions
  { id: "potion_spawn_30m",kind: "buff_spawn",  price_kind: "red_gems", price: 5,  payload: { duration_ms: 30 * 60 * 1000, mult: 2 } },
  // Rarity boost
  { id: "potion_rarity",   kind: "buff_rarity", price_kind: "red_gems", price: 12, payload: { duration_ms: 15 * 60 * 1000, rarity_tier_bonus: 1 } },
];

export const SHOP_ROTATE_INTERVAL_MS = 12 * 60 * 60 * 1000; // 12 hours

// Pick 4 distinct potion offers from the pool, seeded by epoch-half-day so it's
// the same for everyone (community feel) but rotates predictably every 12h.
export function pickNpcShop(epochHalfDay) {
  const out = [];
  const used = new Set();
  let counter = 0;
  while (out.length < 4 && counter < 200) {
    const idx = Math.abs(epochHalfDay * 31 + counter * 53) % NPC_SHOP_POOL.length;
    if (!used.has(idx)) {
      used.add(idx);
      out.push({ slot: out.length, ...NPC_SHOP_POOL[idx], bought: false });
    }
    counter++;
  }
  return out;
}

// ─── HOUSE COSMETICS ────────────────────────────────────────────
// Each cosmetic grants a PERMANENT bonus once OWNED (no need to equip for the
// bonus to apply; equipping only changes the visual). bonus_kind ∈
// {"xp_pct" → +N% XP, "gold_pct" → +N% sell price, "gem_extra" → +N gems on
// every gem pickup}.
// Some cosmetics are paid in gems at a premium price for late-game progression.
export const HOUSE_COSMETICS = [
  // Profile frames — grant XP bonus
  { id: "frame_amber",   kind: "profile_frame", price_kind: "coins", price: 10_000,    bonus_kind: "xp_pct",    bonus: 5,  label_es: "Marco Ámbar",     label_en: "Amber Frame" },
  { id: "frame_emerald", kind: "profile_frame", price_kind: "coins", price: 250_000,   bonus_kind: "xp_pct",    bonus: 10, label_es: "Marco Esmeralda", label_en: "Emerald Frame" },
  { id: "frame_ruby",    kind: "profile_frame", price_kind: "gems",  price: 150,       bonus_kind: "xp_pct",    bonus: 25, label_es: "Marco Rubí",      label_en: "Ruby Frame" },
  // Pickaxe skins — grant gold (sell-price) bonus
  { id: "skin_gold",     kind: "pickaxe_skin",  price_kind: "coins", price: 50_000,    bonus_kind: "gold_pct",  bonus: 5,  label_es: "Pico Dorado",     label_en: "Gold Pickaxe" },
  { id: "skin_ruby",     kind: "pickaxe_skin",  price_kind: "gems",  price: 200,       bonus_kind: "gold_pct",  bonus: 15, label_es: "Pico de Rubí",    label_en: "Ruby Pickaxe" },
  { id: "skin_diamond",  kind: "pickaxe_skin",  price_kind: "gems",  price: 500,       bonus_kind: "gold_pct",  bonus: 25, label_es: "Pico de Diamante",label_en: "Diamond Pickaxe" },
  // Grid backgrounds — grant extra gems on every gem pickup
  { id: "bg_cave",       kind: "grid_bg",       price_kind: "gems",  price: 500,       bonus_kind: "gem_extra", bonus: 1,  label_es: "Fondo Cueva",     label_en: "Cave Background" },
  { id: "bg_deep",       kind: "grid_bg",       price_kind: "gems",  price: 500,       bonus_kind: "gem_extra", bonus: 1,  label_es: "Fondo Abismo",    label_en: "Abyss Background" },
  { id: "bg_lava",       kind: "grid_bg",       price_kind: "gems",  price: 1000,      bonus_kind: "gem_extra", bonus: 2,  label_es: "Fondo Lava",      label_en: "Lava Background" },
];

// Derive the total XP / gold / gem-extra bonuses from OWNED cosmetics.
// owned: state.town.house = { cosmetic_id: true }
export function cosmeticBonuses(state) {
  const owned = state?.town?.house || {};
  let xpPct = 0, goldPct = 0, gemExtra = 0;
  for (const c of HOUSE_COSMETICS) {
    if (!owned[c.id]) continue;
    if (c.bonus_kind === "xp_pct")    xpPct    += c.bonus;
    if (c.bonus_kind === "gold_pct")  goldPct  += c.bonus;
    if (c.bonus_kind === "gem_extra") gemExtra += c.bonus;
  }
  return { xpMult: 1 + xpPct / 100, goldMult: 1 + goldPct / 100, gemExtra };
}

// ─── BUFF HELPERS (potions) ─────────────────────────────────────
// state.buffs = { xp: {until, mult}, gold: {until, mult}, spawn: {until, mult}, rarity: {until, tier_bonus} }
export function isBuffActive(state, kind) {
  const b = state?.buffs?.[kind];
  if (!b) return false;
  return Date.now() < (b.until || 0);
}
export function buffMult(state, kind) {
  return isBuffActive(state, kind) ? (state.buffs[kind].mult || 1) : 1;
}
export function buffRarityTierBonus(state) {
  return isBuffActive(state, "rarity") ? (state.buffs.rarity.tier_bonus || 0) : 0;
}

// ─── THE IDLE MINER (gem upgrade) ────────────────────────────────
// Infinite-level XP multiplier. Each level multiplies XP gain by 1.01.
// Cost(L0→L1) = 1 gem; +1 gem each subsequent level (L9→L10 = 10 gems, etc.).
// Effect compounds with all other XP modifiers (relics, cosmetics, potions).
export function idleMinerXpMult(state) {
  const lvl = state?.gem_upgrades?.the_idle_miner || 0;
  return Math.pow(1.01, lvl);
}
