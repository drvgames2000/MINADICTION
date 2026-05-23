// MINADICTION — Town / Pueblo config
// Unlocks at level 7 (see TOWN_UNLOCK_LEVEL in gameConfig.js)
// ─────────────────────────────────────────────────────────────────

// Daily quest pool. Each quest has a goal_type that maps onto a snapshot
// taken at quest assignment time, and progress = current - snapshot.
// reward_kind: "coins" | "gems"
export const QUEST_POOL = [
  { id: "mine_50",       goal_type: "total_mined",         goal: 50,    reward_kind: "coins", reward: 500 },
  { id: "mine_200",      goal_type: "total_mined",         goal: 200,   reward_kind: "gems",  reward: 5 },
  { id: "mine_500",      goal_type: "total_mined",         goal: 500,   reward_kind: "gems",  reward: 10 },
  { id: "coins_5k",      goal_type: "total_coins_earned",  goal: 5000,  reward_kind: "coins", reward: 1000 },
  { id: "coins_50k",     goal_type: "total_coins_earned",  goal: 50000, reward_kind: "gems",  reward: 10 },
  { id: "rare_1",        goal_type: "rare_or_above",       goal: 1,     reward_kind: "gems",  reward: 10 },
  { id: "rare_5",        goal_type: "rare_or_above",       goal: 5,     reward_kind: "gems",  reward: 20 },
  { id: "epic_1",        goal_type: "epic_or_above",       goal: 1,     reward_kind: "gems",  reward: 15 },
  { id: "xp_5k",         goal_type: "total_xp_earned",     goal: 5000,  reward_kind: "coins", reward: 2000 },
  { id: "xp_50k",        goal_type: "total_xp_earned",     goal: 50000, reward_kind: "gems",  reward: 25 },
];

// Pick 3 random quests for the day (deterministic from date+user so it stays
// stable across refreshes within the same day).
export function pickDailyQuests(userId, dateStr) {
  // Simple hash → pick 3 distinct indices
  let h = 0;
  const s = `${userId}|${dateStr}`;
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  const picked = new Set();
  const out = [];
  let counter = 0;
  while (out.length < 3 && counter < 100) {
    const idx = Math.abs(h + counter * 17) % QUEST_POOL.length;
    if (!picked.has(idx)) {
      picked.add(idx);
      out.push(QUEST_POOL[idx]);
    }
    counter++;
  }
  return out;
}

// NPC Shop — Rotating bazaar. 4 slots, rotates every 12h.
// kind: "gems_for_coins" | "coins_for_gems" | "xp_pack" | "mineral_bundle"
export const NPC_SHOP_POOL = [
  // Buy gems with coins (premium rate)
  { id: "gems_5_for_coins",  kind: "gems_for_coins",   price_kind: "coins", price: 25000,    payload: { gems: 5 } },
  { id: "gems_20_for_coins", kind: "gems_for_coins",   price_kind: "coins", price: 200000,   payload: { gems: 20 } },
  { id: "gems_50_for_coins", kind: "gems_for_coins",   price_kind: "coins", price: 800000,   payload: { gems: 50 } },
  // Buy XP pack with coins
  { id: "xp_5k",   kind: "xp_pack", price_kind: "coins", price: 10000,  payload: { xp: 5000 } },
  { id: "xp_50k",  kind: "xp_pack", price_kind: "coins", price: 75000,  payload: { xp: 50000 } },
  { id: "xp_500k", kind: "xp_pack", price_kind: "gems",  price: 25,     payload: { xp: 500000 } },
  // Mineral bundles (random low-tier minerals based on player level — picked at gen time)
  { id: "coal_100",   kind: "mineral_bundle", price_kind: "coins", price: 5000,  payload: { mineral: "coal",   qty: 100 } },
  { id: "copper_100", kind: "mineral_bundle", price_kind: "coins", price: 12000, payload: { mineral: "copper", qty: 100 } },
  { id: "iron_50",    kind: "mineral_bundle", price_kind: "coins", price: 18000, payload: { mineral: "iron",   qty: 50 } },
  { id: "silver_50",  kind: "mineral_bundle", price_kind: "coins", price: 35000, payload: { mineral: "silver", qty: 50 } },
  // Coin bundle for gems (great early-game value)
  { id: "coins_10k_gems",   kind: "coins_for_gems", price_kind: "gems", price: 5,  payload: { coins: 10000 } },
  { id: "coins_100k_gems",  kind: "coins_for_gems", price_kind: "gems", price: 30, payload: { coins: 100000 } },
];

export const SHOP_ROTATE_INTERVAL_MS = 12 * 60 * 60 * 1000; // 12 hours

// Pick 4 distinct NPC offers, seeded by epoch-half-day so it's the same for everyone (community feel)
// but rotates predictably.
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

// House cosmetics — one-time purchase with coins. Stored as bool flags in
// state.town.house[cosmetic_id]. Visual hooks can be added later; for now they
// are just collectibles that show their unlocked state in the panel.
export const HOUSE_COSMETICS = [
  { id: "frame_amber",  kind: "profile_frame", price: 10_000,    label_es: "Marco Ámbar",        label_en: "Amber Frame" },
  { id: "frame_emerald",kind: "profile_frame", price: 100_000,   label_es: "Marco Esmeralda",    label_en: "Emerald Frame" },
  { id: "frame_ruby",   kind: "profile_frame", price: 1_000_000, label_es: "Marco Rubí",         label_en: "Ruby Frame" },
  { id: "skin_gold",    kind: "pickaxe_skin",  price: 50_000,    label_es: "Pico Dorado",        label_en: "Gold Pickaxe" },
  { id: "skin_ruby",    kind: "pickaxe_skin",  price: 500_000,   label_es: "Pico de Rubí",       label_en: "Ruby Pickaxe" },
  { id: "skin_diamond", kind: "pickaxe_skin",  price: 5_000_000, label_es: "Pico de Diamante",   label_en: "Diamond Pickaxe" },
  { id: "bg_cave",      kind: "grid_bg",       price: 25_000,    label_es: "Fondo Cueva",        label_en: "Cave Background" },
  { id: "bg_deep",      kind: "grid_bg",       price: 250_000,   label_es: "Fondo Abismo",       label_en: "Abyss Background" },
  { id: "bg_lava",      kind: "grid_bg",       price: 2_500_000, label_es: "Fondo Lava",         label_en: "Lava Background" },
];
