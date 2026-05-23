// MINADICTION — Town / Pueblo config
// Unlocks at level 7 (see TOWN_UNLOCK_LEVEL in gameConfig.js)
// ─────────────────────────────────────────────────────────────────

// ─── DAILY QUEST POOL ────────────────────────────────────────────
// Tiered pool. Tier name → list of quests. Each tier requires the player
// to be at least `min_level`. Reward scales with difficulty.
// goal_type maps onto stats deltas; see questProgress() in TownPanel.
export const QUEST_POOL = [
  // Easy tier — always available
  { id: "mine_50",     tier: "easy",   min_level: 1,  goal_type: "total_mined",        goal: 50,     reward_kind: "coins", reward: 500 },
  { id: "coins_5k",    tier: "easy",   min_level: 1,  goal_type: "total_coins_earned", goal: 5_000,  reward_kind: "coins", reward: 1_500 },
  { id: "xp_5k",       tier: "easy",   min_level: 1,  goal_type: "total_xp_earned",    goal: 5_000,  reward_kind: "coins", reward: 2_500 },
  // Medium — unlocks at lvl 7
  { id: "mine_200",    tier: "medium", min_level: 7,  goal_type: "total_mined",        goal: 200,    reward_kind: "gems",  reward: 8 },
  { id: "rare_1",      tier: "medium", min_level: 7,  goal_type: "rare_or_above",      goal: 1,      reward_kind: "gems",  reward: 10 },
  { id: "coins_50k",   tier: "medium", min_level: 7,  goal_type: "total_coins_earned", goal: 50_000, reward_kind: "gems",  reward: 12 },
  { id: "xp_50k",      tier: "medium", min_level: 7,  goal_type: "total_xp_earned",    goal: 50_000, reward_kind: "gems",  reward: 15 },
  // Hard — unlocks at lvl 15
  { id: "mine_500",    tier: "hard",   min_level: 15, goal_type: "total_mined",        goal: 500,    reward_kind: "gems",  reward: 25 },
  { id: "rare_5",      tier: "hard",   min_level: 15, goal_type: "rare_or_above",      goal: 5,      reward_kind: "gems",  reward: 30 },
  { id: "epic_1",      tier: "hard",   min_level: 15, goal_type: "epic_or_above",      goal: 1,      reward_kind: "gems",  reward: 40 },
  { id: "coins_500k",  tier: "hard",   min_level: 15, goal_type: "total_coins_earned", goal: 500_000,reward_kind: "gems",  reward: 35 },
  // Epic — unlocks at lvl 25
  { id: "mine_2k",     tier: "epic",   min_level: 25, goal_type: "total_mined",        goal: 2_000,  reward_kind: "gems",  reward: 75 },
  { id: "epic_3",      tier: "epic",   min_level: 25, goal_type: "epic_or_above",      goal: 3,      reward_kind: "gems",  reward: 100 },
  { id: "xp_1m",       tier: "epic",   min_level: 25, goal_type: "total_xp_earned",    goal: 1_000_000, reward_kind: "gems", reward: 80 },
  // Legendary — unlocks at lvl 40
  { id: "legendary_1", tier: "legendary", min_level: 40, goal_type: "legendary_or_above", goal: 1,    reward_kind: "gems",  reward: 200 },
  { id: "mine_10k",    tier: "legendary", min_level: 40, goal_type: "total_mined",        goal: 10_000, reward_kind: "gems",  reward: 150 },
];

// Pick 3 daily quests for the player based on their level. Prefer the highest
// 3 tiers they qualify for; seeded by user+date so it's stable across refreshes.
export function pickDailyQuests(userId, dateStr, playerLevel = 1) {
  const eligible = QUEST_POOL.filter((q) => playerLevel >= q.min_level);
  if (eligible.length === 0) return [];
  // Group by tier, in difficulty order
  const TIER_ORDER = ["legendary", "epic", "hard", "medium", "easy"];
  const byTier = TIER_ORDER.map((t) => eligible.filter((q) => q.tier === t)).filter((arr) => arr.length > 0);
  // Stable hash from user+date for deterministic picks within the day
  let h = 0;
  const s = `${userId}|${dateStr}`;
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  const out = [];
  // Pick 1 quest from each of the top-3 available tiers, falling back to lower
  // tiers if the player doesn't qualify for 3 distinct tiers yet.
  let salt = 0;
  for (const tierArr of byTier) {
    if (out.length >= 3) break;
    const idx = Math.abs(h + salt * 17) % tierArr.length;
    out.push(tierArr[idx]);
    salt++;
  }
  // If we still don't have 3, pull more from the highest tier we got.
  while (out.length < 3 && byTier.length > 0) {
    const t = byTier[0];
    const idx = Math.abs(h + salt * 23) % t.length;
    const cand = t[idx];
    if (!out.find((q) => q.id === cand.id)) out.push(cand);
    salt++;
    if (salt > 50) break; // safety
  }
  return out.slice(0, 3);
}

// ─── NPC SHOP — POTIONS / BUFFS ──────────────────────────────────
// All offers are consumable items that grant temporary buffs. Bought with gems
// (premium feel) — no more mineral/gem bundles.
// kind: "buff_xp" | "buff_gold" | "buff_spawn" | "buff_rarity"
// payload.duration_ms — how long the buff lasts after activation
// payload.mult — multiplier applied during the buff window
// payload.rarity_tier_bonus — for buff_rarity, how many extra tiers higher to
//                            push spawned cells (capped at unlocked milestones)
export const NPC_SHOP_POOL = [
  // XP potions
  { id: "potion_xp_30m",   kind: "buff_xp",     price_kind: "gems", price: 15,  payload: { duration_ms: 30 * 60 * 1000, mult: 2 } },
  { id: "potion_xp_1h",    kind: "buff_xp",     price_kind: "gems", price: 40,  payload: { duration_ms: 60 * 60 * 1000, mult: 2 } },
  { id: "potion_mega_xp",  kind: "buff_xp",     price_kind: "gems", price: 100, payload: { duration_ms: 60 * 60 * 1000, mult: 3 } },
  // Gold potions
  { id: "potion_gold_30m", kind: "buff_gold",   price_kind: "gems", price: 15,  payload: { duration_ms: 30 * 60 * 1000, mult: 2 } },
  { id: "potion_gold_1h",  kind: "buff_gold",   price_kind: "gems", price: 40,  payload: { duration_ms: 60 * 60 * 1000, mult: 2 } },
  // Spawn-speed potions
  { id: "potion_spawn_30m",kind: "buff_spawn",  price_kind: "gems", price: 20,  payload: { duration_ms: 30 * 60 * 1000, mult: 2 } },
  // Rarity boost
  { id: "potion_rarity",   kind: "buff_rarity", price_kind: "gems", price: 50,  payload: { duration_ms: 15 * 60 * 1000, rarity_tier_bonus: 1 } },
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
  { id: "bg_cave",       kind: "grid_bg",       price_kind: "coins", price: 25_000,    bonus_kind: "gem_extra", bonus: 1,  label_es: "Fondo Cueva",     label_en: "Cave Background" },
  { id: "bg_deep",       kind: "grid_bg",       price_kind: "gems",  price: 250,       bonus_kind: "gem_extra", bonus: 2,  label_es: "Fondo Abismo",    label_en: "Abyss Background" },
  { id: "bg_lava",       kind: "grid_bg",       price_kind: "gems",  price: 600,       bonus_kind: "gem_extra", bonus: 3,  label_es: "Fondo Lava",      label_en: "Lava Background" },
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
