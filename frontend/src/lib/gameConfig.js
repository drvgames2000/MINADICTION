// Mining game configuration

export const MINERALS = {
  coal:      { name: "Coal",      color: "#4A4A55", xp: 1,   sell: 1,    glow: "rgba(74,74,85,0.4)",       shape: "square",   minLevel: 1 },
  copper:    { name: "Copper",    color: "#D97742", xp: 3,   sell: 4,    glow: "rgba(217,119,66,0.6)",     shape: "triangle", minLevel: 2 },
  iron:      { name: "Iron",      color: "#D1D5DB", xp: 5,   sell: 10,   glow: "rgba(209,213,219,0.6)",    shape: "hexagon",  minLevel: 3 },
  gold:      { name: "Gold",      color: "#FBBF24", xp: 10,  sell: 30,   glow: "rgba(251,191,36,0.7)",     shape: "diamond",  minLevel: 4 },
  ruby:      { name: "Ruby",      color: "#F43F5E", xp: 20,  sell: 80,   glow: "rgba(244,63,94,0.75)",     shape: "octagon",  minLevel: 5 },
  emerald:   { name: "Emerald",   color: "#10B981", xp: 50,  sell: 220,  glow: "rgba(16,185,129,0.8)",     shape: "hexagon",  minLevel: 6 },
  diamond:   { name: "Diamond",   color: "#22D3EE", xp: 100, sell: 600,  glow: "rgba(34,211,238,0.85)",    shape: "diamond",  minLevel: 7 },
  voidstone: { name: "Voidstone", color: "#D946EF", xp: 250, sell: 2500, glow: "rgba(217,70,239,0.95)",    shape: "star",     minLevel: 8 },
};

// XP thresholds: cumulative XP required to BE at level N (so reaching level N requires this total xp)
export const LEVEL_THRESHOLDS = {
  1: 0,
  2: 10,
  3: 50,
  4: 200,
  5: 500,
  6: 1500,
  7: 5000,
  8: 15000,
};

export const MAX_LEVEL = 8;

// Per-level spawn probability table.
// Each level lists mineral -> probability. The leftover probability spawns coal.
// We pick by rolling cumulatively rarest -> common.
export const SPAWN_TABLE = {
  1: { coal: 1.0 },
  2: { copper: 0.10, coal: 0.90 },
  3: { iron: 0.05, copper: 0.10, coal: 0.85 },
  4: { gold: 0.02, iron: 0.05, copper: 0.10, coal: 0.83 },
  5: { ruby: 0.01, gold: 0.02, iron: 0.05, copper: 0.10, coal: 0.82 },
  6: { emerald: 0.005, ruby: 0.01, gold: 0.02, iron: 0.05, copper: 0.10, coal: 0.815 },
  7: { diamond: 0.002, emerald: 0.005, ruby: 0.01, gold: 0.02, iron: 0.05, copper: 0.10, coal: 0.813 },
  8: { voidstone: 0.001, diamond: 0.002, emerald: 0.005, ruby: 0.01, gold: 0.02, iron: 0.05, copper: 0.10, coal: 0.812 },
};

// Pick a mineral key based on the current level and a fortune multiplier (boosts rares)
export function pickMineral(level, fortuneMult = 1) {
  const table = SPAWN_TABLE[Math.min(level, MAX_LEVEL)] || SPAWN_TABLE[1];
  // Order from rarest to common (smallest prob first). Apply fortune to non-coal.
  const entries = Object.entries(table)
    .map(([k, v]) => [k, k === "coal" ? v : v * fortuneMult])
    .sort((a, b) => a[1] - b[1]);
  const r = Math.random();
  let acc = 0;
  for (const [k, v] of entries) {
    acc += v;
    if (r < acc) return k;
  }
  return "coal";
}

export const UPGRADES = {
  pickaxe: {
    name: "Titanium Pickaxe",
    desc: "+25% XP per mineral",
    maxLevel: 10,
    cost: (lvl) => 50 * Math.pow(3, lvl),
    effect: (lvl) => 1 + 0.25 * lvl, // xp multiplier
  },
  haste: {
    name: "Overclock Drill",
    desc: "Faster mineral spawn",
    maxLevel: 10,
    cost: (lvl) => 100 * Math.pow(3, lvl),
    effect: (lvl) => Math.max(150, 1000 - lvl * 80), // ms per spawn
  },
  fortune: {
    name: "Deep Scanner",
    desc: "Boosts rare mineral chance",
    maxLevel: 8,
    cost: (lvl) => 200 * Math.pow(3, lvl),
    effect: (lvl) => 1 + 0.25 * lvl, // rare prob multiplier
  },
};

export const ACHIEVEMENTS = [
  { id: "first_mine",     name: "First Pickaxe Strike", desc: "Mine your first mineral",   check: (s) => s.stats.total_mined >= 1 },
  { id: "miner_100",      name: "Apprentice",           desc: "Mine 100 minerals",         check: (s) => s.stats.total_mined >= 100 },
  { id: "miner_1000",     name: "Seasoned Miner",       desc: "Mine 1,000 minerals",       check: (s) => s.stats.total_mined >= 1000 },
  { id: "miner_10000",    name: "Mountain Crusher",     desc: "Mine 10,000 minerals",      check: (s) => s.stats.total_mined >= 10000 },
  { id: "lvl_3",          name: "Iron Age",             desc: "Reach level 3",             check: (s) => s.level >= 3 },
  { id: "lvl_5",          name: "Ruby Eyes",            desc: "Reach level 5",             check: (s) => s.level >= 5 },
  { id: "lvl_8",          name: "Voidwalker",           desc: "Reach the maximum level",   check: (s) => s.level >= 8 },
  { id: "rich_1k",        name: "Pocket Change",        desc: "Earn 1,000 coins",          check: (s) => s.stats.total_coins_earned >= 1000 },
  { id: "rich_100k",      name: "Coin Tycoon",          desc: "Earn 100,000 coins",        check: (s) => s.stats.total_coins_earned >= 100000 },
  { id: "first_diamond",  name: "Carbon Pressure",      desc: "Mine your first diamond",   check: (s) => (s.inventory.diamond || 0) >= 1 },
  { id: "first_voidstone",name: "From the Abyss",       desc: "Mine your first voidstone", check: (s) => (s.inventory.voidstone || 0) >= 1 },
];

// XP for next level (delta to go from current threshold to next)
export function xpForNext(level) {
  if (level >= MAX_LEVEL) return Infinity;
  return LEVEL_THRESHOLDS[level + 1];
}
