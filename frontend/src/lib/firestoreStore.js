// MINADICTION — Firestore data layer.
// All game state reads/writes go through this module. The state lives in
//   users/{uid}        ← full game state doc (~5-20 KB)
//   users/{uid}.public ← public summary fields (xp, level, displayName) for
//                        the leaderboard. Updated atomically alongside the
//                        main writes via the same setDoc(..., { merge: true }).
//
// Frontend writes are idempotent set(..., merge:true) — never overwrite the
// full document, so concurrent fields don't trample each other.

import {
  doc, getDoc, setDoc, onSnapshot,
  collection, query, orderBy, limit, getDocs,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";

// ─── DEFAULT SHAPE ──────────────────────────────────────────────────────────
// Mirrors the MongoDB-side defaults so the rest of the frontend code (which
// expects this shape) works unchanged after the migration.
function defaultGameState(user) {
  return {
    uid: user.uid,
    email: user.email || "",
    username: user.displayName || (user.email ? user.email.split("@")[0] : "Miner"),
    photoURL: user.photoURL || "",
    coins: 0, gems: 0, red_gems: 0,
    xp: 0, level: 1,
    inventory: {}, mineral_progress: {},
    sell_locks: {}, automine: {}, upgrades: {}, relics: {},
    extractors: {}, hand_mine_count: {},
    skills: {}, gem_upgrades: { spawn_gem: 0, money_gem: 0, the_idle_miner: 0 },
    gem_mine_state: { tray: 0, last_gen_at: null },
    daily_streak: { current_streak: 0, last_claim_date: null, cycle_count: 0 },
    town: { quests: [], quests_date: null, shop: [], shop_expires_at: null, house: {},
            equipped: { profile_frame: null, pickaxe_skin: null, grid_bg: null } },
    buffs: { xp: { until: 0, mult: 1 }, gold: { until: 0, mult: 1 },
             spawn: { until: 0, mult: 1 }, rarity: { until: 0, tier_bonus: 0 } },
    hitos_claimed: [], achievements: [],
    stats: { total_mined: 0, total_xp_earned: 0, total_coins_earned: 0, total_gems_collected: 0,
             biggest_combo: 0, top_mineral: null, rarity_mined: {} },
    pinned_relics: [],
    public: {
      username: user.displayName || (user.email ? user.email.split("@")[0] : "Miner"),
      photoURL: user.photoURL || "",
      level: 1, xp: 0,
    },
  };
}

// ─── PROFILE LIFECYCLE ──────────────────────────────────────────────────────
/** Creates the user's doc on first login. Idempotent — uses merge:true and
 *  only writes the default fields that don't already exist. Returns the
 *  freshly-loaded doc data. */
export async function ensureUserProfile(user) {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    const base = defaultGameState(user);
    await setDoc(ref, { ...base, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    return base;
  }
  // Existing — patch any missing fields from the default (forward-compat)
  const data = snap.data();
  const patch = {};
  const def = defaultGameState(user);
  for (const k of Object.keys(def)) {
    if (data[k] === undefined) patch[k] = def[k];
  }
  if (Object.keys(patch).length) await setDoc(ref, patch, { merge: true });
  return { ...def, ...data };
}

/** Real-time listener on the user's full doc. Returns unsubscribe(). */
export function subscribeUserState(uid, cb) {
  return onSnapshot(doc(db, "users", uid), (snap) => {
    if (!snap.exists()) return;
    cb(snap.data());
  });
}

/** Fetches the user's full state once (no live listener). */
export async function fetchUserState(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? snap.data() : null;
}

/** Merges a partial state patch into the user's doc. Also mirrors the relevant
 *  fields into the `public` map so the leaderboard query stays cheap and
 *  doesn't need to read the whole user doc per row. */
export async function updateUserState(uid, patch) {
  const ref = doc(db, "users", uid);
  // Mirror public summary fields when they change
  const publicPatch = {};
  if (patch.xp != null) publicPatch.xp = patch.xp;
  if (patch.level != null) publicPatch.level = patch.level;
  if (patch.username != null) publicPatch.username = patch.username;
  const finalPatch = { ...patch, updatedAt: serverTimestamp() };
  if (Object.keys(publicPatch).length) finalPatch.public = publicPatch;
  await setDoc(ref, finalPatch, { merge: true });
}

// ─── LEADERBOARD ────────────────────────────────────────────────────────────
/** Returns the top-N users sorted by xp desc. Each row has the public summary
 *  only — never the full state. Uses an index on `public.xp`. */
export async function fetchLeaderboard(maxRows = 50) {
  const q = query(collection(db, "users"), orderBy("public.xp", "desc"), limit(maxRows));
  const snap = await getDocs(q);
  const out = [];
  snap.forEach((d) => {
    const data = d.data();
    const pub = data.public || {};
    out.push({
      uid: d.id,
      username: pub.username || data.username || "Miner",
      level: pub.level ?? data.level ?? 1,
      xp: pub.xp ?? data.xp ?? 0,
    });
  });
  return out;
}
