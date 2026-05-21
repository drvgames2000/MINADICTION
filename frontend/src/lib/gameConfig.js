// =============================================
// Mining game configuration — v2 (rarities, milestones, auto-mine)
// =============================================

export const GRID_SIZE = 15;

// ---------- MINERALS (10 levels) ----------
export const MINERALS = {
  coal:      { name: "Coal",      color: "#4A4A55", xp: 1,    sell: 1,     shape: "square",   minLevel: 1 },
  copper:    { name: "Copper",    color: "#D97742", xp: 3,    sell: 4,     shape: "triangle", minLevel: 2 },
  iron:      { name: "Iron",      color: "#D1D5DB", xp: 5,    sell: 10,    shape: "hexagon",  minLevel: 3 },
  silver:    { name: "Silver",    color: "#CBD5E1", xp: 8,    sell: 20,    shape: "diamond",  minLevel: 4 },
  gold:      { name: "Gold",      color: "#FBBF24", xp: 15,   sell: 50,    shape: "diamond",  minLevel: 5 },
  ruby:      { name: "Ruby",      color: "#F43F5E", xp: 30,   sell: 120,   shape: "octagon",  minLevel: 6 },
  emerald:   { name: "Emerald",   color: "#10B981", xp: 60,   sell: 300,   shape: "hexagon",  minLevel: 7 },
  diamond:   { name: "Diamond",   color: "#22D3EE", xp: 120,  sell: 800,   shape: "diamond",  minLevel: 8 },
  mythril:   { name: "Mythril",   color: "#A78BFA", xp: 250,  sell: 2500,  shape: "star",     minLevel: 9 },
  voidstone: { name: "Voidstone", color: "#D946EF", xp: 500,  sell: 8000,  shape: "star",     minLevel: 10 },
};

export const MAX_LEVEL = 10;

export const LEVEL_THRESHOLDS = {
  1: 0,
  2: 10,
  3: 50,
  4: 150,
  5: 400,
  6: 1200,
  7: 3500,
  8: 10000,
  9: 30000,
  10: 100000,
};

export function xpForNext(level) {
  if (level >= MAX_LEVEL) return Infinity;
  return LEVEL_THRESHOLDS[level + 1];
}

// ---------- BASE MINERAL SPAWN TABLE (which mineral, regardless of rarity) ----------
// Probabilities for each mineral at given player level. Coal fills remainder.
export const MINERAL_SPAWN = {
  1:  { coal: 1.0 },
  2:  { copper: 0.10, coal: 0.90 },
  3:  { iron: 0.05, copper: 0.10, coal: 0.85 },
  4:  { silver: 0.03, iron: 0.05, copper: 0.10, coal: 0.82 },
  5:  { gold: 0.02, silver: 0.03, iron: 0.05, copper: 0.10, coal: 0.80 },
  6:  { ruby: 0.01, gold: 0.02, silver: 0.03, iron: 0.05, copper: 0.10, coal: 0.79 },
  7:  { emerald: 0.005, ruby: 0.01, gold: 0.02, silver: 0.03, iron: 0.05, copper: 0.10, coal: 0.785 },
  8:  { diamond: 0.002, emerald: 0.005, ruby: 0.01, gold: 0.02, silver: 0.03, iron: 0.05, copper: 0.10, coal: 0.783 },
  9:  { mythril: 0.001, diamond: 0.002, emerald: 0.005, ruby: 0.01, gold: 0.02, silver: 0.03, iron: 0.05, copper: 0.10, coal: 0.782 },
  10: { voidstone: 0.0005, mythril: 0.001, diamond: 0.002, emerald: 0.005, ruby: 0.01, gold: 0.02, silver: 0.03, iron: 0.05, copper: 0.10, coal: 0.7815 },
};

export function pickMineral(level) {
  const table = MINERAL_SPAWN[Math.min(level, MAX_LEVEL)] || MINERAL_SPAWN[1];
  const entries = Object.entries(table).sort((a, b) => a[1] - b[1]);
  const r = Math.random();
  let acc = 0;
  for (const [k, v] of entries) {
    acc += v;
    if (r < acc) return k;
  }
  return "coal";
}

// ---------- RARITIES ----------
// Each rarity is unlocked per-mineral when its progress reaches threshold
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

// How many milestones a mineral has unlocked given its total progress
export function unlockedMilestones(progress) {
  let n = 0;
  for (let i = 1; i < RARITIES.length; i++) {
    if (progress >= RARITIES[i].threshold) n = i;
    else break;
  }
  return n;
}

// Pick a rarity for a given mineral based on its progress
export function pickRarity(progress) {
  const unlocked = unlockedMilestones(progress);
  if (unlocked === 0) return "common";
  // Roll from rarest unlocked down to uncommon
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

// per-level config: cost, interval (ms), max rarity index allowed
export const AUTOMINE_LEVELS = [
  { lvl: 1,  cost: 100_000,        interval: 10000, maxRarityIdx: 1 }, // up to uncommon
  { lvl: 2,  cost: 1_000_000,      interval: 9000,  maxRarityIdx: 1 },
  { lvl: 3,  cost: 10_000_000,     interval: 8000,  maxRarityIdx: 2 }, // up to rare
  { lvl: 4,  cost: 100_000_000,    interval: 7000,  maxRarityIdx: 2 },
  { lvl: 5,  cost: 1_000_000_000,  interval: 6000,  maxRarityIdx: 3 }, // up to epic
  { lvl: 6,  cost: 10_000_000_000, interval: 5000,  maxRarityIdx: 3 },
  { lvl: 7,  cost: 10_000_000_000, interval: 4000,  maxRarityIdx: 4 }, // legendary
  { lvl: 8,  cost: 100_000_000_000,interval: 3000,  maxRarityIdx: 4 },
  { lvl: 9,  cost: 200_000_000_000,interval: 2000,  maxRarityIdx: 4 },
  { lvl: 10, cost: 300_000_000_000,interval: 1000,  maxRarityIdx: 4 },
];
export const AUTOMINE_MAX_LEVEL = AUTOMINE_LEVELS.length;

// ---------- ACHIEVEMENTS ----------
export const ACHIEVEMENTS = [
  { id: "first_mine",     name: "First Strike",      desc: "Mine your first mineral",      check: (s) => s.stats.total_mined >= 1 },
  { id: "miner_100",      name: "Apprentice",        desc: "Mine 100 minerals",            check: (s) => s.stats.total_mined >= 100 },
  { id: "miner_1k",       name: "Seasoned Miner",    desc: "Mine 1,000 minerals",          check: (s) => s.stats.total_mined >= 1000 },
  { id: "miner_10k",      name: "Mountain Crusher",  desc: "Mine 10,000 minerals",         check: (s) => s.stats.total_mined >= 10000 },
  { id: "lvl_5",          name: "Goldseeker",        desc: "Reach player level 5",         check: (s) => s.level >= 5 },
  { id: "lvl_10",         name: "Voidwalker",        desc: "Reach max player level",       check: (s) => s.level >= 10 },
  { id: "rich_10k",       name: "Pocket Change",     desc: "Earn 10,000 coins",            check: (s) => s.stats.total_coins_earned >= 10000 },
  { id: "rich_1m",        name: "Coin Tycoon",       desc: "Earn 1,000,000 coins",         check: (s) => s.stats.total_coins_earned >= 1000000 },
  { id: "first_uncommon", name: "A Splash of Color", desc: "Mine your first uncommon",     check: (s) => (s.stats.rarity_mined?.uncommon || 0) >= 1 },
  { id: "first_rare",     name: "Hidden Treasure",   desc: "Mine your first rare",         check: (s) => (s.stats.rarity_mined?.rare || 0) >= 1 },
  { id: "first_epic",     name: "Epic Find",         desc: "Mine your first epic",         check: (s) => (s.stats.rarity_mined?.epic || 0) >= 1 },
  { id: "first_legendary",name: "Legend Born",       desc: "Mine your first legendary",    check: (s) => (s.stats.rarity_mined?.legendary || 0) >= 1 },
  { id: "first_mythic",   name: "Myth Made Real",    desc: "Mine your first mythic",       check: (s) => (s.stats.rarity_mined?.mythic || 0) >= 1 },
  { id: "first_heroic",   name: "Hero's Journey",    desc: "Mine your first heroic",       check: (s) => (s.stats.rarity_mined?.heroic || 0) >= 1 },
  { id: "first_divine",   name: "Touched by Gods",   desc: "Mine your first divine",       check: (s) => (s.stats.rarity_mined?.divine || 0) >= 1 },
  { id: "first_ultimate", name: "Beyond Reality",    desc: "Mine your first ultimate",     check: (s) => (s.stats.rarity_mined?.ultimate || 0) >= 1 },
  { id: "automine",       name: "Mechanized",        desc: "Unlock auto-mining",           check: (s) => s.xp >= AUTOMINE_UNLOCK_XP },
];

// Format big numbers nicely
export function fmt(n) {
  if (n == null) return "0";
  if (n < 1000) return n.toString();
  if (n < 1e6) return (n / 1e3).toFixed(n < 1e4 ? 2 : 1).replace(/\.0+$/, "") + "K";
  if (n < 1e9) return (n / 1e6).toFixed(n < 1e7 ? 2 : 1).replace(/\.0+$/, "") + "M";
  if (n < 1e12) return (n / 1e9).toFixed(n < 1e10 ? 2 : 1).replace(/\.0+$/, "") + "B";
  return (n / 1e12).toFixed(2).replace(/\.0+$/, "") + "T";
}
