// =============================================
// MINADICTION — game config v4
// =============================================

export const GRID_SIZE = 10;

// ---------- MINERALS (12) ----------
export const MINERAL_ORDER = [
  "coal", "copper", "iron", "silver", "gold", "platinum",
  "ruby", "emerald", "diamond", "mythril", "alexandrite", "blackopal",
];

// sell = xp * 2
export const MINERALS = {
  coal:        { name: "Coal",        color: "#3F3F46", xp: 1,    sell: 2,     minLevel: 1  },
  copper:      { name: "Copper",      color: "#D97742", xp: 2,    sell: 4,     minLevel: 2  },
  iron:        { name: "Iron",        color: "#A8A29E", xp: 4,    sell: 8,     minLevel: 3  },
  silver:      { name: "Silver",      color: "#E5E7EB", xp: 8,    sell: 16,    minLevel: 4  },
  gold:        { name: "Gold",        color: "#FBBF24", xp: 16,   sell: 32,    minLevel: 5  },
  platinum:    { name: "Platinum",    color: "#CFFAFE", xp: 32,   sell: 64,    minLevel: 6  },
  ruby:        { name: "Ruby",        color: "#F43F5E", xp: 64,   sell: 128,   minLevel: 7  },
  emerald:     { name: "Emerald",     color: "#10B981", xp: 128,  sell: 256,   minLevel: 8  },
  diamond:     { name: "Diamond",     color: "#22D3EE", xp: 256,  sell: 512,   minLevel: 9  },
  mythril:     { name: "Mythril",     color: "#A78BFA", xp: 512,  sell: 1024,  minLevel: 10 },
  alexandrite: { name: "Alexandrite", color: "#EC4899", xp: 1024, sell: 2048,  minLevel: 11 },
  blackopal:   { name: "Black Opal",  color: "#1F2937", xp: 2048, sell: 4096,  minLevel: 12 },
};

export const MAX_LEVEL = 100;

export const LEVEL_THRESHOLDS = (() => {
  const t = { 1: 0, 2: 100 };
  for (let i = 3; i <= MAX_LEVEL; i++) t[i] = t[i - 1] * 4;
  return t;
})();

export function xpForNext(level) {
  if (level >= MAX_LEVEL) return Infinity;
  return LEVEL_THRESHOLDS[level + 1];
}

export function computeLevelFromXp(xp) {
  let lvl = 1;
  for (let i = 2; i <= MAX_LEVEL; i++) {
    if (xp >= LEVEL_THRESHOLDS[i]) lvl = i; else break;
  }
  return lvl;
}

// ---------- SPAWN PROBABILITIES (accepts fortuneMult) ----------
export function computeProbs(level, fortuneMult = 1) {
  const probs = { coal: 1.0 };
  let lastProb = 1.0;
  const maxIdx = Math.min(level, MINERAL_ORDER.length);
  for (let lvl = 2; lvl <= maxIdx; lvl++) {
    const key = MINERAL_ORDER[lvl - 1];
    const newProb = lvl === 2 ? 0.20 : lastProb / 2;
    probs[key] = newProb;
    lastProb = newProb;
  }
  // Apply fortune multiplier to all non-coal probs
  let nonCoal = 0;
  for (const k of MINERAL_ORDER) {
    if (k === "coal") continue;
    if (probs[k]) {
      probs[k] = probs[k] * fortuneMult;
      nonCoal += probs[k];
    }
  }
  // Cap nonCoal at 0.99 so coal always > 1%
  if (nonCoal > 0.99) {
    const scale = 0.99 / nonCoal;
    for (const k of MINERAL_ORDER) {
      if (k === "coal" || !probs[k]) continue;
      probs[k] *= scale;
    }
    nonCoal = 0.99;
  }
  probs.coal = Math.max(0.01, 1 - nonCoal);
  return probs;
}

export function pickMineral(level, fortuneMult = 1, magicMineChance = 0) {
  const probs = computeProbs(level, fortuneMult);
  const r = Math.random();
  let acc = 0;
  let picked = "coal";
  for (const k of MINERAL_ORDER) {
    const p = probs[k] || 0;
    if (p <= 0) continue;
    acc += p;
    if (r < acc) { picked = k; break; }
  }
  // Magic mine: chance to upgrade to next tier — but ONLY if the next tier
  // is already unlocked by the player's level. Otherwise we'd spawn minerals
  // the player hasn't earned yet (e.g. a Ruby at level 6).
  if (magicMineChance > 0 && Math.random() < magicMineChance) {
    const idx = MINERAL_ORDER.indexOf(picked);
    if (idx >= 0 && idx < MINERAL_ORDER.length - 1) {
      const nextKey = MINERAL_ORDER[idx + 1];
      if (MINERALS[nextKey] && level >= MINERALS[nextKey].minLevel) {
        picked = nextKey;
      }
    }
  }
  return picked;
}

// ---------- RARITIES ----------
export const RARITIES = [
  { id: "common",    name: "Common",     prob: 0,        mult: 1,       threshold: 0,           border: "transparent",   glow: "transparent" },
  { id: "uncommon",  name: "Uncommon",   prob: 0.10,     mult: 2,       threshold: 100,         border: "#86EFAC",       glow: "rgba(134,239,172,0.5)" },
  { id: "rare",      name: "Rare",       prob: 0.05,     mult: 5,       threshold: 1000,        border: "#60A5FA",       glow: "rgba(96,165,250,0.6)" },
  { id: "epic",      name: "Epic",       prob: 0.01,     mult: 25,      threshold: 10000,       border: "#FB923C",       glow: "rgba(251,146,60,0.7)" },
  { id: "legendary", name: "Legendary",  prob: 0.001,    mult: 250,     threshold: 100000,      border: "#FCD34D",       glow: "rgba(252,211,77,0.85)" },
  { id: "mythic",    name: "Mythic",     prob: 0.0002,   mult: 1500,    threshold: 1000000,     border: "#DC2626",       glow: "rgba(220,38,38,0.9)" },
  { id: "heroic",    name: "Heroic",     prob: 0.0001,   mult: 5000,    threshold: 10000000,    border: "#0F172A",       glow: "rgba(252,211,77,0.95)" },
  { id: "divine",    name: "Divine",     prob: 0.00001,  mult: 50000,   threshold: 100000000,   border: "#F1F5F9",       glow: "rgba(241,245,249,1)" },
  { id: "ultimate",  name: "Ultimate",   prob: 0.000001, mult: 1000000, threshold: 1000000000,  border: "rainbow",       glow: "rainbow" },
];

export const RARITY_MAP = Object.fromEntries(RARITIES.map((r) => [r.id, r]));

export function unlockedMilestones(progress) {
  let n = 0;
  for (let i = 1; i < RARITIES.length; i++) {
    if (progress >= RARITIES[i].threshold) n = i;
    else break;
  }
  return n;
}

export function nextMilestoneInfo(progress) {
  const unlocked = unlockedMilestones(progress);
  if (unlocked >= RARITIES.length - 1) {
    return { atMax: true, current: RARITIES[unlocked], next: null, prevThr: RARITIES[unlocked].threshold, nextThr: Infinity, pct: 100 };
  }
  const next = RARITIES[unlocked + 1];
  const prevThr = RARITIES[unlocked].threshold;
  const nextThr = next.threshold;
  const pct = Math.max(0, Math.min(100, ((progress - prevThr) / (nextThr - prevThr)) * 100));
  return { atMax: false, current: RARITIES[unlocked], next, prevThr, nextThr, pct };
}

export function pickRarity(progress) {
  const unlocked = unlockedMilestones(progress);
  if (unlocked === 0) return "common";
  const r = Math.random();
  let acc = 0;
  for (let i = unlocked; i >= 1; i--) {
    acc += RARITIES[i].prob;
    if (r < acc) return RARITIES[i].id;
  }
  return "common";
}

// ---------- SHOP UPGRADES (buy with coins) ----------
export const SHOP_UPGRADES = {
  spawn_speed: {
    name: "Spawn Acceleration",
    desc: "Faster mineral spawning (-0.01s per level)",
    icon: "⚡",
    maxLevel: 20,
    cost: (lvl) => 100 * Math.pow(5, lvl),
    // Linear: L0=1000ms, each level subtracts 10ms (0.01s). L20=800ms.
    interval: (lvl) => Math.max(50, 1000 - 10 * lvl),
  },
  fortune: {
    name: "Rare Fortune",
    desc: "Boosts non-coal spawn rates",
    icon: "✦",
    maxLevel: 10,
    cost: (lvl) => 100 * Math.pow(10, lvl),
    multiplier: (lvl) => 1 + 0.1 * lvl, // L1=1.1, L10=2.0
  },
  magic_mine: {
    name: "Magic Vein",
    desc: "Chance to upgrade spawned mineral to the next tier",
    icon: "✸",
    maxLevel: 10,
    cost: (lvl) => 1000 * Math.pow(3, lvl),
    chance: (lvl) => 0.01 * lvl, // L1=1%, L10=10%
  },
  // ─── NEW: paid in COINS (same shop tab as upgrades above) ──────────────────
  money_pickaxe: {
    name: "Pico de Dinero",
    desc: "50% de probabilidad por minado de soltar +nivel monedas extra.",
    icon: "$",
    maxLevel: 20,
    // L1=5000, L2=10000, … L20=100000  (price grows by +5000 each level)
    cost: (lvl) => 5000 * (lvl + 1),
    chance: () => 0.50,           // fixed 50%
    bonus: (lvl) => lvl,           // L1=+1 coin, L20=+20 coins
  },
  gem_mine: {
    name: "Mina de Gemas",
    desc: "Genera ♦ gemas mientras juegas. Toca aquí para recoger (bandeja máx 10).",
    icon: "♦",
    maxLevel: 3,
    // L1=100K, L2=10M, L3=1B
    cost: (lvl) => [100_000, 10_000_000, 1_000_000_000][lvl],
    // gems generated per hour at each level
    gemsPerHour: (lvl) => lvl,
  },
};

export const SHOP_UPGRADE_KEYS = Object.keys(SHOP_UPGRADES);

// ---------- EXTRACTORS (one per mineral, infinite levels, manual-mine triggered) ----------
// Effect: each manual mine of mineral M increments a per-mineral counter.
// When the counter hits 100, the player is awarded `1 × level` extra units of M.
// Counters tick at 1 per manual cell mined, regardless of rarity (each cell = 1).
// Threshold = 100 for ALL minerals. Effect = 1 per level for ALL minerals.
// Cost(L)  = step × L + delta × L(L-1)/2  where step = mineral.sell × 50 and delta = mineral.sell / 2.
//           Cost still scales proportionally to mineral value (more expensive for higher-tier).
// e.g. coal: step=100, delta=1 → L1=100, L2=201, L3=303, L4=406, L5=510 ...
//      copper: step=200, delta=2 → L1=200, L2=402, L3=606, L4=812 ...
const EXTRACTOR_NAMES = {
  coal:        "Carbonador",
  copper:      "Cobreador",
  iron:        "Hierrador",
  silver:      "Plateador",
  gold:        "Dorador",
  platinum:    "Platinador",
  ruby:        "Rubiador",
  emerald:     "Esmeraldador",
  diamond:     "Diamantador",
  mythril:     "Mitrilador",
  alexandrite: "Alejandrinador",
  blackopal:   "Opalonador",
};
export const EXTRACTOR_THRESHOLD = () => 100;        // constant for all minerals
export const EXTRACTOR_EFFECT    = () => 1;          // +1 per level for all minerals
export const EXTRACTOR_COST      = (mineralKey, level) => {
  const step  = MINERALS[mineralKey].sell * 50;
  const delta = MINERALS[mineralKey].sell / 2;
  return step * level + delta * level * (level - 1) / 2;
};
export const EXTRACTORS = Object.fromEntries(
  MINERAL_ORDER.map((k) => [k, {
    id: `extractor_${k}`,
    mineralKey: k,
    name: EXTRACTOR_NAMES[k],
    threshold: 100,
    effect:    1,
    cost:      (lvl) => EXTRACTOR_COST(k, lvl + 1),  // pass current level, returns cost of next
  }])
);

// ---------- AUTO-MINE ----------
// New model (v2): autominers do NOT pick minerals from the grid anymore.
// Every 10s they GENERATE minerals directly into inventory based on yields.
// yields = [common, uncommon, rare, epic, legendary]
// Formula derived from user spec for levels 1-5:
//   common    = lvl
//   uncommon  = max(0, lvl - 2)
//   rare      = max(0, lvl - 4)
//   epic      = max(0, lvl - 6)
//   legendary = max(0, lvl - 8)
export const AUTOMINE_UNLOCK_XP = 100000;
export const AUTOMINE_INTERVAL_MS = 10000;

function autoYields(lvl) {
  return [
    lvl,
    Math.max(0, lvl - 2),
    Math.max(0, lvl - 4),
    Math.max(0, lvl - 6),
    Math.max(0, lvl - 8),
  ];
}

export const AUTOMINE_LEVELS = Array.from({ length: 10 }, (_, i) => {
  const lvl = i + 1;
  return {
    lvl,
    cost: [100_000, 1_000_000, 10_000_000, 100_000_000, 1_000_000_000,
           10_000_000_000, 100_000_000_000, 1_000_000_000_000,
           2_000_000_000_000, 3_000_000_000_000][i],
    interval: AUTOMINE_INTERVAL_MS,
    yields: autoYields(lvl),
  };
});
export const AUTOMINE_MAX_LEVEL = AUTOMINE_LEVELS.length;

// ---------- RELICS ----------
// Permanent stat boosters crafted from minerals. Each relic has its own cost formula.
export const RELICS = {
  super_coal_pickaxe: {
    id: "super_coal_pickaxe",
    name: "Super Coal Pickaxe",
    desc: "A coal-laced miner's tool. Boosts coal sell price ×1.5 per level (multiplicative).",
    maxLevel: 10,
    kind: "sell",
    targetMineral: "coal",
    effectPerLevel: 1.5,
    // L1: {coal:1000}. L2: {coal:5000, copper:1000}. L3: {coal:25000, copper:5000, iron:1000}. Uses minerals starting from index 0 (coal).
    cost: (toLevel) => {
      const cost = {};
      for (let i = 0; i < toLevel; i++) {
        const key = MINERAL_ORDER[i];
        cost[key] = 1000 * Math.pow(5, toLevel - 1 - i);
      }
      return cost;
    },
  },
  copper_gear: {
    id: "copper_gear",
    name: "Copper Gear",
    desc: "An intricate copper cog. Boosts copper sell price ×1.5 per level (multiplicative).",
    maxLevel: 10,
    kind: "sell",
    targetMineral: "copper",
    effectPerLevel: 1.5,
    // Same cascade as pickaxe but starts at copper (index 1) — no coal ever used.
    cost: (toLevel) => {
      const cost = {};
      for (let i = 0; i < toLevel; i++) {
        const key = MINERAL_ORDER[i + 1]; // skip coal
        cost[key] = 1000 * Math.pow(5, toLevel - 1 - i);
      }
      return cost;
    },
  },
  knowledge_helmet: {
    id: "knowledge_helmet",
    name: "Helmet of Knowledge",
    desc: "A radiant miner's helm. Multiplies XP gained from mining (+0.1 per level, ×2 at LV 10).",
    maxLevel: 10,
    kind: "xp",
    effectPerLevel: 0.1, // additive: 1 + 0.1*level
    // L1: coal=3000, copper=2000, iron=1000 → cost(i) = (L+2-i)*1000 for i in [0, L+1].
    cost: (toLevel) => {
      const cost = {};
      const count = toLevel + 2; // number of minerals used at this level
      for (let i = 0; i < count; i++) {
        const key = MINERAL_ORDER[i];
        if (!key) break;
        cost[key] = (toLevel + 2 - i) * 1000;
      }
      return cost;
    },
  },
  gran_veta: {
    id: "gran_veta",
    name: "Gran Veta",
    desc: "A rich ore vein. Hand-mining iron, silver, gold or platinum triggers a 1-second spawn-rate boost of 4% per level (single window, refreshes on every trigger).",
    maxLevel: 10,
    kind: "spawn_boost",
    triggerMinerals: ["iron", "silver", "gold", "platinum"],
    effectPerLevel: 0.04, // 4% faster per level during buff
    buffDuration: 1000,   // ms
    // L1: 4000 of each of the 4 metals. ×4 each level.
    cost: (toLevel) => {
      const amt = 4000 * Math.pow(4, toLevel - 1);
      return { iron: amt, silver: amt, gold: amt, platinum: amt };
    },
  },
};
export const RELIC_KEYS = Object.keys(RELICS);

// Total sell multiplier for a given mineral, factoring in all active sell-kind relics
export function relicSellMultiplier(state, mineralKey) {
  let mult = 1;
  for (const rid of RELIC_KEYS) {
    const r = RELICS[rid];
    const lvl = state.relics?.[rid] || 0;
    if (lvl > 0 && r.kind === "sell" && r.targetMineral === mineralKey) {
      mult *= Math.pow(r.effectPerLevel, lvl);
    }
  }
  return mult;
}

// Total XP multiplier from active xp-kind relics (additive per level: 1 + 0.1*L → ×2 at L10)
export function relicXpMultiplier(state) {
  let mult = 1;
  for (const rid of RELIC_KEYS) {
    const r = RELICS[rid];
    const lvl = state.relics?.[rid] || 0;
    if (lvl > 0 && r.kind === "xp") {
      mult *= (1 + r.effectPerLevel * lvl);
    }
  }
  return mult;
}

// Apply rounding policy: truncate to 1 decimal place first, then round half-up.
// Uses a small epsilon to avoid float-point errors.
export function applySellRounding(rawValue) {
  const oneDec = Math.floor(rawValue * 10 + 1e-9) / 10;
  return Math.round(oneDec);
}

// Returns the final sell price (integer coins) for selling qty units of mineralKey
export function computeSellPrice(state, mineralKey, qty) {
  const m = MINERALS[mineralKey];
  if (!m || qty <= 0) return 0;
  const mult = relicSellMultiplier(state, mineralKey);
  // Gem upgrade "Me Gusta el Dinero" — multiplicative +10% per level.
  const gemMult = GEM_UPGRADES.money_gem.multiplier(state?.gem_upgrades?.money_gem || 0);
  return applySellRounding(m.sell * qty * mult * gemMult);
}

// Returns the reserved amount for a mineral due to the pinned relic (cost of its next level)
export function reservedFor(state, mineralKey) {
  const rid = state?.pinned_relic;
  if (!rid) return 0;
  const cfg = RELICS[rid];
  if (!cfg) return 0;
  const cur = state.relics?.[rid] || 0;
  if (cur >= cfg.maxLevel) return 0;
  const cost = cfg.cost(cur + 1);
  return cost[mineralKey] || 0;
}

// Returns the maximum amount of this mineral the player is allowed to sell right now
// (factoring in sell-lock and pinned-relic reservation).
export function sellableAmount(state, mineralKey) {
  if (state?.sell_locks?.[mineralKey]) return 0;
  const have = state.inventory?.[mineralKey] || 0;
  return Math.max(0, have - reservedFor(state, mineralKey));
}

// ---------- ACHIEVEMENTS ----------
export const ACHIEVEMENTS = [
  { id: "first_mine",      name: "First Strike",      desc: "Mine your first mineral",      check: (s) => s.stats.total_mined >= 1 },
  { id: "miner_100",       name: "Apprentice",        desc: "Mine 100 minerals",            check: (s) => s.stats.total_mined >= 100 },
  { id: "miner_1k",        name: "Seasoned Miner",    desc: "Mine 1,000 minerals",          check: (s) => s.stats.total_mined >= 1000 },
  { id: "miner_10k",       name: "Mountain Crusher",  desc: "Mine 10,000 minerals",         check: (s) => s.stats.total_mined >= 10000 },
  { id: "lvl_5",           name: "Goldseeker",        desc: "Reach player level 5",         check: (s) => s.level >= 5 },
  { id: "lvl_10",          name: "Mythril Lord",      desc: "Reach player level 10",        check: (s) => s.level >= 10 },
  { id: "lvl_20",          name: "Deep Veteran",      desc: "Reach player level 20",        check: (s) => s.level >= 20 },
  { id: "rich_10k",        name: "Pocket Change",     desc: "Earn 10,000 coins",            check: (s) => s.stats.total_coins_earned >= 10000 },
  { id: "rich_1m",         name: "Coin Tycoon",       desc: "Earn 1,000,000 coins",         check: (s) => s.stats.total_coins_earned >= 1000000 },
  { id: "first_uncommon",  name: "A Splash of Color", desc: "Mine your first uncommon",     check: (s) => (s.stats.rarity_mined?.uncommon || 0) >= 1 },
  { id: "first_rare",      name: "Hidden Treasure",   desc: "Mine your first rare",         check: (s) => (s.stats.rarity_mined?.rare || 0) >= 1 },
  { id: "first_epic",      name: "Epic Find",         desc: "Mine your first epic",         check: (s) => (s.stats.rarity_mined?.epic || 0) >= 1 },
  { id: "first_legendary", name: "Legend Born",       desc: "Mine your first legendary",    check: (s) => (s.stats.rarity_mined?.legendary || 0) >= 1 },
  { id: "first_mythic",    name: "Myth Made Real",    desc: "Mine your first mythic",       check: (s) => (s.stats.rarity_mined?.mythic || 0) >= 1 },
  { id: "first_heroic",    name: "Hero's Journey",    desc: "Mine your first heroic",       check: (s) => (s.stats.rarity_mined?.heroic || 0) >= 1 },
  { id: "first_divine",    name: "Touched by Gods",   desc: "Mine your first divine",       check: (s) => (s.stats.rarity_mined?.divine || 0) >= 1 },
  { id: "first_ultimate",  name: "Beyond Reality",    desc: "Mine your first ultimate",     check: (s) => (s.stats.rarity_mined?.ultimate || 0) >= 1 },
  { id: "automine",        name: "Mechanized",        desc: "Unlock auto-mining (100K XP)", check: (s) => s.xp >= AUTOMINE_UNLOCK_XP },
];

// ---------- FORMATTERS ----------
export function fmt(n) {
  if (n == null) return "0";
  if (n < 1000) return Math.floor(n).toString();
  if (n < 1e6) return (n / 1e3).toFixed(n < 1e4 ? 2 : 1).replace(/\.0+$/, "") + "K";
  if (n < 1e9) return (n / 1e6).toFixed(n < 1e7 ? 2 : 1).replace(/\.0+$/, "") + "M";
  if (n < 1e12) return (n / 1e9).toFixed(n < 1e10 ? 2 : 1).replace(/\.0+$/, "") + "B";
  if (n < 1e15) return (n / 1e12).toFixed(2).replace(/\.0+$/, "") + "T";
  return n.toExponential(2);
}

export function fmtPct(p) {
  if (p == null || p <= 0) return "0%";
  if (p >= 0.01) return (p * 100).toFixed(2).replace(/\.?0+$/, "") + "%";
  if (p >= 0.0001) return (p * 100).toFixed(4).replace(/\.?0+$/, "") + "%";
  return (p * 100).toExponential(2) + "%";
}

export function fmtExact(n) {
  if (n == null) return "0";
  return Math.floor(n).toLocaleString();
}


// ---------- GEMS (premium currency) ----------
export const GEM_SPAWN_INTERVAL = 5 * 60 * 1000; // 5 minutes
export const GEM_MAX_ON_GRID = 2;

// ---------- SKILLS ----------
export const SKILLS = {
  hitomania: {
    id: "hitomania",
    name: "Hitomanía",
    desc: "Spawned cells are upgraded one rarity tier (toward your unlocked milestones) with +10% chance per level. Lasts 30s; 9m30s cooldown.",
    kind: "normal",
    maxLevel: 10,
    unlockCost: 5,
    nextLevelCost: (curLvl) => (curLvl + 1) * 5,
    duration: 30 * 1000,
    cooldown: 9.5 * 60 * 1000,
    effectAt: (lvl) => lvl * 0.1, // probability
  },
  prisa_minera: {
    id: "prisa_minera",
    name: "Prisa Minera",
    desc: "Mineral spawn rate +10% per level. Lasts 1 minute; 9-minute cooldown.",
    kind: "normal",
    maxLevel: 10,
    unlockCost: 5,
    nextLevelCost: (curLvl) => (curLvl + 1) * 5,
    duration: 60 * 1000,
    cooldown: 9 * 60 * 1000,
    effectAt: (lvl) => lvl * 0.1, // spawn rate boost fraction
  },
  super_value: {
    id: "super_value",
    name: "Super Value",
    desc: "Manual mining gives ×(1+level) XP and milestone progress for 1 minute. Epic skill.",
    kind: "epic",
    maxLevel: 9,
    unlockCost: 10,
    nextLevelCost: (curLvl) => (curLvl + 1) * 10,
    duration: 60 * 1000,
    cooldown: 29 * 60 * 1000,
    effectAt: (lvl) => lvl + 1, // XP multiplier
  },
};
export const SKILL_KEYS = Object.keys(SKILLS);

// ────────────────────────────────────────────────────────────────────────────
// GEM-PAID UPGRADES (separate sub-tab inside Shop)
// Persisted under `state.gem_upgrades[id] = level`.
// ────────────────────────────────────────────────────────────────────────────
export const GEM_UPGRADES = {
  spawn_gem: {
    name: "El Tiempo es Mineral",
    desc: "Reduce el tiempo de aparición de minerales en 0.01s por nivel.",
    icon: "⏱",
    maxLevel: 10,
    cost: () => 50,
    secondsPerLevel: 0.01, // subtract per level from base spawn interval
  },
  money_gem: {
    name: "Me Gusta el Dinero",
    desc: "Aumenta el precio de venta de minerales un 10% por nivel (multiplicativo).",
    icon: "💰",
    maxLevel: 20,
    cost: () => 50,
    multiplier: (lvl) => Math.pow(1.10, lvl), // L1 = 1.10x, L20 ≈ 6.73x
  },
  // Infinite-level XP booster. Cost ramps 1, 2, 3, … gems per level. XP gain is
  // multiplied by 1.01^level so each level adds +1% multiplicatively.
  the_idle_miner: {
    name: "The Idle Miner",
    desc: "Aumenta la ganancia de XP un 1% por nivel (multiplicativo). Nivel infinito.",
    icon: "♾",
    maxLevel: Infinity,
    cost: (lvl) => lvl + 1,                   // L0→L1 = 1, L9→L10 = 10, L99→L100 = 100
    xpMultiplier: (lvl) => Math.pow(1.01, lvl),
  },
};
export const GEM_UPGRADE_KEYS = Object.keys(GEM_UPGRADES);

// Gem-mine constants ────────────────────────────────────────────────────────
export const GEM_MINE_TRAY_MAX = 10;                  // tray caps at 10 gems
export const GEM_MINE_INTERVAL_MS = 60 * 60 * 1000;   // 1 gem per hour per level
// Town unlock ───────────────────────────────────────────────────────────────
export const TOWN_UNLOCK_LEVEL = 7;

