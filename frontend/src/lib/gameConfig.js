// =============================================
// MINADICTION — game config v3
// =============================================

export const GRID_SIZE = 15;

// ---------- MINERALS (12) ----------
export const MINERAL_ORDER = [
  "coal", "copper", "iron", "silver", "gold", "platinum",
  "ruby", "emerald", "diamond", "mythril", "alexandrite", "blackopal",
];

export const MINERALS = {
  coal:        { name: "Coal",        color: "#3F3F46", xp: 1,    sell: 1,        minLevel: 1  },
  copper:      { name: "Copper",      color: "#D97742", xp: 2,    sell: 3,        minLevel: 2  },
  iron:        { name: "Iron",        color: "#A8A29E", xp: 4,    sell: 8,        minLevel: 3  },
  silver:      { name: "Silver",      color: "#E5E7EB", xp: 8,    sell: 20,       minLevel: 4  },
  gold:        { name: "Gold",        color: "#FBBF24", xp: 16,   sell: 50,       minLevel: 5  },
  platinum:    { name: "Platinum",    color: "#CFFAFE", xp: 32,   sell: 120,      minLevel: 6  },
  ruby:        { name: "Ruby",        color: "#F43F5E", xp: 64,   sell: 320,      minLevel: 7  },
  emerald:     { name: "Emerald",     color: "#10B981", xp: 128,  sell: 800,      minLevel: 8  },
  diamond:     { name: "Diamond",     color: "#22D3EE", xp: 256,  sell: 2000,     minLevel: 9  },
  mythril:     { name: "Mythril",     color: "#A78BFA", xp: 512,  sell: 5000,     minLevel: 10 },
  alexandrite: { name: "Alexandrite", color: "#EC4899", xp: 1024, sell: 14000,    minLevel: 11 },
  blackopal:   { name: "Black Opal",  color: "#1F2937", xp: 2048, sell: 40000,    minLevel: 12 },
};

export const MAX_LEVEL = 100;

// Level thresholds: L1=0, L2=100, then each level is 4× the previous threshold
export const LEVEL_THRESHOLDS = (() => {
  const t = { 1: 0, 2: 100 };
  for (let i = 3; i <= MAX_LEVEL; i++) t[i] = t[i - 1] * 4;
  return t;
})();

export function xpForNext(level) {
  if (level >= MAX_LEVEL) return Infinity;
  return LEVEL_THRESHOLDS[level + 1];
}

// Compute the actual level you should be at given an XP amount,
// using the current LEVEL_THRESHOLDS. This is the source of truth —
// any saved level field must be reconciled against it on load.
export function computeLevelFromXp(xp) {
  let lvl = 1;
  for (let i = 2; i <= MAX_LEVEL; i++) {
    if (xp >= LEVEL_THRESHOLDS[i]) lvl = i; else break;
  }
  return lvl;
}

// ---------- SPAWN PROBABILITIES ----------
// L1: coal 100%
// L2: copper 20%, coal 80%
// L3+: newly unlocked = half of previously unlocked; remaining subtracted from coal
export function computeProbs(level) {
  const probs = { coal: 1.0 };
  let lastProb = 1.0;
  const maxIdx = Math.min(level, MINERAL_ORDER.length);
  for (let lvl = 2; lvl <= maxIdx; lvl++) {
    const key = MINERAL_ORDER[lvl - 1]; // mineral unlocked at this level
    const newProb = lvl === 2 ? 0.20 : lastProb / 2;
    probs[key] = newProb;
    probs.coal -= newProb;
    lastProb = newProb;
  }
  if (probs.coal < 0) probs.coal = 0;
  return probs;
}

export function pickMineral(level) {
  const probs = computeProbs(level);
  const r = Math.random();
  let acc = 0;
  for (const k of MINERAL_ORDER) {
    const p = probs[k] || 0;
    if (p <= 0) continue;
    acc += p;
    if (r < acc) return k;
  }
  return "coal";
}

// ---------- RARITIES (milestones per mineral) ----------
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

// ---------- AUTO-MINE ----------
export const AUTOMINE_UNLOCK_XP = 100000;

export const AUTOMINE_LEVELS = [
  { lvl: 1,  cost: 100_000,           interval: 10000, maxRarityIdx: 1 },
  { lvl: 2,  cost: 1_000_000,         interval: 9000,  maxRarityIdx: 1 },
  { lvl: 3,  cost: 10_000_000,        interval: 8000,  maxRarityIdx: 2 },
  { lvl: 4,  cost: 100_000_000,       interval: 7000,  maxRarityIdx: 2 },
  { lvl: 5,  cost: 1_000_000_000,     interval: 6000,  maxRarityIdx: 3 },
  { lvl: 6,  cost: 10_000_000_000,    interval: 5000,  maxRarityIdx: 3 },
  { lvl: 7,  cost: 100_000_000_000,   interval: 4000,  maxRarityIdx: 4 },
  { lvl: 8,  cost: 1_000_000_000_000, interval: 3000,  maxRarityIdx: 4 },
  { lvl: 9,  cost: 2_000_000_000_000, interval: 2000,  maxRarityIdx: 4 },
  { lvl: 10, cost: 3_000_000_000_000, interval: 1000,  maxRarityIdx: 4 },
];
export const AUTOMINE_MAX_LEVEL = AUTOMINE_LEVELS.length;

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

// Probability formatted as a readable percentage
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
