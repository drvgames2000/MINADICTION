import { useEffect, useMemo, useRef, useState, useCallback, memo } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { api } from "../lib/api";
import { fetchUserState, updateUserState, fetchLeaderboard } from "../lib/firestoreStore";
import * as playBilling from "../lib/playBilling";
import * as admob from "../lib/admob";
import { OfflineSummaryModal } from "../components/OfflineSummaryModal";
import { DailyStreakModal } from "../components/DailyStreakModal";
import { TownPanel } from "../components/TownPanel";
import { cosmeticBonuses, isBuffActive, buffMult, buffRarityTierBonus, idleMinerXpMult, HOUSE_COSMETICS } from "../lib/townConfig";
import { t as tr, getLocale, setLocale, useLocale, tMineral, tRarity, tCfg } from "../lib/i18n";
import { setSfxVolume, getSfxVolume, setMuted, getMuted } from "../lib/audio";
import {
  startMusic, stopMusic, isMusicEnabled, setMusicEnabled,
  getMusicVolume, setMusicVolume, isMusicPlaying,
} from "../lib/music";
import {
  MINERALS, MINERAL_ORDER, RARITIES, RARITY_MAP, LEVEL_THRESHOLDS, MAX_LEVEL, GRID_SIZE,
  AUTOMINE_UNLOCK_XP, AUTOMINE_LEVELS, AUTOMINE_MAX_LEVEL, AUTOMINE_INTERVAL_MS,
  SHOP_UPGRADES, SHOP_UPGRADE_KEYS, EXTRACTORS,
  RELICS, RELIC_KEYS, relicSellMultiplier, relicXpMultiplier, computeSellPrice, reservedFor, sellableAmount,
  SKILLS, SKILL_KEYS, GEM_SPAWN_INTERVAL,
  GEM_UPGRADES, GEM_UPGRADE_KEYS, GEM_MINE_TRAY_MAX, GEM_MINE_INTERVAL_MS, TOWN_UNLOCK_LEVEL,
  ACHIEVEMENTS, pickMineral, pickRarity, unlockedMilestones, nextMilestoneInfo,
  xpForNext, fmt, fmtExact, fmtPct, computeProbs, computeLevelFromXp,
} from "../lib/gameConfig";
import { playMine, playLevelUp } from "../lib/audio";
import { MineralIcon } from "../components/MineralIcon";
import { SpawnFlourish } from "../components/SpawnFlourish";
import { SparkLayer, makeSpark } from "../components/Sparks";
import { Tip } from "../components/Tip";
import { RelicArt } from "../components/RelicArt";
import { toast } from "sonner";

const TOTAL_CELLS = GRID_SIZE * GRID_SIZE;
const SPAWN_INTERVAL = 1000;

// Tab definitions split between left & right rails. Icons are unicode glyphs to keep bundle tiny.
// Labels resolve to localized strings via the i18n t() helper at render time.
const LEFT_TABS = [
  { id: "inventory", labelKey: "tab.inventory", icon: "▤"  },
  { id: "sell",      labelKey: "tab.sell",      icon: "$"  },
  { id: "shop",      labelKey: "tab.shop",      icon: "⚒"  },
  { id: "auto",      labelKey: "tab.auto",      icon: "⚙"  },
  { id: "hitos",     labelKey: "tab.hitos",     icon: "✦"  },
];
const RIGHT_TABS = [
  { id: "relics",    labelKey: "tab.relics",    icon: "◆" },
  { id: "skills",    labelKey: "tab.skills",    icon: "✦" },
  { id: "town",      labelKey: "tab.town",      icon: "⌂" },
  { id: "settings",  labelKey: "tab.settings",  icon: "⚙" },
  { id: "stats",     labelKey: "tab.stats",     icon: "Σ" },
  { id: "awards",    labelKey: "tab.awards",    icon: "★" },
  { id: "wikia",     labelKey: "tab.wikia",     icon: "?" },
  { id: "leaders",   labelKey: "tab.leaders",   icon: "⬆" },
];

function emptyGrid() { return new Array(TOTAL_CELLS).fill(null); }

// Memoised individual grid cell.
// Re-renders ONLY when its own data changes (cell content, striking ray, automine flag,
// icon size). All other state-tick re-renders of the parent Game component are skipped
// thanks to React.memo's shallow prop compare. Critical for keeping pointermove fluid
// when the grid fills up with minerals over time — without this each spawn-tick of the
// game re-renders all 225 cells.
const GridCell = memo(function GridCell({ idx, x, y, cell, iconSize, gemIconSize, isStriking, isAutomined, onMineEvent }) {
  return (
    <button
      onPointerDown={(e) => {
        e.preventDefault();
        if (cell) onMineEvent(idx, e);
      }}
      className={`relative flex items-center justify-center border border-white/[0.04] cell-dirt ${
        cell ? "cell-active cursor-pointer" : ""
      }`}
      data-testid={`grid-cell-${x}-${y}`}
    >
      {cell && cell.kind !== "gem" && (
        <div className="cell-spawn-anim w-full h-full flex items-center justify-center relative">
          <MineralIcon mineral={cell.mineral} rarity={cell.rarity} size={iconSize} />
          <SpawnFlourish rarity={cell.rarity} />
          {isAutomined && <span className="automine-dot" />}
        </div>
      )}
      {cell && cell.kind === "gem" && (
        <div className="cell-spawn-anim w-full h-full flex items-center justify-center relative">
          <GemMark size={gemIconSize} />
        </div>
      )}
      {isStriking && <span className="ray-strike" />}
    </button>
  );
});

function ensureFields(state) {
  const xp = state.xp || 0;
  const u = state.upgrades || {};
  // v2 upgrade schema has these specific keys. Older saves with pickaxe/haste/fortune
  // from the original upgrade system are migrated to a clean reset.
  const isV2 = "magic_mine" in u || "spawn_speed" in u;
  const cleanUpgrades = isV2
    ? { spawn_speed: u.spawn_speed || 0, fortune: u.fortune || 0, magic_mine: u.magic_mine || 0 }
    : { spawn_speed: 0, fortune: 0, magic_mine: 0 };
  const rawRelics = state.relics || {};
  // Migrate legacy "gran_beta" key to "gran_veta" (renamed for accuracy: veta = ore vein in Spanish)
  const migratedRelics = { ...rawRelics };
  if (migratedRelics.gran_beta != null && migratedRelics.gran_veta == null) {
    migratedRelics.gran_veta = migratedRelics.gran_beta;
  }
  delete migratedRelics.gran_beta;
  return {
    level: computeLevelFromXp(xp),
    xp,
    coins: state.coins || 0,
    inventory: { ...Object.fromEntries(Object.keys(MINERALS).map((k) => [k, 0])), ...(state.inventory || {}) },
    mineral_progress: { ...Object.fromEntries(Object.keys(MINERALS).map((k) => [k, 0])), ...(state.mineral_progress || {}) },
    automine: { ...Object.fromEntries(Object.keys(MINERALS).map((k) => [k, 0])), ...(state.automine || {}) },
    upgrades: cleanUpgrades,
    relics: { super_coal_pickaxe: 0, copper_gear: 0, knowledge_helmet: 0, gran_veta: 0, ...migratedRelics },
    pinned_relic: state.pinned_relic === "gran_beta" ? "gran_veta" : (state.pinned_relic || null),
    sell_locks: { ...(state.sell_locks || {}) },
    extractors: { ...Object.fromEntries(Object.keys(MINERALS).map((k) => [k, 0])), ...(state.extractors || {}) },
    hand_mine_count: { ...Object.fromEntries(Object.keys(MINERALS).map((k) => [k, 0])), ...(state.hand_mine_count || {}) },
    gems: state.gems || 0,
    red_gems: state.red_gems || 0,
    skills: { hitomania: 0, prisa_minera: 0, super_value: 0, ...(state.skills || {}) },
    gem_upgrades: { spawn_gem: 0, money_gem: 0, the_idle_miner: 0, ...(state.gem_upgrades || {}) },
    gem_mine_state: { tray: 0, last_gen_at: null, ...(state.gem_mine_state || {}) },
    daily_streak: { current_streak: 0, last_claim_date: null, cycle_count: 0, ...(state.daily_streak || {}) },
    town: (() => {
      const t = state.town || {};
      return {
        quests: [], quests_date: null,
        shop: [], shop_expires_at: null,
        house: {},
        ...t,
        equipped: { profile_frame: null, pickaxe_skin: null, grid_bg: null, ...(t.equipped || {}) },
      };
    })(),
    buffs: {
      xp:     { until: 0, mult: 1, ...((state.buffs || {}).xp || {}) },
      gold:   { until: 0, mult: 1, ...((state.buffs || {}).gold || {}) },
      spawn:  { until: 0, mult: 1, ...((state.buffs || {}).spawn || {}) },
      rarity: { until: 0, tier_bonus: 0, ...((state.buffs || {}).rarity || {}) },
    },
    stats: {
      total_mined: 0,
      total_xp_earned: 0,
      total_coins_earned: 0,
      rarity_mined: { common: 0, uncommon: 0, rare: 0, epic: 0, legendary: 0, mythic: 0, heroic: 0, divine: 0, ultimate: 0 },
      ...(state.stats || {}),
      rarity_mined: { common: 0, uncommon: 0, rare: 0, epic: 0, legendary: 0, mythic: 0, heroic: 0, divine: 0, ultimate: 0, ...((state.stats || {}).rarity_mined || {}) },
    },
    achievements: state.achievements || [],
  };
}

export default function Game() {
  useLocale(); // re-render whole Game tree on locale change (ES ↔ EN)
  const { user, logout, loading } = useAuth();
  const [state, setState] = useState(null);
  const [grid, setGrid] = useState(emptyGrid);
  const [sparks, setSparks] = useState([]);
  const [levelUpFlash, setLevelUpFlash] = useState(null);
  // Default open tab is null (no panel) — the grid expands to fill the screen,
  // mobile-vertical with no scrolling. User can open any panel via the top tabs.
  const [tab, setTab] = useState(null);
  const [infoPanel, setInfoPanel] = useState(null);
  const infoPanelRef = useRef(null);
  const gridContainerRef = useRef(null);
  // Track viewport for sizing the grid (centered, max-square that fits the available space)
  const [gridSize, setGridSize] = useState(320);
  // Grid sizing — recomputes only on viewport resize. The grid is a fixed square
  // sized to the viewport width (capped at 480px for mobile-vertical). It does
  // NOT change size when panels open/close — it is always the same size.
  useEffect(() => {
    const recalc = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const chrome = 38 + 32 + 24 + 28 + 6;
      const maxW = Math.min(w - 12, 480);
      const minPanelH = 120;
      const maxH = h - chrome - minPanelH;
      const side = Math.max(180, Math.min(maxW, maxH));
      setGridSize(side);
    };
    recalc();
    window.addEventListener("resize", recalc);
    window.addEventListener("orientationchange", recalc);
    return () => {
      window.removeEventListener("resize", recalc);
      window.removeEventListener("orientationchange", recalc);
    };
  }, []);

  // Click outside info panel to close
  useEffect(() => {
    if (!infoPanel) return;
    const handler = (e) => {
      if (infoPanelRef.current && !infoPanelRef.current.contains(e.target)) {
        setInfoPanel(null);
      }
    };
    // Small delay so the click that OPENED the panel doesn't immediately close it
    const t = setTimeout(() => document.addEventListener("pointerdown", handler, true), 50);
    return () => {
      clearTimeout(t);
      document.removeEventListener("pointerdown", handler, true);
    };
  }, [infoPanel]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [rayStrikes, setRayStrikes] = useState([]); // [{id, cellIdx}]
  const stateRef = useRef(state);
  const gridRef = useRef(grid);
  const lastSaveRef = useRef(0);
  // Gran Beta: spawn-rate boost ref. Stores absolute timestamp until which the buff is active,
  // and the multiplier (e.g. 0.96 = 4% faster) captured at trigger time.
  const spawnBoostUntilRef = useRef(0);
  const spawnBoostMultRef = useRef(1);
  // Gem auto-spawn: ONE free gem on the grid every 5 minutes (no accumulation).
  // - `gemNextAtRef` = timestamp at which the next gem is allowed to spawn.
  // - When a gem spawns, the timer is "paused" (set to Infinity) until the player collects it.
  // - On collect, the timer is reset to (now + 5 minutes).
  // Persisted in localStorage so a page refresh doesn't reset the 5-min countdown.
  // Legacy `minadiction_gem_pending` key is cleared on mount to wipe any queued backlog from old builds.
  const gemNextAtRef = useRef((() => {
    try { localStorage.removeItem("minadiction_gem_pending"); } catch (_) {}
    const stored = parseInt(localStorage.getItem("minadiction_gem_next_at") || "0", 10);
    if (!stored) return Date.now() + GEM_SPAWN_INTERVAL;
    // Clamp legacy values that are way in the past (would have spawned many gems): treat as "ready now".
    if (stored < Date.now() - GEM_SPAWN_INTERVAL) return Date.now() + 5_000; // 5s grace
    return stored;
  })());
  // Skill timers (millis): activeUntil, readyAt
  const skillTimersRef = useRef({
    hitomania:    { activeUntil: 0, readyAt: 0 },
    prisa_minera: { activeUntil: 0, readyAt: 0 },
    super_value:  { activeUntil: 0, readyAt: 0 },
  });
  const [skillTick, setSkillTick] = useState(0); // forces re-render every second for timers/UI
  const [offlineSummary, setOfflineSummary] = useState(null); // welcome-back modal payload
  // Daily login streak: status fetched on mount; modal shown if not claimed today.
  const [dailyStatus, setDailyStatus] = useState(null);
  const [dailyOpen, setDailyOpen] = useState(false);
  stateRef.current = state;
  gridRef.current = grid;

  // Load state on mount. Resolves offline summary + daily streak status in one
  // sequence so we can decide which modal to show first (offline → daily).
  const [initialLoaded, setInitialLoaded] = useState(false);
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      try {
        // Load the full game state from Firestore (replaces /api/game/state).
        const data = await fetchUserState(user.uid);
        if (cancelled) return;
        if (data) setState(ensureFields(data));
      } catch (_) {}
      try {
        // Daily streak still lives on the FastAPI backend (server-validated to
        // prevent client tampering). The endpoint reads the legacy MongoDB
        // doc; for migrated Firebase users this returns the default empty
        // streak until we add a Firestore-only streak handler.
        const { data } = await api.get("/daily/status");
        if (cancelled) return;
        setDailyStatus(data);
      } catch (_) {}
      if (!cancelled) setInitialLoaded(true);
    })();
    return () => { cancelled = true; };
  }, [user]);

  // Open the daily streak modal only AFTER the initial sequence resolves
  // AND any offline-welcome modal has been dismissed. Avoids stacking modals.
  useEffect(() => {
    if (!initialLoaded) return;
    if (offlineSummary) return;
    if (!dailyStatus) return;
    if (dailyStatus.claimed_today) return;
    setDailyOpen(true);
  }, [initialLoaded, offlineSummary, dailyStatus]);

  // Refresh state.gems after daily claim (persist to Firestore immediately).
  const onDailyClaimed = useCallback((res) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = {
        ...prev,
        gems: (prev.gems || 0) + (res?.gems_credited || 0),
        daily_streak: res?.streak || prev.daily_streak,
      };
      try { updateUserState(user.uid, { gems: next.gems, daily_streak: next.daily_streak }); } catch (_) {}
      return next;
    });
    api.get("/daily/status").then(({ data }) => setDailyStatus(data)).catch(() => {});
  }, [user]);

  // Background music — autostart on the first user gesture (Web Audio policy)
  // and stop when unmounting the Game page.
  useEffect(() => {
    if (!user) return undefined;
    // Fire UMP / GDPR consent flow once on first mount (Android only; web stub
    // resolves immediately). This is mandatory before any ad request per
    // Google's UMP policy. Errors are silently ignored to never block gameplay.
    (async () => {
      try {
        const { ensureConsent } = await import("../lib/admob");
        await ensureConsent();
      } catch (_) {}
    })();
    const tryStart = () => {
      if (isMusicEnabled() && !isMusicPlaying()) startMusic();
      window.removeEventListener("pointerdown", tryStart);
      window.removeEventListener("keydown", tryStart);
    };
    // Try immediately; if the browser refuses (suspended ctx), the listeners pick up the first input.
    tryStart();
    window.addEventListener("pointerdown", tryStart, { once: true });
    window.addEventListener("keydown", tryStart, { once: true });
    return () => {
      window.removeEventListener("pointerdown", tryStart);
      window.removeEventListener("keydown", tryStart);
      stopMusic();
    };
  }, [user]);

  // Listen for Play Billing gem credits — refresh state so HUD updates instantly.
  useEffect(() => {
    if (!user) return undefined;
    const onCredit = (e) => { try { setState(ensureFields(e.detail)); } catch (_) {} };
    window.addEventListener("minadiction:gem-credited", onCredit);
    return () => window.removeEventListener("minadiction:gem-credited", onCredit);
  }, [user]);

  // Bullet-proof auto-save.
  // 1) Periodic save while the page is alive (every ≥4s).
  // 2) Save on visibility-change (tab/app sent to background — most reliable on mobile).
  // 3) Save on pagehide / beforeunload (browser tab closed / navigation away).
  // 4) Save on Capacitor App `appStateChange` (Android home button, app switcher) — so the
  //    progress is not lost when the user kills the app abruptly from the task manager.
  // All "exit" saves use `navigator.sendBeacon` first (guaranteed delivery during unload),
  // with a `fetch keepalive` fallback. On native Android, the `appStateChange` save uses the
  // normal authenticated fetch since the JS context is still alive when backgrounded.
  // Auto-save to Firestore. Replaces the old /api/game/state PUT. Firestore
  // SDK already handles offline buffering + retry, so we don't need
  // sendBeacon / pagehide gymnastics — the SDK will flush on reconnect.
  const saveState = useCallback(async (s) => {
    if (!s || !user) return;
    try {
      // Strip transient/local-only keys before pushing to Firestore.
      const { offline_summary, ...persistable } = s;
      void offline_summary;
      await updateUserState(user.uid, persistable);
    } catch (e) { /* offline → SDK will retry */ }
  }, [user]);
  useEffect(() => {
    if (!state) return;
    const id = setInterval(() => {
      const now = Date.now();
      if (now - lastSaveRef.current > 4000) {
        lastSaveRef.current = now;
        saveState(stateRef.current);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [state, saveState]);

  // Save on unload / visibility change / native app state change.
  // Firestore SDK queues writes locally (IndexedDB) and retries on reconnect,
  // so we just call saveState() — no sendBeacon dance needed.
  useEffect(() => {
    const finalSave = () => {
      const s = stateRef.current;
      if (!s) return;
      saveState(s);
      lastSaveRef.current = Date.now();
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") finalSave();
    };

    window.addEventListener("beforeunload", finalSave);
    window.addEventListener("pagehide", finalSave);
    document.addEventListener("visibilitychange", onVisibility);

    // Capacitor (Android): save on backgrounding so progress is not lost if the user
    // swipes the app away from the recents/task manager.
    let appUnsub = null;
    (async () => {
      try {
        const { Capacitor } = await import("@capacitor/core");
        if (Capacitor?.isNativePlatform?.()) {
          const { App } = await import("@capacitor/app");
          const listener = await App.addListener("appStateChange", ({ isActive }) => {
            if (!isActive) finalSave();
          });
          appUnsub = () => { try { listener.remove(); } catch (_) {} };
        }
      } catch (_) {} // not running under Capacitor → ignore
    })();

    return () => {
      window.removeEventListener("beforeunload", finalSave);
      window.removeEventListener("pagehide", finalSave);
      document.removeEventListener("visibilitychange", onVisibility);
      if (appUnsub) appUnsub();
    };
  }, [saveState]);

  // Skill-timer tick — drives the skill-bar timer pills via setSkillTick.
  // (Gem timer is NOT advanced here anymore — it is evaluated directly in the spawn loop
  // and reset on collect, so there is no accumulation.)
  useEffect(() => {
    const tick = () => {
      setSkillTick((t) => t + 1);
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, []);

  // Spawn loop — keep running independently of state mutations.
  useEffect(() => {
    if (!state) return;
    let timeoutId;
    const scheduleNext = () => {
      const s = stateRef.current;
      if (!s) return;
      let interval = SHOP_UPGRADES.spawn_speed.interval(s.upgrades.spawn_speed || 0);
      // Gem upgrade "El Tiempo es Mineral": -0.01s per level → -10ms per level.
      const sgLvl = s.gem_upgrades?.spawn_gem || 0;
      if (sgLvl > 0) {
        interval = Math.max(50, interval - sgLvl * (GEM_UPGRADES.spawn_gem.secondsPerLevel * 1000));
      }
      // Gran Veta boost
      if (Date.now() < spawnBoostUntilRef.current) {
        interval = Math.max(50, interval * spawnBoostMultRef.current);
      }
      // Prisa Minera (skill): +10% per level while active
      const pm = skillTimersRef.current.prisa_minera;
      const pmLvl = s.skills?.prisa_minera || 0;
      if (pmLvl > 0 && Date.now() < pm.activeUntil) {
        const boost = SKILLS.prisa_minera.effectAt(pmLvl); // e.g. 0.5 at lvl5
        interval = Math.max(50, interval / (1 + boost));
      }
      // Spawn-speed potion buff (NPC potion): divide interval by buff multiplier
      const spawnBuff = buffMult(s, "spawn");
      if (spawnBuff > 1) interval = Math.max(50, interval / spawnBuff);
      timeoutId = setTimeout(() => {
        const cur = stateRef.current;
        if (!cur) { scheduleNext(); return; }
        const fortuneMult = SHOP_UPGRADES.fortune.multiplier(cur.upgrades.fortune || 0);
        const magicChance = SHOP_UPGRADES.magic_mine.chance(cur.upgrades.magic_mine || 0);
        // Decide outside setGrid: read refs (no mutation) → keeps setGrid pure for strict-mode.
        const wantGem = Date.now() >= gemNextAtRef.current;
        let didSpawnGem = false;
        setGrid((g) => {
          const empties = [];
          let gemCount = 0;
          for (let i = 0; i < g.length; i++) {
            if (!g[i]) empties.push(i);
            else if (g[i].kind === "gem") gemCount++;
          }
          if (empties.length === 0) return g;
          const idx = empties[Math.floor(Math.random() * empties.length)];
          const ng = g.slice();
          // Only ONE gem on the grid at a time — wait for the player to collect it.
          if (wantGem && gemCount === 0) {
            ng[idx] = { kind: "gem", spawnedAt: Date.now() };
            didSpawnGem = true;
            return ng;
          }
          // Regular mineral spawn
          const mineralKey = pickMineral(cur.level, fortuneMult, magicChance);
          let rarityKey = pickRarity(cur.mineral_progress[mineralKey] || 0);
          // Hitomanía (skill): chance to upgrade rarity by one tier — but capped at the
          // highest rarity ALREADY UNLOCKED for that specific mineral, never beyond.
          // (Previous version used a wrong RARITY id list and ignored the unlock cap.)
          const hm = skillTimersRef.current.hitomania;
          const hmLvl = cur.skills?.hitomania || 0;
          if (hmLvl > 0 && Date.now() < hm.activeUntil) {
            const chance = SKILLS.hitomania.effectAt(hmLvl);
            if (Math.random() < chance) {
              const order = RARITIES.map((r) => r.id);   // canonical order
              const curIx = order.indexOf(rarityKey);
              const maxIx = unlockedMilestones(cur.mineral_progress[mineralKey] || 0);
              if (curIx >= 0 && curIx < maxIx) {
                rarityKey = order[curIx + 1];
              }
            }
          }
          // Rarity-boost potion: bumps the spawned rarity by `tier_bonus` tiers, capped
          // by the mineral's unlocked milestones. Stacks on top of Hitomanía.
          const rarityBonus = buffRarityTierBonus(cur);
          if (rarityBonus > 0) {
            const order = RARITIES.map((r) => r.id);
            const curIx = order.indexOf(rarityKey);
            const maxIx = unlockedMilestones(cur.mineral_progress[mineralKey] || 0);
            const target = Math.min(curIx + rarityBonus, maxIx);
            if (target > curIx) rarityKey = order[target];
          }
          ng[idx] = { mineral: mineralKey, rarity: rarityKey, spawnedAt: Date.now() };
          return ng;
        });
        // Post-setState side-effects (run once even under strict mode)
        if (didSpawnGem) {
          // Pause the timer — the player must collect this gem before another one is scheduled.
          gemNextAtRef.current = Number.MAX_SAFE_INTEGER;
          try { localStorage.setItem("minadiction_gem_next_at", String(gemNextAtRef.current)); } catch (_) {}
          playMine("gem_spawn");
        }
        scheduleNext();
      }, interval);
    };
    scheduleNext();
    return () => clearTimeout(timeoutId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state !== null]);

  // Apply a mine action (cell idx). spark coords optional.
  const applyMine = useCallback((idx, sparkX, sparkY, byAuto = false) => {
    const g = gridRef.current;
    const cell = g[idx];
    if (!cell) return;

    // GEM cell: collect 1 gem (manual or auto both work), trigger gold flourish, no XP.
    if (cell.kind === "gem") {
      // Reset the 5-min countdown for the NEXT gem now that this one has been picked up.
      gemNextAtRef.current = Date.now() + GEM_SPAWN_INTERVAL;
      try { localStorage.setItem("minadiction_gem_next_at", String(gemNextAtRef.current)); } catch (_) {}
      setGrid((prevG) => {
        if (!prevG[idx]) return prevG;
        const ng = prevG.slice();
        ng[idx] = null;
        return ng;
      });
      playMine("gem_collect");
      if (sparkX != null && sparkY != null) {
        setSparks((s) => [...s, makeSpark(sparkX, sparkY, "#22D3EE")]);
      }
      // Cosmetic gem bonus: +1/2/3 extra gems on every pickup if a bg cosmetic is owned.
      setState((prev) => {
        if (!prev) return prev;
        const { gemExtra } = cosmeticBonuses(prev);
        const total = 1 + gemExtra;
        return { ...prev, gems: (prev.gems || 0) + total };
      });
      toast.success(tr("gem.collected"));
      return;
    }

    const mineralKey = cell.mineral;
    const rarityKey = cell.rarity || "common";
    const mineral = MINERALS[mineralKey];
    const rarity = RARITY_MAP[rarityKey];
    const yieldAmt = rarity.mult; // units of resource, also milestone progress
    const baseXpGain = mineral.xp * rarity.mult;

    // Update grid IMMEDIATELY (synchronously) so the cell disappears within the same frame —
    // critical for fluid drag: the next pointermove won't try to re-mine the same cell.
    setGrid((prevG) => {
      if (!prevG[idx]) return prevG;
      const ng = prevG.slice();
      ng[idx] = null;
      return ng;
    });

    // Sound + spark — visual feedback also fires now
    playMine(mineralKey);
    if (sparkX != null && sparkY != null) {
      const color = rarityKey === "common" ? mineral.color : (rarity.border === "rainbow" ? "#FBBF24" : rarity.border);
      setSparks((s) => [...s, makeSpark(sparkX, sparkY, color)]);
    }
    if (byAuto) {
      setRayStrikes((rs) => [...rs, { id: Date.now() + Math.random(), cellIdx: idx }]);
    } else {
      // Gran Veta: manual mining of iron/silver/gold/platinum refreshes spawn-rate boost (1s).
      const sNow = stateRef.current;
      const gbLvl = sNow?.relics?.gran_veta || 0;
      if (gbLvl > 0) {
        const cfg = RELICS.gran_veta;
        if (cfg.triggerMinerals.includes(mineralKey)) {
          spawnBoostMultRef.current = Math.max(0.1, 1 - cfg.effectPerLevel * gbLvl);
          spawnBoostUntilRef.current = Date.now() + cfg.buffDuration;
        }
      }
    }

    // Defer the heavy state update (XP, inventory, milestones, extractors) to a microtask so
    // the visual grid update and the next pointermove can land in the same frame. This shaves
    // ~10-15ms off perceived latency on fast drags.
    queueMicrotask(() => setState((prev) => {
      if (!prev) return prev;
      // Cosmetic bonuses + active buffs (XP only — gold is applied on sell + money_pickaxe below)
      const { xpMult: cosmeticXpMult, goldMult: cosmeticGoldMult } = cosmeticBonuses(prev);
      const xpBuffMult = buffMult(prev, "xp");
      const idleMult = idleMinerXpMult(prev);
      // Apply XP relic multiplier (Knowledge Helmet) AND Super Value skill multiplier (manual only)
      const xpRelicMult = relicXpMultiplier(prev);
      const sv = skillTimersRef.current.super_value;
      const svLvl = prev.skills?.super_value || 0;
      const svActive = !byAuto && svLvl > 0 && Date.now() < sv.activeUntil;
      const svMult = svActive ? SKILLS.super_value.effectAt(svLvl) : 1; // 2, 3, ...
      const xpGain = Math.round(baseXpGain * xpRelicMult * svMult * cosmeticXpMult * xpBuffMult * idleMult);
      // Super Value also doubles/triples milestone progress on manual mining
      const progressGain = yieldAmt * svMult;
      const prevProgress = prev.mineral_progress[mineralKey] || 0;
      const prevUnlocked = unlockedMilestones(prevProgress);
      const newProgress = prevProgress + progressGain;
      const newUnlocked = unlockedMilestones(newProgress);

      const newInv = { ...prev.inventory, [mineralKey]: (prev.inventory[mineralKey] || 0) + yieldAmt };
      let newMP = { ...prev.mineral_progress, [mineralKey]: newProgress };
      const newRM = { ...prev.stats.rarity_mined, [rarityKey]: (prev.stats.rarity_mined[rarityKey] || 0) + 1 };

      // EXTRACTOR bonus: only on MANUAL mining. Each manual cell = 1 toward the per-mineral counter,
      // regardless of rarity. When the counter crosses the threshold, award (effect × level) extra
      // units for every threshold passed. Counter keeps the remainder. Extractor bonus units DO
      // count toward milestone (hito) progress.
      let newExtractorCount = prev.hand_mine_count || {};
      if (!byAuto) {
        const exLvl = prev.extractors?.[mineralKey] || 0;
        const cfg = EXTRACTORS[mineralKey];
        if (exLvl > 0) {
          const prevCount = newExtractorCount[mineralKey] || 0;
          const nextCount = prevCount + 1;
          const triggers = Math.floor(nextCount / cfg.threshold);
          if (triggers > 0) {
            const bonus = triggers * cfg.effect * exLvl;
            newInv[mineralKey] += bonus;
            const bonusProgress = newMP[mineralKey] + bonus;
            newMP = { ...newMP, [mineralKey]: bonusProgress };
            newExtractorCount = { ...newExtractorCount, [mineralKey]: nextCount - triggers * cfg.threshold };
          } else {
            newExtractorCount = { ...newExtractorCount, [mineralKey]: nextCount };
          }
        } else {
          // Extractor not yet purchased: tick the counter for progress UI, but CAP it so it doesn't
          // overflow past threshold (otherwise the bar shows full but never resets, and once the
          // player buys the extractor they'd get a huge backlog bonus on the next mine).
          const prevCount = newExtractorCount[mineralKey] || 0;
          const next = Math.min(cfg.threshold, prevCount + 1);
          newExtractorCount = { ...newExtractorCount, [mineralKey]: next };
        }
      }
      const newStats = {
        ...prev.stats,
        total_mined: prev.stats.total_mined + 1,
        total_xp_earned: prev.stats.total_xp_earned + xpGain,
        rarity_mined: newRM,
      };

      let newLevel = prev.level;
      let newXp = prev.xp + xpGain;
      const wasUnderAutomine = prev.xp < AUTOMINE_UNLOCK_XP;
      while (newLevel < MAX_LEVEL && newXp >= LEVEL_THRESHOLDS[newLevel + 1]) {
        newLevel += 1;
        const unlockedMin = Object.entries(MINERALS).find(([, m]) => m.minLevel === newLevel);
        setLevelUpFlash({ level: newLevel, mineral: unlockedMin ? unlockedMin[0] : null });
        setTimeout(() => setLevelUpFlash(null), 2200);
        playLevelUp();
      }
      if (wasUnderAutomine && newXp >= AUTOMINE_UNLOCK_XP) {
        toast.success(tr("auto.unlocked"), { description: tr("auto.visit_tab") });
      }
      if (newUnlocked > prevUnlocked) {
        const newR = RARITIES[newUnlocked];
        toast.success(tr("hitos.rarity_unlocked", { mineral: tMineral(mineralKey), rarity: tRarity(newR.id) }));
      }

      const next = {
        ...prev,
        xp: newXp,
        level: newLevel,
        inventory: newInv,
        mineral_progress: newMP,
        hand_mine_count: newExtractorCount,
        stats: newStats,
      };
      // Pico de Dinero — 10% chance per mine (manual or auto) to drop +lvl extra coins.
      // Cosmetic gold bonus applies to the bonus drop.
      const mpLvl = prev.upgrades?.money_pickaxe || 0;
      if (mpLvl > 0 && Math.random() < SHOP_UPGRADES.money_pickaxe.chance()) {
        const goldBuffMult = buffMult(prev, "gold");
        const bonus = Math.round(SHOP_UPGRADES.money_pickaxe.bonus(mpLvl) * cosmeticGoldMult * goldBuffMult);
        next.coins = (prev.coins || 0) + bonus;
        next.stats = { ...next.stats, total_coins_earned: (next.stats.total_coins_earned || 0) + bonus };
      }
      const earned = ACHIEVEMENTS.filter((a) => !next.achievements.includes(a.id) && a.check(next));
      if (earned.length) {
        earned.forEach((a) => toast.success(tr("awards.unlocked_full", { name: a.name }), { description: a.desc }));
        next.achievements = [...next.achievements, ...earned.map((a) => a.id)];
      }
      return next;
    }));
  }, []);

  // ─── Gem Mine: while ONLINE, accumulates 1 gem per hour per level into a tray
  // (max 10). Timer is paused when the tab is hidden or the page closed (when
  // visibility changes back to "visible" we set last_gen_at = now).
  useEffect(() => {
    const tickGemMine = () => {
      if (document.visibilityState !== "visible") return;
      setState((prev) => {
        if (!prev) return prev;
        const lvl = prev.upgrades?.gem_mine || 0;
        if (lvl === 0) return prev;
        const gms = prev.gem_mine_state || { tray: 0, last_gen_at: null };
        const now = Date.now();
        const last = gms.last_gen_at ? new Date(gms.last_gen_at).getTime() : now;
        const intervalMs = GEM_MINE_INTERVAL_MS / Math.max(1, lvl);
        const elapsed = now - last;
        if (elapsed < intervalMs) return prev;
        const produced = Math.floor(elapsed / intervalMs);
        if (produced <= 0) return prev;
        const oldTray = gms.tray || 0;
        const newTray = Math.min(GEM_MINE_TRAY_MAX, oldTray + produced);
        if (newTray === oldTray) return prev;
        // Advance the last_gen_at by the consumed intervals so leftover time carries over.
        const newLast = new Date(last + produced * intervalMs).toISOString();
        return { ...prev, gem_mine_state: { tray: newTray, last_gen_at: newLast } };
      });
    };
    const id = setInterval(tickGemMine, 5000);
    // Reset last_gen_at on visibility-resume so paused time is NOT counted.
    const onVis = () => {
      if (document.visibilityState === "visible") {
        setState((prev) => {
          if (!prev) return prev;
          const lvl = prev.upgrades?.gem_mine || 0;
          if (lvl === 0) return prev;
          return { ...prev, gem_mine_state: { ...(prev.gem_mine_state || { tray: 0 }), last_gen_at: new Date().toISOString() } };
        });
      }
    };
    document.addEventListener("visibilitychange", onVis);
    onVis(); // initialize on mount
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", onVis); };
  }, []);

  // Collect gems from the mine tray (called when the player taps the mine row in Shop).
  const collectGemMine = () => {
    setState((prev) => {
      if (!prev) return prev;
      const tray = prev.gem_mine_state?.tray || 0;
      if (tray <= 0) { toast.message(getLocale() === "es" ? "La bandeja está vacía" : "Tray is empty"); return prev; }
      toast.success(`+${tray} ♦`);
      return {
        ...prev,
        gems: (prev.gems || 0) + tray,
        gem_mine_state: { ...(prev.gem_mine_state || {}), tray: 0 },
      };
    });
  };


  const onMineEvent = useCallback((idx, evt) => {
    const rect = evt.currentTarget.getBoundingClientRect();
    applyMine(idx, rect.left + rect.width / 2, rect.top + rect.height / 2, false);
  }, [applyMine]);

  // Pointer-mine: track ANY primary pointer (mouse, touch, pen) globally
  const isDownRef = useRef(false);
  const lastDragPosRef = useRef(null);
  useEffect(() => {
    const down = (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      isDownRef.current = true;
      lastDragPosRef.current = null;
    };
    const up = () => {
      isDownRef.current = false;
      lastDragPosRef.current = null;
    };
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("blur", up);
    return () => {
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("blur", up);
    };
  }, []);

  // INTERPOLATED hit-test on grid pointermove — samples every ~6px between consecutive events so
  // even very fast finger swipes never skip a cell. Dedups per-batch.
  const onGridPointerMove = useCallback((e) => {
    if (!isDownRef.current) { lastDragPosRef.current = null; return; }
    if (e.cancelable) e.preventDefault();
    // Fast path: avoid document.elementFromPoint() (O(DOM-depth) per sample —
    // very slow when the 15×15 grid is full of SVG icons). Instead, compute the
    // cell index directly from container rect + GRID_SIZE → constant-time.
    const container = gridContainerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const cellW = rect.width / GRID_SIZE;
    const cellH = rect.height / GRID_SIZE;

    const cur = { x: e.clientX, y: e.clientY };
    const last = lastDragPosRef.current;
    const minedThisBatch = new Set();
    const tryHere = (cx, cy) => {
      // Bounds check (still inside the container)
      if (cx < rect.left || cx >= rect.right || cy < rect.top || cy >= rect.bottom) return;
      const col = Math.floor((cx - rect.left) / cellW);
      const row = Math.floor((cy - rect.top)  / cellH);
      if (col < 0 || col >= GRID_SIZE || row < 0 || row >= GRID_SIZE) return;
      const idx = row * GRID_SIZE + col;
      if (minedThisBatch.has(idx)) return;
      if (!gridRef.current[idx]) return;
      minedThisBatch.add(idx);
      // Spark anchor at the center of this cell (no DOM read needed)
      const sx = rect.left + (col + 0.5) * cellW;
      const sy = rect.top  + (row + 0.5) * cellH;
      applyMine(idx, sx, sy, false);
    };
    if (!last) {
      tryHere(cur.x, cur.y);
    } else {
      const dx = cur.x - last.x;
      const dy = cur.y - last.y;
      const dist = Math.hypot(dx, dy);
      // Step half a cell width — guarantees no cell is skipped at flick speed
      // without oversampling. Faster than the previous 4px step.
      const step = Math.max(4, Math.min(cellW, cellH) * 0.5);
      const n = Math.max(1, Math.ceil(dist / step));
      for (let i = 1; i <= n; i++) {
        const t = i / n;
        tryHere(last.x + dx * t, last.y + dy * t);
      }
    }
    lastDragPosRef.current = cur;
  }, [applyMine]);

  // Auto-mining v2 — generate minerals directly into inventory every 10s.
  // Each automine level grants a YIELDS vector of [common, uncommon, rare, epic, legendary]
  // counts that get added to the player's stock for that mineral. XP, milestone progress,
  // sell-price reservation, stats and rarity-mined counters all tick normally.
  // The grid is no longer touched by autominers.
  useEffect(() => {
    if (!state) return;
    const timers = [];
    const RARITY_ORDER = ["common", "uncommon", "rare", "epic", "legendary"];
    Object.entries(state.automine).forEach(([mineralKey, lvl]) => {
      if (!lvl || lvl < 1) return;
      const cfg = AUTOMINE_LEVELS[lvl - 1];
      const yields = cfg.yields || [];
      const mineral = MINERALS[mineralKey];
      if (!mineral) return;
      const tick = () => {
        setState((prev) => {
          if (!prev) return prev;
          // Compute total yield + XP for this tick across all rarities
          let invAdd = 0;
          let xpAdd = 0;
          let progressAdd = 0;
          const rarityAdd = {};
          for (let i = 0; i < yields.length; i++) {
            const n = yields[i];
            if (!n) continue;
            const rid = RARITY_ORDER[i];
            const r = RARITY_MAP[rid];
            if (!r) continue;
            invAdd += n * r.mult;
            xpAdd += n * mineral.xp * r.mult;
            progressAdd += n * r.mult;
            rarityAdd[rid] = (rarityAdd[rid] || 0) + n;
          }
          if (invAdd === 0) return prev;
          // Apply cosmetic XP bonus + active XP buff + Idle Miner gem upgrade.
          // (Knowledge Helmet relic also multiplies; gold buffs do NOT apply here —
          //  gold is granted at sell time only.)
          const { xpMult: cosXp } = cosmeticBonuses(prev);
          const xpRelic = relicXpMultiplier(prev);
          const xpBuff = buffMult(prev, "xp");
          const idleM = idleMinerXpMult(prev);
          const xpFinal = Math.round(xpAdd * xpRelic * cosXp * xpBuff * idleM);
          // Milestone progress crossing → toast on rarity unlock
          const prevProg = prev.mineral_progress[mineralKey] || 0;
          const newProg = prevProg + progressAdd;
          const prevUn = unlockedMilestones(prevProg);
          const newUn = unlockedMilestones(newProg);
          if (newUn > prevUn) {
            const nr = RARITIES[newUn];
            toast.success(tr("hitos.rarity_unlocked", { mineral: tMineral(mineralKey), rarity: tRarity(nr.id) }));
          }
          // Level-up check
          let newLevel = prev.level;
          let newXp = prev.xp + xpFinal;
          while (newLevel < MAX_LEVEL && newXp >= LEVEL_THRESHOLDS[newLevel + 1]) {
            newLevel += 1;
            const unlockedMin = Object.entries(MINERALS).find(([, m]) => m.minLevel === newLevel);
            setLevelUpFlash({ level: newLevel, mineral: unlockedMin ? unlockedMin[0] : null });
            setTimeout(() => setLevelUpFlash(null), 2200);
            playLevelUp();
          }
          // Merge rarity_mined counts
          const newRM = { ...prev.stats.rarity_mined };
          for (const k of Object.keys(rarityAdd)) newRM[k] = (newRM[k] || 0) + rarityAdd[k];
          const next = {
            ...prev,
            xp: newXp,
            level: newLevel,
            inventory: { ...prev.inventory, [mineralKey]: (prev.inventory[mineralKey] || 0) + invAdd },
            mineral_progress: { ...prev.mineral_progress, [mineralKey]: newProg },
            stats: {
              ...prev.stats,
              total_mined: (prev.stats.total_mined || 0) + Object.values(rarityAdd).reduce((a, b) => a + b, 0),
              total_xp_earned: (prev.stats.total_xp_earned || 0) + xpFinal,
              rarity_mined: newRM,
            },
          };
          const earned = ACHIEVEMENTS.filter((a) => !next.achievements.includes(a.id) && a.check(next));
          if (earned.length) {
            earned.forEach((a) => toast.success(tr("awards.unlocked_full", { name: a.name }), { description: a.desc }));
            next.achievements = [...next.achievements, ...earned.map((a) => a.id)];
          }
          return next;
        });
        // Light audio feedback
        try { playMine(mineralKey); } catch (_) {}
      };
      const id = setInterval(tick, cfg.interval);
      timers.push(id);
    });
    return () => timers.forEach(clearInterval);
  }, [state?.automine]);

  // Cleanup ray strikes after animation
  useEffect(() => {
    if (rayStrikes.length === 0) return;
    const id = setTimeout(() => setRayStrikes((rs) => rs.slice(1)), 600);
    return () => clearTimeout(id);
  }, [rayStrikes]);

  // Fetch leaderboard when tab opens
  useEffect(() => {
    if (tab !== "leaders") return;
    fetchLeaderboard(50).then((rows) => setLeaderboard(rows)).catch(() => {});
  }, [tab]);

  const sellQty = (key, qty) => {
    setState((prev) => {
      const maxSellable = sellableAmount(prev, key);
      if (prev.sell_locks?.[key]) { toast.error(tr("market.locked_toast", { name: tMineral(key) })); return prev; }
      const sellN = Math.min(qty, maxSellable);
      if (sellN <= 0) {
        const reserved = reservedFor(prev, key);
        if (reserved > 0 && (prev.inventory[key] || 0) <= reserved) {
          toast.error(tr("market.reserved"));
        }
        return prev;
      }
      const earned = computeSellPrice(prev, key, sellN);
      // Apply cosmetic gold bonus + gold-buff multiplier to the sale.
      const { goldMult } = cosmeticBonuses(prev);
      const goldBuffMult = buffMult(prev, "gold");
      const finalEarned = Math.round(earned * goldMult * goldBuffMult);
      toast.success(tr("market.sold", { n: fmt(sellN), name: tMineral(key) }), { description: tr("market.coins_earned", { n: fmt(finalEarned) }) });
      return {
        ...prev,
        coins: prev.coins + finalEarned,
        inventory: { ...prev.inventory, [key]: (prev.inventory[key] || 0) - sellN },
        stats: { ...prev.stats, total_coins_earned: prev.stats.total_coins_earned + finalEarned },
      };
    });
  };

  const sellAll = useCallback(() => {
    setState((prev) => {
      let total = 0;
      const newInv = { ...prev.inventory };
      for (const key of MINERAL_ORDER) {
        if (prev.sell_locks?.[key]) continue;
        const reserve = reservedFor(prev, key);
        const have = newInv[key] || 0;
        const sellable = Math.max(0, have - reserve);
        if (sellable <= 0) continue;
        total += computeSellPrice(prev, key, sellable);
        newInv[key] = have - sellable;
      }
      if (total <= 0) {
        toast.error(tr("market.nothing"));
        return prev;
      }
      const { goldMult } = cosmeticBonuses(prev);
      const goldBuffMult = buffMult(prev, "gold");
      const finalTotal = Math.round(total * goldMult * goldBuffMult);
      toast.success(tr("market.sold_all"), { description: tr("market.coins_earned", { n: fmt(finalTotal) }) });
      return {
        ...prev,
        coins: prev.coins + finalTotal,
        inventory: newInv,
        stats: { ...prev.stats, total_coins_earned: prev.stats.total_coins_earned + finalTotal },
      };
    });
  }, []);

  const togglePin = (rid) => {
    setState((prev) => ({ ...prev, pinned_relic: prev.pinned_relic === rid ? null : rid }));
  };

  const toggleLock = (key) => {
    setState((prev) => ({ ...prev, sell_locks: { ...prev.sell_locks, [key]: !prev.sell_locks?.[key] } }));
  };

  const craftRelic = (rid) => {
    setState((prev) => {
      const cfg = RELICS[rid];
      const cur = prev.relics[rid] || 0;
      if (cur >= cfg.maxLevel) return prev;
      const toLevel = cur + 1;
      const cost = cfg.cost(toLevel);
      // Check affordability
      for (const [k, amt] of Object.entries(cost)) {
        if ((prev.inventory[k] || 0) < amt) {
          toast.error(`${tr("relics.need_materials")}: ${fmt(amt)} ${tMineral(k)}`);
          return prev;
        }
      }
      // Deduct materials
      const newInv = { ...prev.inventory };
      for (const [k, amt] of Object.entries(cost)) {
        newInv[k] = (newInv[k] || 0) - amt;
      }
      toast.success(`${tCfg("relics", rid, "name", cfg.name)} → ${tr("common.lv")} ${toLevel}`);
      return {
        ...prev,
        inventory: newInv,
        relics: { ...prev.relics, [rid]: toLevel },
      };
    });
  };

  const buyAutomine = (key) => {
    setState((prev) => {
      if (prev.xp < AUTOMINE_UNLOCK_XP) {
        toast.error(tr("auto.locked"));
        return prev;
      }
      const lvl = prev.automine[key] || 0;
      if (lvl >= AUTOMINE_MAX_LEVEL) return prev;
      const cfg = AUTOMINE_LEVELS[lvl];
      if (prev.coins < cfg.cost) { toast.error(tr("shop.need_coins")); return prev; }
      toast.success(tr("auto.lv_up", { name: tMineral(key), lvl: lvl + 1 }));
      return {
        ...prev,
        coins: prev.coins - cfg.cost,
        automine: { ...prev.automine, [key]: lvl + 1 },
      };
    });
  };

  const buyUpgrade = (key) => {
    setState((prev) => {
      const cfg = SHOP_UPGRADES[key];
      const lvl = prev.upgrades[key] || 0;
      if (lvl >= cfg.maxLevel) return prev;
      const cost = cfg.cost(lvl);
      if (prev.coins < cost) { toast.error(tr("shop.need_coins")); return prev; }
      toast.success(tr("shop.lv_up", { name: tCfg("shop", key, "name", cfg.name), lvl: lvl + 1 }));
      return {
        ...prev,
        coins: prev.coins - cost,
        upgrades: { ...prev.upgrades, [key]: lvl + 1 },
      };
    });
  };

  const buyExtractor = (mineralKey) => {
    setState((prev) => {
      const cfg = EXTRACTORS[mineralKey];
      const lvl = prev.extractors?.[mineralKey] || 0;
      const cost = cfg.cost(lvl);
      if (prev.coins < cost) { toast.error(tr("shop.need_coins")); return prev; }
      toast.success(tr("shop.lv_up", { name: cfg.name, lvl: lvl + 1 }));
      return {
        ...prev,
        coins: prev.coins - cost,
        extractors: { ...prev.extractors, [mineralKey]: lvl + 1 },
      };
    });
  };

  // ─── Skill handlers ───
  const buyGemUpgrade = (key) => {
    setState((prev) => {
      const cfg = GEM_UPGRADES[key];
      if (!cfg) return prev;
      const lvl = prev.gem_upgrades?.[key] || 0;
      if (Number.isFinite(cfg.maxLevel) && lvl >= cfg.maxLevel) return prev;
      const cost = cfg.cost(lvl);
      if ((prev.gems || 0) < cost) { toast.error(tr("shop.not_enough_gems")); return prev; }
      toast.success(tr("shop.gem_lv_up", { name: tCfg("gem_upgrades", key, "name", cfg.name), lvl: lvl + 1 }));
      return {
        ...prev,
        gems: prev.gems - cost,
        gem_upgrades: { ...(prev.gem_upgrades || {}), [key]: lvl + 1 },
      };
    });
  };

  const buySkill = (skillId) => {
    setState((prev) => {
      const cfg = SKILLS[skillId];
      const lvl = prev.skills?.[skillId] || 0;
      if (lvl >= cfg.maxLevel) return prev;
      const cost = lvl === 0 ? cfg.unlockCost : cfg.nextLevelCost(lvl);
      if ((prev.gems || 0) < cost) { toast.error(tr("skills.not_enough_gems")); return prev; }
      toast.success(tr("shop.lv_up", { name: tCfg("skills", skillId, "name", cfg.name), lvl: lvl + 1 }));
      return {
        ...prev,
        gems: prev.gems - cost,
        skills: { ...prev.skills, [skillId]: lvl + 1 },
      };
    });
  };
  const activateSkill = (skillId) => {
    const s = stateRef.current;
    if (!s) return;
    const lvl = s.skills?.[skillId] || 0;
    if (lvl === 0) { toast.error(tr("skills.locked")); return; }
    const t = skillTimersRef.current[skillId];
    const now = Date.now();
    if (now < t.activeUntil) { toast.message(tr("skills.active")); return; }
    if (now < t.readyAt) { toast.error(tr("skills.cooldown_active")); return; }
    const cfg = SKILLS[skillId];
    t.activeUntil = now + cfg.duration;
    t.readyAt = t.activeUntil + cfg.cooldown;
    setSkillTick((x) => x + 1);
    toast.success(`${tCfg("skills", skillId, "name", cfg.name)} ${getLocale() === "es" ? "activada" : "activated"}!`);
  };

  if (loading) return <div className="min-h-screen bg-black flex items-center justify-center text-white font-mono">{getLocale() === "es" ? "Cargando…" : "Loading…"}</div>;
  if (user === false) return <Navigate to="/login" replace />;
  if (!state) return <div className="min-h-screen bg-black flex items-center justify-center text-white font-mono">{getLocale() === "es" ? "Sincronizando mina…" : "Synchronizing mine…"}</div>;

  const xpReqCur = LEVEL_THRESHOLDS[state.level];
  const xpReqNext = xpForNext(state.level);
  const xpPct = state.level >= MAX_LEVEL ? 100 : Math.min(100, ((state.xp - xpReqCur) / (xpReqNext - xpReqCur)) * 100);

  // Drain-visual: when any skill is active, paint the grid with that skill's color
  const _nowMs = Date.now() + skillTick * 0; // dep
  let activeSkillClass = "border-amber-300/15";
  let activeSkillBorder = undefined;
  {
    const t = skillTimersRef.current;
    if (Date.now() < t.super_value.activeUntil) {
      activeSkillClass = "grid-skill-active grid-skill-epic";
      activeSkillBorder = "rgba(217,70,239,0.9)";
    } else if (Date.now() < t.hitomania.activeUntil) {
      activeSkillClass = "grid-skill-active grid-skill-normal";
      activeSkillBorder = "rgba(34,211,238,0.9)";
    } else if (Date.now() < t.prisa_minera.activeUntil) {
      activeSkillClass = "grid-skill-active grid-skill-normal";
      activeSkillBorder = "rgba(34,211,238,0.9)";
    }
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden game-bg text-white font-body relative">
      {offlineSummary && (
        <OfflineSummaryModal
          summary={offlineSummary}
          onClose={() => setOfflineSummary(null)}
        />
      )}

      <DailyStreakModal
        open={dailyOpen}
        status={dailyStatus}
        onClose={() => setDailyOpen(false)}
        onClaimed={onDailyClaimed}
      />

      <SparkLayer sparks={sparks} onDone={(id) => setSparks((s) => s.filter((x) => x.id !== id))} />

      {levelUpFlash && (
        <div className="fixed inset-0 z-40 flex items-center justify-center pointer-events-none">
          <div className="absolute inset-0 bg-amber-300/10 animate-pulse" />
          <div className="relative text-center level-up-anim">
            <p className="text-amber-300 font-mono tracking-[0.4em] text-sm">{getLocale() === "es" ? "// SUBES DE NIVEL" : "// LEVEL UP"}</p>
            <h2 className="font-display text-7xl font-black text-white mt-2">{tr("common.lv")} {levelUpFlash.level}</h2>
            {levelUpFlash.mineral && (
              <p className="font-mono text-white/80 mt-2 uppercase tracking-widest">
                {getLocale() === "es" ? "Desbloqueado" : "Unlocked"}: {tMineral(levelUpFlash.mineral)}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Info panel — appears at the bottom, ABOVE the grid (z-50). Click outside or × to close. */}
      {infoPanel && (
        <>
          {/* Transparent backdrop catches taps anywhere — pointerdown handler will close. */}
          <div className="fixed inset-0 z-40" data-testid="info-panel-backdrop" />
          <div
            ref={infoPanelRef}
            className="info-panel z-50"
            style={{ position: "fixed", left: "50%", bottom: "1.5rem", top: "auto", transform: "translateX(-50%)" }}
            data-testid="info-panel"
          >
            <div className="flex items-center justify-between px-4 py-2 border-b border-amber-300/30 bg-amber-300/[0.06]">
              <p className="font-display text-sm font-black text-amber-200 tracking-widest">{infoPanel.title}</p>
              <button
                onClick={() => setInfoPanel(null)}
                className="text-white/60 hover:text-amber-300 font-mono text-base leading-none ml-4"
                data-testid="info-panel-close"
              >
                ×
              </button>
            </div>
            <div className="px-4 py-3 space-y-1">
              {infoPanel.rows.map(([label, value, color], i) => (
                <div key={i} className="flex items-center justify-between gap-8 font-mono text-[11px]">
                  <span className="text-white/50 uppercase tracking-widest">{label}</span>
                  <span className="font-bold" style={color ? { color } : { color: "#FEF3C7" }}>{value}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* ─── LAYOUT: TOP 50% (menu + panel + HUD) · BOTTOM 50% (mining grid) ─── */}
      <div className="flex-1 flex flex-col items-stretch min-h-0 max-w-lg mx-auto w-full">
        {/* ━━━━━━━━━━ TOP HALF ━━━━━━━━━━ */}
        <div className="h-1/2 flex flex-col min-h-0">
        {/* 1 · TOP MENU STRIP (2 lines, wraps so no horizontal scroll) */}
        <nav
          className="shrink-0 border-b border-amber-300/20 bg-black/50 backdrop-blur-sm"
          data-testid="top-menu"
        >
          <div className="flex flex-wrap items-center gap-1 px-1.5 py-1">
            {/* Brand mini */}
            <div className="flex items-center gap-1 pr-2 mr-1 border-r border-white/10">
              <span className="font-display font-black text-amber-300 text-[11px]">◆</span>
              <span className="font-display text-[10px] font-black text-amber-100 tracking-wide">MINADICTION</span>
            </div>
            {[...LEFT_TABS, ...RIGHT_TABS].map((t) => {
              const isActive = tab === t.id;
              const label = tr(t.labelKey);
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(isActive ? null : t.id)}
                  className={`flex items-center gap-1 px-1.5 py-0.5 border transition-colors ${
                    isActive
                      ? "border-amber-300 bg-amber-300 text-black"
                      : "border-amber-300/15 bg-black/40 text-amber-100/80 hover:text-amber-300 hover:border-amber-300/50"
                  }`}
                  title={label}
                  data-testid={`tab-${t.id}`}
                >
                  <span className="text-[12px] leading-none">{t.icon}</span>
                  <span className="font-mono text-[8.5px] uppercase tracking-widest leading-none">{label}</span>
                </button>
              );
            })}
            <button
              onClick={logout}
              className="ml-auto px-1.5 py-0.5 border border-white/15 hover:border-amber-300 hover:text-amber-300 font-mono text-[8.5px] uppercase tracking-widest transition-colors"
              data-testid="logout-btn"
            >
              {tr("common.out")}
            </button>
          </div>
        </nav>

        {/* 2 · PANEL AREA — flex-1 so it fills ALL remaining vertical space with
             its dark bg, eliminating any visible "empty gap" of textured terrain.
             When no panel is open the IDLE hint shows at the top of this area. */}
        <section
          className="flex-1 min-h-0 overflow-hidden border-b border-amber-300/15 bg-black/30 mini-panel-area"
          data-testid="panel-area"
        >
          <div className="h-full overflow-y-auto p-1.5">
            {tab === null && (
              <p
                className="font-mono text-[9px] text-amber-200/40 tracking-[0.3em] text-center py-1"
                data-testid="panel-idle-hint"
              >
                {tr("common.idle")} · {tr("common.idle_hint")}
              </p>
            )}
            {tab === "inventory" && <InventoryPanel state={state} onPickMineral={(rows, title) => setInfoPanel({ title, rows })} />}
            {tab === "sell"      && <SellPanel state={state} onSell={sellQty} onSellAll={sellAll} onToggleLock={toggleLock} />}
            {tab === "shop"      && <UpgradeShopPanel state={state} onBuy={buyUpgrade} onBuyExtractor={buyExtractor} onBuyGem={buyGemUpgrade} />}
            {tab === "auto"      && <AutoMinePanel state={state} onBuy={buyAutomine} />}
            {tab === "hitos"     && <HitosPanel state={state} />}
            {tab === "relics"    && <RelicsPanel state={state} onCraft={craftRelic} onTogglePin={togglePin} />}
            {tab === "skills"    && <SkillsPanel state={state} onBuy={buySkill} />}
            {tab === "town"      && <TownPanel state={state} setState={setState} userId={user?.id} unlockLevel={TOWN_UNLOCK_LEVEL} />}
            {/* "store" tab removed — in-app gem purchases are disabled. All
                 gem income now comes from ads (see Settings → WATCH AD) and
                 from daily login streaks / quests (red gems). */}
            {tab === "settings"  && <SettingsPanel saveNow={() => saveState(stateRef.current)} logout={logout} />}
            {tab === "stats"     && <StatsPanel state={state} />}
            {tab === "awards"    && <AchievementsPanel state={state} />}
            {tab === "wikia"     && <WikiaPanel />}
            {tab === "leaders"   && <LeaderboardPanel rows={leaderboard} me={user} equippedFrame={state.town?.equipped?.profile_frame} />}
          </div>
        </section>

        {/* Flex spacer was here — REMOVED. The grid below uses flex-1 itself so it grows
             to fill all remaining vertical space, eliminating any visible gap. */}

        {/* 3 · ACTIVE-SKILLS BAR (small, just above mini-inventory) */}
        <SkillsActionBar state={state} onActivate={activateSkill} timers={skillTimersRef.current} tick={skillTick} />

        {/* 3.5 · ACTIVE POTION BUFFS — renders a thin chip row only when at
             least one buff is currently active. Uses skillTick (500ms) to
             refresh the remaining-time labels without re-rendering the grid. */}
        <ActiveBuffsBar state={state} tick={skillTick} />

        {/* 4 · MINI INVENTORY STRIP (very thin, horizontal scroll of mineral count chips) */}
        <div
          className="shrink-0 border-b border-amber-300/15 bg-black/60 overflow-x-auto"
          data-testid="mini-inventory"
        >
          <div className="flex items-center gap-1.5 px-1.5 py-1 min-w-max">
            {MINERAL_ORDER.map((mk) => {
              const m = MINERALS[mk];
              const unlocked = state.level >= m.minLevel;
              const cnt = state.inventory[mk] || 0;
              return (
                <div
                  key={mk}
                  className={`flex items-center gap-1 ${unlocked ? "opacity-100" : "opacity-30"} shrink-0`}
                  title={tMineral(mk)}
                  data-testid={`mini-inv-${mk}`}
                >
                  <MineralIcon mineral={mk} size={12} />
                  <span className="font-mono text-[9px] text-amber-100 leading-none">{fmt(cnt)}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* 4 · SKILLS / GEMS LINE (1 thin row above the grid) */}
        <div
          className="shrink-0 border-b border-amber-300/15 bg-black/40 px-1.5 py-1 flex items-center gap-2"
          data-testid="skills-bar"
        >
          {/* Level */}
          <div className="flex items-center gap-1 shrink-0">
            <span className="font-mono text-[8px] text-white/40 tracking-widest">LV</span>
            <span className="font-display text-sm font-black text-amber-300 leading-none" data-testid="hud-level">{state.level}</span>
          </div>
          {/* XP bar */}
          <button
            onClick={() => setInfoPanel({
              title: getLocale() === "es" ? "Experiencia" : "Experience",
              rows: [
                [getLocale() === "es" ? "XP actual" : "Current XP", fmtExact(state.xp)],
                ...(state.level < MAX_LEVEL
                  ? [[getLocale() === "es" ? "Siguiente nivel" : "Next Level", fmtExact(xpReqNext)],
                     [getLocale() === "es" ? "Restante" : "Remaining", fmtExact(xpReqNext - state.xp)]]
                  : [[getLocale() === "es" ? "Estado" : "Status", getLocale() === "es" ? "NIVEL MÁX" : "MAX LEVEL"]]),
                [getLocale() === "es" ? "Nivel" : "Level", `${state.level} / ${MAX_LEVEL}`],
              ],
            })}
            className="flex-1 min-w-0 text-left"
            data-testid="hud-xp-click"
          >
            <div className="h-1.5 bg-white/10 overflow-hidden border border-white/5">
              <div className="h-full bg-gradient-to-r from-amber-300 via-amber-400 to-pink-500 transition-all" style={{ width: `${xpPct}%` }} />
            </div>
          </button>
          {/* Coins */}
          <div className="flex items-center gap-1 px-1 py-0 border border-amber-300/30 bg-amber-300/5 shrink-0">
            <span className="text-amber-300 text-[10px] leading-none">◆</span>
            <span className="font-display text-[10px] font-bold text-amber-100 leading-none" data-testid="hud-coins">{fmt(state.coins)}</span>
          </div>
          {/* Gems (premium currency) */}
          <div className="flex items-center gap-1 px-1 py-0 border border-cyan-300/40 bg-cyan-300/5 shrink-0" title="Gems — premium currency">
            <span className="text-cyan-300 text-[10px] leading-none">♦</span>
            <span className="font-display text-[10px] font-bold text-cyan-100 leading-none" data-testid="hud-gems">{fmt(state.gems || 0)}</span>
          </div>
          {/* Red Gems (earned from town quests; used at NPC bazaar) */}
          <div className="flex items-center gap-1 px-1 py-0 border border-red-400/50 bg-red-500/10 shrink-0" title={getLocale() === "es" ? "Gemas Rojas — recompensas de misiones" : "Red Gems — quest rewards"}>
            <span className="text-red-300 text-[10px] leading-none">♦</span>
            <span className="font-display text-[10px] font-bold text-red-100 leading-none" data-testid="hud-red-gems">{fmt(state.red_gems || 0)}</span>
          </div>
          {/* Skills shortcut → open Skills tab */}
          <button
            onClick={() => setTab("skills")}
            title="Open Skills"
            className="px-1 py-0.5 border border-fuchsia-400/40 bg-fuchsia-400/5 hover:bg-fuchsia-400/15 font-mono text-[8px] tracking-widest text-fuchsia-200 shrink-0 leading-none"
            data-testid="hud-skills"
          >
            ✦ SKILLS
          </button>
          {/* Watch Ad → +N gems, 10m cooldown, level-scaled, daily cap */}
          <AdGemButton level={state.level} onCredited={(gemsCredited) => {
            setState((prev) => {
              if (!prev) return prev;
              const next = { ...prev, gems: (prev.gems || 0) + (gemsCredited || 0) };
              // Persist immediately to Firestore so the credit isn't lost on close.
              try { updateUserState(user.uid, { gems: next.gems }); } catch (_) {}
              return next;
            });
          }} />
        </div>

        </div>
        {/* ━━━━━━━━━━ END TOP HALF ━━━━━━━━━━ */}

        {/* ━━━━━━━━━━ BOTTOM HALF — MINING GRID fills it entirely ━━━━━━━━━━ */}
        <main className="h-1/2 flex p-1 bg-black/20 relative" data-testid="grid-half">
          {(() => {
            const pickaxeSkin = state.town?.equipped?.pickaxe_skin;
            const gridBgSkin = state.town?.equipped?.grid_bg;
            const cursorClass =
              pickaxeSkin === "skin_gold"    ? "mining-grid-cursor-gold" :
              pickaxeSkin === "skin_ruby"    ? "mining-grid-cursor-ruby" :
              pickaxeSkin === "skin_diamond" ? "mining-grid-cursor-diamond" :
              "mining-grid-cursor";
            const gridBgClass =
              gridBgSkin === "bg_cave" ? "grid-bg-cave" :
              gridBgSkin === "bg_deep" ? "grid-bg-deep" :
              gridBgSkin === "bg_lava" ? "grid-bg-lava" :
              "bg-black/40";
            return (
          <div
            ref={gridContainerRef}
            className={`grid border p-0.5 select-none touch-none transition-shadow duration-300 ${cursorClass} ${gridBgClass} w-full h-full ${activeSkillClass}`}
            style={{
              gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
              borderColor: activeSkillBorder,
            }}
            data-testid="mining-grid"
            onPointerMove={onGridPointerMove}
          >
            {(() => {
              const iconSize = Math.max(10, Math.floor(gridSize / GRID_SIZE * 0.6));
              const gemIconSize = Math.max(10, Math.floor(gridSize / GRID_SIZE * 0.72));
              const strikingSet = new Set(rayStrikes.map((r) => r.cellIdx));
              return grid.map((cell, i) => {
                const x = i % GRID_SIZE;
                const y = Math.floor(i / GRID_SIZE);
                const isStriking = strikingSet.has(i);
                return (
                  <GridCell
                    key={i}
                    idx={i}
                    x={x}
                    y={y}
                    cell={cell}
                    iconSize={iconSize}
                    gemIconSize={gemIconSize}
                    isStriking={isStriking}
                    isAutomined={false}
                    onMineEvent={onMineEvent}
                  />
                );
              });
            })()}
          </div>
            );
          })()}
        </main>
      </div>
    </div>
  );
}

// Active potion buffs HUD chip — only renders if at least one buff is live.
// Uses the parent's `skillTick` so it refreshes labels without forcing a grid
// re-render. Each chip shows the buff kind + remaining minutes.
function ActiveBuffsBar({ state, tick }) {
  // tick is consumed only to force this component to re-render every 500ms.
  void tick;
  const now = Date.now();
  const b = state?.buffs || {};
  const chips = [];
  if ((b.xp?.until || 0) > now)     chips.push({ id: "xp",     label: tr("buffs.xp",     { m: b.xp.mult || 2 }),     mLeft: Math.ceil((b.xp.until - now)     / 60000), color: "text-amber-300 border-amber-300/60 bg-amber-500/10" });
  if ((b.gold?.until || 0) > now)   chips.push({ id: "gold",   label: tr("buffs.gold",   { m: b.gold.mult || 2 }),   mLeft: Math.ceil((b.gold.until - now)   / 60000), color: "text-yellow-300 border-yellow-300/60 bg-yellow-500/10" });
  if ((b.spawn?.until || 0) > now)  chips.push({ id: "spawn",  label: tr("buffs.spawn",  { m: b.spawn.mult || 2 }),  mLeft: Math.ceil((b.spawn.until - now)  / 60000), color: "text-cyan-300 border-cyan-300/60 bg-cyan-500/10" });
  if ((b.rarity?.until || 0) > now) chips.push({ id: "rarity", label: tr("buffs.rarity", { n: b.rarity.tier_bonus || 1 }), mLeft: Math.ceil((b.rarity.until - now) / 60000), color: "text-fuchsia-300 border-fuchsia-300/60 bg-fuchsia-500/10" });
  if (chips.length === 0) return null;
  return (
    <div
      className="shrink-0 border-b border-amber-300/15 bg-black/50 px-1.5 py-1 flex items-center gap-1.5 overflow-x-auto"
      data-testid="active-buffs-bar"
    >
      <span className="font-mono text-[8px] text-white/40 tracking-widest shrink-0">{tr("buffs.active")}</span>
      {chips.map((c) => (
        <div
          key={c.id}
          className={`flex items-center gap-1 px-1.5 py-0.5 border font-mono text-[9px] tracking-wider ${c.color} shrink-0`}
          data-testid={`buff-${c.id}`}
        >
          <span>{c.label}</span>
          <span className="opacity-60">·</span>
          <span>{tr("buffs.min_left", { m: c.mLeft })}</span>
        </div>
      ))}
    </div>
  );
}

function Panel({ title, children }) {
  return (
    <section className="border border-amber-300/15 bg-black/55 backdrop-blur-md panel-glow">
      <header className="px-3 py-2 border-b border-amber-300/15 flex justify-between items-center bg-amber-300/[0.03]">
        <h3 className="font-mono text-[10px] tracking-[0.3em] text-amber-200/70">{title}</h3>
        <span className="text-amber-300 font-mono text-[10px]">◆</span>
      </header>
      <div className="p-3">{children}</div>
    </section>
  );
}

function SellPanel({ state, onSell, onSellAll, onToggleLock }) {
  const totalValue = MINERAL_ORDER.reduce((acc, k) => {
    if (state.sell_locks?.[k]) return acc;
    const sellable = sellableAmount(state, k);
    return acc + computeSellPrice(state, k, sellable);
  }, 0);
  return (
    <Panel title={tr("panel.market")}>
      <button
        onClick={onSellAll}
        disabled={totalValue <= 0}
        className="w-full mb-3 py-2 border border-amber-300/60 bg-amber-300/20 hover:bg-amber-300 hover:text-black disabled:opacity-30 disabled:hover:bg-amber-300/20 disabled:hover:text-white font-display font-bold text-xs tracking-widest"
        data-testid="sell-all-btn"
      >
        {tr("market.sell_all")} · +{fmt(totalValue)}
      </button>
      <p className="font-mono text-[10px] text-white/40 mb-2">{getLocale() === "es" ? "El candado impide vender un mineral." : "Padlock blocks a mineral from selling."}</p>
      <div className="space-y-1.5">
        {MINERAL_ORDER.map((key) => {
          const milestone = unlockedMilestones(state.mineral_progress[key] || 0);
          return (
            <SellRow
              key={key}
              mineralKey={key}
              mineral={MINERALS[key]}
              count={state.inventory[key] || 0}
              rarity={milestone > 0 ? RARITIES[milestone].id : "common"}
              priceMult={relicSellMultiplier(state, key)}
              reserved={reservedFor(state, key)}
              locked={!!state.sell_locks?.[key]}
              onSell={onSell}
              onToggleLock={onToggleLock}
            />
          );
        })}
      </div>
    </Panel>
  );
}

function SellRow({ mineralKey, mineral, count, rarity, priceMult = 1, reserved = 0, locked = false, onSell, onToggleLock }) {
  const effectiveCount = Math.max(0, count - reserved);
  const [maxMode, setMaxMode] = useState(true);
  const [qty, setQty] = useState(effectiveCount);
  useEffect(() => {
    if (maxMode) setQty(effectiveCount);
    else if (qty > effectiveCount) setQty(effectiveCount || 0);
  }, [effectiveCount, maxMode, qty]);
  const validQty = Math.max(0, Math.min(qty, effectiveCount));
  const rawEarned = mineral.sell * validQty * priceMult;
  const earned = validQty > 0 ? Math.round(Math.floor(rawEarned * 10 + 1e-9) / 10) : 0;
  const unitDisplay = priceMult !== 1 ? `${mineral.sell}×${priceMult.toFixed(2).replace(/\.?0+$/, "")}` : mineral.sell;
  return (
    <div className={`border p-2 space-y-1.5 ${locked ? "border-rose-500/40 bg-rose-500/[0.04]" : "border-white/5"}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => onToggleLock(mineralKey)}
            className={`text-base leading-none px-1 ${locked ? "text-rose-400 hover:text-rose-300" : "text-emerald-300 hover:text-emerald-200"}`}
            title={locked ? (getLocale() === "es" ? "Bloqueado — clic para desbloquear" : "Locked — click to unlock") : (getLocale() === "es" ? "Desbloqueado — clic para bloquear" : "Unlocked — click to lock")}
            data-testid={`lock-${mineralKey}`}
          >
            {locked ? "🔒" : "🔓"}
          </button>
          <MineralIcon mineral={mineralKey} size={18} rarity={rarity} />
          <p className="font-mono text-xs uppercase truncate">{tMineral(mineralKey)}</p>
        </div>
        <p className="font-mono text-[10px] text-white/40">{unitDisplay}/u · {fmt(count)}{reserved > 0 ? ` (−${fmt(reserved)})` : ""}</p>
      </div>
      <div className="flex gap-1">
        <input
          type="number"
          min={0}
          max={effectiveCount}
          value={qty}
          onChange={(e) => { setMaxMode(false); setQty(Math.max(0, parseInt(e.target.value) || 0)); }}
          disabled={locked}
          className="flex-1 min-w-0 px-2 py-1 bg-black/60 border border-white/10 font-mono text-xs text-white focus:outline-none focus:border-amber-300 disabled:opacity-30"
          data-testid={`sell-qty-${mineralKey}`}
        />
        <button
          onClick={() => { setMaxMode(true); setQty(effectiveCount); }}
          disabled={effectiveCount === 0 || locked}
          className={`px-2 py-1 border font-mono text-[10px] disabled:opacity-30 ${
            maxMode ? "border-amber-300 bg-amber-300/20 text-amber-200" : "border-white/10 hover:border-amber-300"
          }`}
          data-testid={`sell-max-${mineralKey}`}
        >
          MAX
        </button>
        <button
          onClick={() => onSell(mineralKey, validQty)}
          disabled={validQty === 0 || locked}
          className="px-2 py-1 border border-amber-300/50 bg-amber-300/10 hover:bg-amber-300 hover:text-black disabled:opacity-30 disabled:hover:bg-amber-300/10 disabled:hover:text-white font-mono text-[10px] tracking-widest"
          data-testid={`sell-${mineralKey}`}
        >
          {getLocale() === "es" ? "VENDER" : "SELL"} +{fmt(earned)}
        </button>
      </div>
    </div>
  );
}

function AutoMinePanel({ state, onBuy }) {
  const locked = state.xp < AUTOMINE_UNLOCK_XP;
  if (locked) {
    const pct = Math.min(100, (state.xp / AUTOMINE_UNLOCK_XP) * 100);
    return (
      <Panel title={tr("panel.automine")}>
        <div className="space-y-3 py-4 text-center">
          <p className="font-display text-2xl text-amber-300/70">{tr("common.locked")}</p>
          <p className="font-mono text-[11px] text-white/60">{tr("auto.locked")}</p>
          <div className="h-2 bg-white/10 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-amber-300 to-pink-500 transition-all" style={{ width: `${pct}%` }} />
          </div>
          <p className="font-mono text-[10px] text-white/40">{fmt(state.xp)} / {fmt(AUTOMINE_UNLOCK_XP)}</p>
        </div>
      </Panel>
    );
  }
  return (
    <Panel title={tr("panel.automine")}>
      <p className="font-mono text-[10px] text-white/40 mb-2">{tr("auto.hint")}</p>
      <div className="space-y-1.5" data-testid="automine-panel">
        {MINERAL_ORDER.map((key) => {
          const m = MINERALS[key];
          const lvl = state.automine[key] || 0;
          const maxed = lvl >= AUTOMINE_MAX_LEVEL;
          const cfg = maxed ? AUTOMINE_LEVELS[AUTOMINE_LEVELS.length - 1] : AUTOMINE_LEVELS[lvl];
          const nextCfg = AUTOMINE_LEVELS[Math.min(lvl, AUTOMINE_LEVELS.length - 1)];
          const nextCost = maxed ? 0 : cfg.cost;
          const milestone = unlockedMilestones(state.mineral_progress[key] || 0);
          const RARITY_LABEL_ORDER = ["common", "uncommon", "rare", "epic", "legendary"];
          // Current yields preview (skip if level 0 → show "Inactivo")
          const curYields = lvl > 0 ? AUTOMINE_LEVELS[lvl - 1].yields : null;
          const nxtYields = !maxed ? nextCfg.yields : null;
          return (
            <div key={key} className="border border-white/10 p-2 space-y-1" data-testid={`automine-${key}`}>
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <MineralIcon mineral={key} size={18} rarity={milestone > 0 ? RARITIES[milestone].id : "common"} />
                  <p className="font-mono text-[11px] uppercase tracking-wider">{tMineral(key)}</p>
                </div>
                <p className="font-mono text-[10px] text-amber-300">{tr("common.lv")} {lvl}/{AUTOMINE_MAX_LEVEL}</p>
              </div>
              {curYields ? (
                <div className="flex items-center gap-1 flex-wrap">
                  <span className="font-mono text-[9px] text-white/50 tracking-wider">/{AUTOMINE_INTERVAL_MS / 1000}s:</span>
                  {curYields.map((n, i) => n > 0 ? (
                    <span
                      key={i}
                      className={`px-1 font-mono text-[9px] border ${
                        i === 0 ? "border-white/30 text-white/80"
                        : i === 1 ? "border-green-400/50 text-green-300"
                        : i === 2 ? "border-blue-400/60 text-blue-300"
                        : i === 3 ? "border-purple-400/60 text-purple-300"
                        : "border-amber-300/60 text-amber-300"
                      }`}
                    >+{n} {tRarity(RARITY_LABEL_ORDER[i]).slice(0, 4)}</span>
                  ) : null)}
                </div>
              ) : (
                <p className="font-mono text-[9.5px] text-white/50">{getLocale() === "es" ? "Inactivo" : "Not active"}</p>
              )}
              {!maxed && nxtYields && lvl < AUTOMINE_MAX_LEVEL && (
                <p className="font-mono text-[8.5px] text-cyan-300/70 tracking-wider">
                  → {tr("common.lv")} {lvl + 1}: {nxtYields.map((n, i) => n > 0 ? `+${n}${RARITY_LABEL_ORDER[i].slice(0, 1).toUpperCase()}` : "").filter(Boolean).join(" · ")}
                </p>
              )}
              <button
                onClick={() => onBuy(key)}
                disabled={maxed || state.coins < nextCost}
                className="w-full py-1 border border-amber-300/40 bg-amber-300/5 hover:bg-amber-300 hover:text-black disabled:opacity-30 disabled:hover:bg-amber-300/5 disabled:hover:text-white font-mono text-[10px] tracking-widest"
                data-testid={`automine-${key}-btn`}
              >
                {maxed ? tr("common.maxed") : `${tr("common.lv")} ${lvl + 1} • ${fmt(nextCost)}`}
              </button>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

function StatsPanel({ state }) {
  const es = getLocale() === "es";
  const rows = [
    [es ? "Total minado" : "Total Mined", fmt(state.stats.total_mined)],
    [es ? "XP total" : "Total XP", fmt(state.stats.total_xp_earned)],
    [es ? "Monedas ganadas" : "Coins Earned", fmt(state.stats.total_coins_earned)],
    [es ? "Nivel actual" : "Current Level", state.level],
    [es ? "Logros" : "Achievements", `${state.achievements.length} / ${ACHIEVEMENTS.length}`],
  ];
  return (
    <Panel title={tr("panel.stats")}>
      <div className="space-y-1.5 mb-3" data-testid="stats-panel">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between border-b border-white/5 py-1">
            <span className="font-mono text-[11px] text-white/50 uppercase tracking-wider">{k}</span>
            <span className="font-mono text-xs text-amber-100 font-bold">{v}</span>
          </div>
        ))}
      </div>
      <p className="font-mono text-[10px] tracking-widest text-amber-200/60 mb-2">{es ? "// POR RAREZA" : "// BY RARITY"}</p>
      <div className="space-y-1">
        {RARITIES.map((r, i) => (
          <div key={r.id} className="flex justify-between text-[11px] font-mono">
            <span className="capitalize" style={{ color: i === 0 ? "rgba(255,255,255,0.6)" : (r.border === "rainbow" ? "#FBBF24" : r.border) }}>{tRarity(r.id)}</span>
            <span className="text-white">{fmt(state.stats.rarity_mined[r.id] || 0)}</span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

function AchievementsPanel({ state }) {
  return (
    <Panel title={tr("panel.awards")}>
      <div className="space-y-1.5" data-testid="achievements-panel">
        {ACHIEVEMENTS.map((a) => {
          const earned = state.achievements.includes(a.id);
          return (
            <div key={a.id} className={`border p-2 ${earned ? "border-amber-300/60 bg-amber-300/[0.05]" : "border-white/5 opacity-50"}`}>
              <div className="flex justify-between items-center">
                <p className={`font-mono text-[11px] uppercase tracking-wider ${earned ? "text-amber-300" : ""}`}>{tCfg("achievements", a.id, "name", a.name)}</p>
                <span className="font-mono text-[10px]">{earned ? "◆" : "◇"}</span>
              </div>
              <p className="font-mono text-[10px] text-white/50 mt-0.5">{tCfg("achievements", a.id, "desc", a.desc)}</p>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

function LeaderboardPanel({ rows, me, equippedFrame }) {
  // Visual frame ring colors keyed by cosmetic id (only applies to the player's own row).
  const FRAME_RING = {
    frame_amber:   "ring-2 ring-amber-300/80 ring-offset-0",
    frame_emerald: "ring-2 ring-emerald-300/80 ring-offset-0",
    frame_ruby:    "ring-2 ring-red-400/80 ring-offset-0",
  };
  const FRAME_CLASS = {
    frame_amber:   "profile-frame-amber",
    frame_emerald: "profile-frame-emerald",
    frame_ruby:    "profile-frame-ruby",
  };
  return (
    <Panel title={tr("panel.top")}>
      <div className="space-y-1" data-testid="leaderboard-panel">
        {rows.length === 0 && <p className="font-mono text-[11px] text-white/40 text-center py-4">{getLocale() === "es" ? "Aún sin datos…" : "No data yet…"}</p>}
        {rows.map((r, i) => {
          const isMe = r.username === me.username;
          const ringCls = isMe && equippedFrame ? (FRAME_RING[equippedFrame] || "") : "";
          const frameCls = isMe && equippedFrame ? FRAME_CLASS[equippedFrame] : null;
          return (
            <div key={r.uid || r.username || i} className={`flex items-center justify-between px-2 py-1.5 border ${isMe ? "border-amber-300/50 bg-amber-300/5" : "border-white/5"} ${ringCls}`}>
              <div className="flex items-center gap-2">
                <span className="font-display font-black text-amber-300 w-6 text-right">{i + 1}</span>
                {frameCls && <span className={`profile-frame-badge ${frameCls}`} title="Profile frame" />}
                <span className="font-mono text-xs uppercase">{r.username}</span>
              </div>
              <div className="text-right font-mono text-[10px]">
                <p className="text-amber-100">{tr("common.lv")} {r.level}</p>
                <p className="text-white/50">{fmt(r.xp)} XP</p>
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}


// ---------------- UPGRADE SHOP (buy with coins) ----------------
function UpgradeShopPanel({ state, onBuy, onBuyExtractor, onBuyGem }) {
  const [sub, setSub] = useState("upgrades");
  return (
    <Panel title={tr("panel.shop")}>
      <div className="flex gap-1 mb-2" data-testid="shop-subtabs">
        <button
          onClick={() => setSub("upgrades")}
          className={`flex-1 py-1 border font-mono text-[9px] tracking-widest ${sub === "upgrades" ? "border-amber-300 bg-amber-300 text-black" : "border-amber-300/20 bg-black/40 text-amber-100/70"}`}
          data-testid="shop-sub-upgrades"
        >{tr("shop.upgrades")}</button>
        <button
          onClick={() => setSub("extractors")}
          className={`flex-1 py-1 border font-mono text-[9px] tracking-widest ${sub === "extractors" ? "border-amber-300 bg-amber-300 text-black" : "border-amber-300/20 bg-black/40 text-amber-100/70"}`}
          data-testid="shop-sub-extractors"
        >{tr("shop.extractors")}</button>
        <button
          onClick={() => setSub("gems")}
          className={`flex-1 py-1 border font-mono text-[9px] tracking-widest ${sub === "gems" ? "border-cyan-300 bg-cyan-300 text-black" : "border-cyan-300/30 bg-black/40 text-cyan-100/70"}`}
          data-testid="shop-sub-gems"
        >{tr("shop.gem_upgrades")}</button>
      </div>

      {sub === "upgrades" && (
        <div className="grid grid-cols-2 gap-1.5" data-testid="upgrade-shop-panel">
          {SHOP_UPGRADE_KEYS.map((key) => {
            const cfg = SHOP_UPGRADES[key];
            const lvl = state.upgrades[key] || 0;
            const maxed = lvl >= cfg.maxLevel;
            const cost = maxed ? 0 : cfg.cost(lvl);
            let curEff = "—", nxtEff = "—";
            if (key === "spawn_speed") { curEff = `${cfg.interval(lvl)}ms`; nxtEff = maxed ? "—" : `${cfg.interval(lvl + 1)}ms`; }
            else if (key === "fortune") { curEff = `×${cfg.multiplier(lvl).toFixed(1)}`; nxtEff = maxed ? "—" : `×${cfg.multiplier(lvl + 1).toFixed(1)}`; }
            else if (key === "magic_mine") { curEff = `${(cfg.chance(lvl) * 100).toFixed(0)}%`; nxtEff = maxed ? "—" : `${(cfg.chance(lvl + 1) * 100).toFixed(0)}%`; }
            else if (key === "money_pickaxe") {
              curEff = lvl === 0 ? "—" : `50% · +${cfg.bonus(lvl)} ◆`;
              nxtEff = maxed ? "—" : `50% · +${cfg.bonus(lvl + 1)} ◆`;
            }
            else if (key === "gem_mine") {
              curEff = lvl === 0 ? "—" : `${cfg.gemsPerHour(lvl)} ♦/h`;
              nxtEff = maxed ? "—" : `${cfg.gemsPerHour(lvl + 1)} ♦/h`;
            }
            return (
              <div key={key} className="border border-amber-300/15 bg-black/30 p-1.5 space-y-1">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-1 min-w-0">
                    <span className="text-amber-300 text-[11px]">{cfg.icon}</span>
                    <p className="font-mono text-[9.5px] uppercase tracking-wider text-amber-100 truncate">{tCfg("shop", key, "name", cfg.name)}</p>
                  </div>
                  <p className="font-mono text-[8.5px] text-amber-300">{lvl}/{cfg.maxLevel}</p>
                </div>
                <p className="font-mono text-[8.5px] text-white/50 leading-snug min-h-[20px]">{tCfg("shop", key, "desc", cfg.desc)}</p>
                <div className="flex justify-between font-mono text-[8.5px]">
                  <span className="text-amber-100">{curEff}</span>
                  <span className="text-amber-300">{nxtEff}</span>
                </div>
                <button
                  onClick={() => onBuy(key)}
                  disabled={maxed || state.coins < cost}
                  className="w-full py-1 border border-amber-300/50 bg-amber-300/10 hover:bg-amber-300 hover:text-black disabled:opacity-30 disabled:hover:bg-amber-300/10 disabled:hover:text-white font-mono text-[8.5px] tracking-widest"
                  data-testid={`upgrade-${key}-btn`}
                >
                  {maxed ? tr("common.maxed") : `${fmt(cost)} ◆`}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {sub === "extractors" && (
        <>
          <p className="font-mono text-[10px] tracking-widest text-amber-200/80 mb-1.5">{tr("shop.extractors")}</p>
          <p className="font-mono text-[9px] text-white/40 mb-2 leading-snug">
            {getLocale() === "es"
              ? "Cada 100 minados a mano otorga +1·nivel unidades extra del mineral. Cuenta 1 por celda, ignora rareza. Las unidades bonus también suman a los hitos."
              : "Every 100 manual mines grants +1·level extra units of that mineral. Counts as 1 per cell, ignores rarity. Bonus units also count toward milestones."}
          </p>
          <div className="grid grid-cols-2 gap-1.5" data-testid="extractor-shop-panel">
            {MINERAL_ORDER.map((mk) => {
              const m = MINERALS[mk];
              const unlocked = state.level >= m.minLevel;
              const cfg = EXTRACTORS[mk];
              const lvl = state.extractors?.[mk] || 0;
              const cost = cfg.cost(lvl);
              const counter = state.hand_mine_count?.[mk] || 0;
              const pct = Math.min(100, (counter / cfg.threshold) * 100);
              const curBonus = cfg.effect * lvl;
              const nextBonus = cfg.effect * (lvl + 1);
              return (
                <div key={mk} className={`border p-1.5 space-y-1 ${unlocked ? "border-amber-300/15 bg-black/30" : "border-white/5 opacity-40"}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 min-w-0">
                      <MineralIcon mineral={mk} size={12} />
                      <p className="font-mono text-[9.5px] uppercase tracking-wider text-amber-100 truncate">{tCfg("extractors", mk, "name", cfg.name)}</p>
                    </div>
                    <p className="font-mono text-[8.5px] text-amber-300">{tr("common.lv")} {lvl}</p>
                  </div>
                  <div className="h-1 bg-white/10 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-amber-400 to-amber-200 transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex justify-between font-mono text-[8.5px] text-white/45">
                    <span>{fmtExact(counter)}/{fmtExact(cfg.threshold)}</span>
                    <span className="text-amber-300">+{fmt(nextBonus)}</span>
                  </div>
                  <button
                    onClick={() => onBuyExtractor(mk)}
                    disabled={!unlocked || state.coins < cost}
                    className="w-full py-0.5 border border-amber-300/40 bg-amber-300/5 hover:bg-amber-300 hover:text-black disabled:opacity-30 disabled:hover:bg-amber-300/5 disabled:hover:text-white font-mono text-[8.5px] tracking-widest"
                    data-testid={`extractor-${mk}-btn`}
                  >
                    {unlocked ? `${fmt(cost)} ◆` : tr("common.locked")}
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}

      {sub === "gems" && (
        <>
          <p className="font-mono text-[10px] tracking-widest text-cyan-200/80 mb-1.5">{tr("shop.gem_upgrades")}</p>
          <p className="font-mono text-[9px] text-white/40 mb-2 leading-snug">{tr("shop.spend_gems")}</p>
          <div className="grid grid-cols-1 gap-1.5" data-testid="gem-upgrade-panel">
            {GEM_UPGRADE_KEYS.map((key) => {
              const cfg = GEM_UPGRADES[key];
              const lvl = state.gem_upgrades?.[key] || 0;
              const isInfinite = !Number.isFinite(cfg.maxLevel);
              const maxed = !isInfinite && lvl >= cfg.maxLevel;
              const cost = maxed ? 0 : cfg.cost(lvl);
              let curEff = "—", nxtEff = "—";
              if (key === "spawn_gem") {
                curEff = `-${(lvl * cfg.secondsPerLevel).toFixed(2)}s`;
                nxtEff = maxed ? "—" : `-${((lvl + 1) * cfg.secondsPerLevel).toFixed(2)}s`;
              } else if (key === "money_gem") {
                curEff = `×${cfg.multiplier(lvl).toFixed(2)}`;
                nxtEff = maxed ? "—" : `×${cfg.multiplier(lvl + 1).toFixed(2)}`;
              } else if (key === "the_idle_miner") {
                curEff = `×${cfg.xpMultiplier(lvl).toFixed(2)} XP`;
                nxtEff = `×${cfg.xpMultiplier(lvl + 1).toFixed(2)} XP`;
              }
              return (
                <div key={key} className="border border-cyan-300/30 bg-black/30 p-2 space-y-1" data-testid={`gem-upgrade-${key}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 min-w-0">
                      <span className="text-cyan-300 text-sm">{cfg.icon}</span>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-cyan-100 truncate">{tCfg("gem_upgrades", key, "name", cfg.name)}</p>
                    </div>
                    <p className="font-mono text-[9px] text-cyan-300">{lvl}{isInfinite ? "/∞" : `/${cfg.maxLevel}`}</p>
                  </div>
                  <p className="font-mono text-[9px] text-white/55 leading-snug">{tCfg("gem_upgrades", key, "desc", cfg.desc)}</p>
                  <div className="flex justify-between font-mono text-[9px]">
                    <span className="text-cyan-100">{curEff}</span>
                    <span className="text-cyan-300">→ {nxtEff}</span>
                  </div>
                  <button
                    onClick={() => onBuyGem(key)}
                    disabled={maxed || (state.gems || 0) < cost}
                    className="w-full py-1 border border-cyan-300/50 bg-cyan-300/10 hover:bg-cyan-300 hover:text-black disabled:opacity-30 disabled:hover:bg-cyan-300/10 disabled:hover:text-white font-mono text-[9px] tracking-widest text-cyan-100"
                    data-testid={`gem-upgrade-${key}-btn`}
                  >
                    {maxed ? tr("common.maxed") : `${fmt(cost)} ♦`}
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}
    </Panel>
  );
}

// ---------------- HITOS (milestone progress per mineral) ----------------
function HitosPanel({ state }) {
  return (
    <Panel title={tr("panel.hitos")}>
      <p className="font-mono text-[10px] text-white/40 mb-2">{getLocale() === "es" ? "Progreso de hitos por mineral." : "Milestone progress per mineral."}</p>
      <div className="space-y-2" data-testid="hitos-panel">
        {MINERAL_ORDER.map((key) => {
          const m = MINERALS[key];
          const prog = state.mineral_progress[key] || 0;
          const info = nextMilestoneInfo(prog);
          const cur = info.current;
          const nxt = info.next;
          const curColor = cur.border === "rainbow" ? "#FBBF24" : (cur.border === "transparent" ? "#9CA3AF" : cur.border);
          const nxtColor = nxt ? (nxt.border === "rainbow" ? "#FBBF24" : nxt.border) : "#9CA3AF";
          return (
            <div key={key} className="border border-white/10 p-2 space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <MineralIcon mineral={key} size={20} rarity={cur.id} />
                  <p className="font-mono text-[11px] uppercase tracking-wider text-amber-100">{tMineral(key)}</p>
                </div>
                <p className="font-mono text-[10px]" style={{ color: curColor }}>{tRarity(cur.id)}</p>
              </div>
              <div className="h-1.5 bg-white/10 overflow-hidden">
                <div
                  className="h-full transition-all"
                  style={{ width: `${info.pct}%`, background: `linear-gradient(90deg, ${curColor}, ${nxtColor})` }}
                />
              </div>
              <div className="flex justify-between font-mono text-[9.5px] text-white/50">
                <span>{fmtExact(prog)}</span>
                {nxt ? (
                  <span>{getLocale() === "es" ? "Sig" : "Next"}: <span style={{ color: nxtColor }}>{tRarity(nxt.id)}</span> @ {fmtExact(info.nextThr)}</span>
                ) : (
                  <span className="text-amber-300">{tr("common.maxtier")}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

// ---------------- WIKIA (lore: rarities + how to unlock) ----------------
function WikiaPanel() {
  const es = getLocale() === "es";
  return (
    <Panel title={tr("panel.wikia")}>
      <div className="space-y-3" data-testid="wikia-panel">
        <div>
          <p className="font-display text-amber-300 text-xs tracking-widest mb-1">{es ? "// NIVELES DE RAREZA" : "// RARITY TIERS"}</p>
          <p className="font-mono text-[10px] text-white/60 mb-2">
            {es
              ? "Cada mineral tiene su propio camino de hitos. Minar N unidades de un mineral desbloquea la siguiente rareza para ese mineral."
              : "Each mineral has its own milestone track. Mining N units of a mineral unlocks the next rarity tier for that mineral."}
          </p>
        </div>
        {RARITIES.map((r, i) => {
          if (i === 0) return null;
          const c = r.border === "rainbow" ? "#FBBF24" : r.border;
          return (
            <div key={r.id} className="border p-2 space-y-1" style={{ borderColor: `${c}55`, background: `${c}08` }}>
              <div className="flex justify-between items-center">
                <p className="font-display text-sm font-black" style={{ color: c }}>{tRarity(r.id)}</p>
                <span className="font-mono text-[10px] text-amber-100">×{fmt(r.mult)}</span>
              </div>
              <div className="ttip-divider" />
              <div className="font-mono text-[10px] space-y-0.5">
                <div className="flex justify-between"><span className="text-white/50">{es ? "Desbloqueo" : "Unlock at"}</span><span className="text-amber-100">{fmtExact(r.threshold)} {es ? "minados" : "mined"}</span></div>
                <div className="flex justify-between"><span className="text-white/50">{es ? "Prob. aparición" : "Spawn chance"}</span><span className="text-amber-100">{fmtPct(r.prob)}</span></div>
                <div className="flex justify-between"><span className="text-white/50">{es ? "Multiplicador" : "Yield mult"}</span><span className="text-amber-100">×{fmt(r.mult)}</span></div>
              </div>
            </div>
          );
        })}
        <div className="ttip-divider" />
        <div>
          <p className="font-display text-amber-300 text-xs tracking-widest mb-1">{es ? "// CÓMO FUNCIONA" : "// HOW IT WORKS"}</p>
          <ul className="font-mono text-[10px] text-white/60 list-disc pl-4 space-y-1">
            {es ? (
              <>
                <li>Los minerales más raros dan más unidades, más progreso a los hitos Y más XP — todo multiplicado por el nivel de rareza.</li>
                <li>Las rarezas se desbloquean por mineral, de forma independiente. Minar 100 carbones desbloquea Poco común para el carbón, pero no para el cobre.</li>
                <li>Definitivo (×1M) es la más difícil: 1 entre un millón tras desbloquearse con 1.000 millones minados.</li>
              </>
            ) : (
              <>
                <li>Higher-rarity minerals yield more units, more milestone progress, AND more player XP — all multiplied by the rarity tier.</li>
                <li>Rarities are unlocked per-mineral, independently. Mining 100 coal unlocks Uncommon coal, but not Uncommon copper.</li>
                <li>Ultimate (×1M) is the hardest tier: 1 in a million spawns once unlocked at 1 billion mined.</li>
              </>
            )}
          </ul>
        </div>
      </div>
    </Panel>
  );
}


// ---------------- RELICS (craftable permanent boosters) ----------------
function RelicsPanel({ state, onCraft, onTogglePin }) {
  return (
    <Panel title={tr("panel.relics")}>
      <p className="font-mono text-[10px] text-white/40 mb-3">{getLocale() === "es"
        ? "Forja artefactos a partir de minerales. Bonus pasivos permanentes. Fija uno para reservar el coste del siguiente nivel y evitar que se venda."
        : "Forge artefacts from minerals. Permanent passive bonuses. Pin one to reserve its next-level cost from selling."}</p>
      <div className="space-y-3" data-testid="relics-panel">
        {RELIC_KEYS.map((rid) => {
          const cfg = RELICS[rid];
          const lvl = state.relics?.[rid] || 0;
          const unlocked = lvl > 0;
          const maxed = lvl >= cfg.maxLevel;
          const nextLvl = lvl + 1;
          const cost = maxed ? null : cfg.cost(nextLvl);
          const canAfford = cost ? Object.entries(cost).every(([k, amt]) => (state.inventory[k] || 0) >= amt) : false;
          const curMult = Math.pow(cfg.effectPerLevel, lvl);
          const nextMult = Math.pow(cfg.effectPerLevel, nextLvl);
          const xpCurMult = 1 + (cfg.effectPerLevel * lvl);
          const xpNextMult = 1 + (cfg.effectPerLevel * nextLvl);
          const boostCurPct = cfg.effectPerLevel * lvl * 100;
          const boostNextPct = cfg.effectPerLevel * nextLvl * 100;
          const targetName = cfg.targetMineral ? tMineral(cfg.targetMineral) : null;
          const pinned = state.pinned_relic === rid;
          const otherPinned = state.pinned_relic && !pinned;
          return (
            <div key={rid} className={`relative border bg-black/40 p-3 space-y-2 ${pinned ? "border-amber-300/80 ring-1 ring-amber-300/40" : "border-amber-300/20"}`} data-testid={`relic-${rid}`}>
              {!maxed && (
                <button
                  onClick={() => onTogglePin(rid)}
                  disabled={otherPinned}
                  title={
                    pinned
                      ? (getLocale() === "es" ? "Fijada — los minerales del próximo nivel quedan reservados. Click para desfijar." : "Pinned — minerals needed for next level are reserved from selling. Click to unpin.")
                      : otherPinned
                        ? "Unpin the other relic first"
                        : (getLocale() === "es" ? "Fijar — reservar coste del siguiente nivel" : "Pin — reserve next-level cost from selling")
                  }
                  className={`absolute top-2 right-2 z-10 px-1.5 py-0.5 border font-mono text-[9px] leading-none tracking-widest transition-colors ${
                    pinned
                      ? "border-amber-300 bg-amber-300 text-black"
                      : otherPinned
                        ? "border-white/10 text-white/20 bg-black/40"
                        : "border-amber-300/40 text-amber-200 bg-black/60 hover:bg-amber-300 hover:text-black"
                  }`}
                  data-testid={`pin-${rid}`}
                >
                  {pinned ? `📌 ${tr("relics.pinned")}` : `📌 ${tr("relics.pin")}`}
                </button>
              )}
              <div className="flex gap-3 items-start">
                <div className="shrink-0 w-20 h-20 flex items-center justify-center border border-amber-300/20 bg-black/50">
                  <RelicArt relicId={rid} locked={!unlocked} size={72} />
                </div>
                <div className="flex-1 min-w-0 space-y-0.5 pr-14">
                  <p className="font-display font-black text-amber-200 text-sm tracking-wide leading-tight">{tCfg("relics", rid, "name", cfg.name)}</p>
                  <p className="font-mono text-[10px] text-amber-300">{unlocked ? `${tr("common.lv")} ${lvl}/${cfg.maxLevel}` : tr("common.locked")}</p>
                  <p className="font-mono text-[9.5px] text-white/55 leading-snug">{tCfg("relics", rid, "desc", cfg.desc)}</p>
                  {unlocked && cfg.kind === "sell" && (
                    <p className="font-mono text-[10px] text-white/70">{targetName} {getLocale() === "es" ? "venta" : "sell"} ×{curMult.toFixed(2).replace(/\.?0+$/, "")}</p>
                  )}
                  {unlocked && cfg.kind === "xp" && (
                    <p className="font-mono text-[10px] text-white/70">{getLocale() === "es" ? "Ganancia XP" : "XP gain"} ×{xpCurMult.toFixed(2).replace(/\.?0+$/, "")}</p>
                  )}
                  {unlocked && cfg.kind === "spawn_boost" && (
                    <p className="font-mono text-[10px] text-white/70">{getLocale() === "es" ? `Aparición +${boostCurPct.toFixed(0)}% durante 1s en metales pesados` : `Spawn +${boostCurPct.toFixed(0)}% for 1s on heavy metals`}</p>
                  )}
                </div>
              </div>
              {!maxed && (
                <>
                  <div className="border-t border-amber-300/10 pt-2 space-y-1">
                    <p className="font-mono text-[9.5px] text-amber-300/70 tracking-widest">
                      {unlocked ? `→ ${tr("common.lv")} ${nextLvl}` : `→ ${getLocale() === "es" ? "DESBLOQUEAR" : "UNLOCK"} (${tr("common.lv")} 1)`} · {cfg.kind === "xp"
                        ? `XP ×${xpNextMult.toFixed(2).replace(/\.?0+$/, "")}`
                        : cfg.kind === "spawn_boost"
                          ? (getLocale() === "es" ? `Aparición +${boostNextPct.toFixed(0)}% / 1s` : `Spawn +${boostNextPct.toFixed(0)}% / 1s`)
                          : `${targetName} ×${nextMult.toFixed(2).replace(/\.?0+$/, "")}`
                      }
                    </p>
                    <div className="grid grid-cols-2 gap-1">
                      {Object.entries(cost).map(([k, amt]) => {
                        const has = state.inventory[k] || 0;
                        const ok = has >= amt;
                        return (
                          <div key={k} className={`flex items-center gap-1.5 px-1.5 py-1 border ${ok ? "border-emerald-400/40" : "border-rose-400/40"}`}>
                            <MineralIcon mineral={k} size={14} />
                            <span className={`font-mono text-[10px] ${ok ? "text-emerald-200" : "text-rose-200"}`}>{fmt(amt)}</span>
                            <span className="font-mono text-[9px] text-white/40 ml-auto">/{fmt(has)}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <button
                    onClick={() => onCraft(rid)}
                    disabled={!canAfford}
                    className="w-full py-1.5 border border-amber-300/60 bg-amber-300/15 hover:bg-amber-300 hover:text-black disabled:opacity-30 disabled:hover:bg-amber-300/15 disabled:hover:text-white font-mono text-[10px] tracking-widest"
                    data-testid={`craft-${rid}`}
                  >
                    {unlocked ? tr("relics.upgrade") : tr("relics.forge")}
                  </button>
                </>
              )}
              {maxed && (
                <p className="text-center font-display text-xs text-amber-300 tracking-widest">{tr("common.maxed")}</p>
              )}
            </div>
          );
        })}
      </div>
    </Panel>
  );
}


// ---------------- INVENTORY PANEL (extracted; same content as the legacy left aside) ----------------
function InventoryPanel({ state, onPickMineral }) {
  const sFortune = SHOP_UPGRADES.fortune.multiplier(state.upgrades.fortune || 0);
  const probs = computeProbs(state.level, sFortune);
  return (
    <Panel title={tr("panel.inventory")}>
      <div className="space-y-1.5" data-testid="inventory-panel">
        {MINERAL_ORDER.map((key) => {
          const m = MINERALS[key];
          const unlocked = state.level >= m.minLevel;
          const count = state.inventory[key] || 0;
          const prog = state.mineral_progress[key] || 0;
          const milestone = unlockedMilestones(prog);
          const prob = probs[key] || 0;
          const milestoneColor = milestone > 0 ? (RARITIES[milestone].border === "rainbow" ? "#FBBF24" : RARITIES[milestone].border) : null;
          return (
            <div
              key={key}
              onClick={unlocked ? () => onPickMineral([
                [getLocale() === "es" ? "XP por unidad" : "XP per unit", `+${m.xp}`],
                [getLocale() === "es" ? "Valor en oro" : "Gold value", `${m.sell}`],
                [getLocale() === "es" ? "Probabilidad de aparición" : "Spawn chance", fmtPct(prob)],
                [getLocale() === "es" ? "En inventario" : "Owned", fmtExact(count)],
                [getLocale() === "es" ? "Total minado" : "Total mined", fmtExact(prog)],
                ...(milestone > 0 ? [[getLocale() === "es" ? "Rareza actual" : "Current tier", `★${milestone} ${tRarity(RARITIES[milestone].id)}`, milestoneColor]] : []),
              ], tMineral(key)) : undefined}
              className={`flex items-center justify-between gap-2 px-2 py-1.5 border w-full ${
                unlocked ? "border-white/5 hover:border-amber-300/30 cursor-pointer" : "border-white/5 opacity-30"
              } transition-colors`}
              data-testid={`inv-row-${key}`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <MineralIcon mineral={key} size={20} rarity={milestone > 0 ? RARITIES[milestone].id : "common"} />
                <div className="min-w-0">
                  <p className="font-mono text-[11px] uppercase tracking-wider truncate">{tMineral(key)}</p>
                  {milestone > 0 && (
                    <p className="font-mono text-[9px]" style={{ color: milestoneColor }}>
                      ★{milestone} {tRarity(RARITIES[milestone].id)}
                    </p>
                  )}
                </div>
              </div>
              <span className="font-mono text-xs font-bold" data-testid={`inv-${key}`}>{fmt(count)}</span>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

// ---------------- SKILLS PANEL (view + upgrade with gems) ----------------
function SkillsPanel({ state, onBuy }) {
  return (
    <Panel title={tr("panel.skills")}>
      <p className="font-mono text-[10px] text-white/40 mb-2">
        {tr("skills.hint").replace(/<[^>]+>/g, "")}
      </p>
      <div className="grid grid-cols-1 gap-2" data-testid="skills-panel">
        {SKILL_KEYS.map((sid) => {
          const cfg = SKILLS[sid];
          const lvl = state.skills?.[sid] || 0;
          const maxed = lvl >= cfg.maxLevel;
          const cost = maxed ? 0 : (lvl === 0 ? cfg.unlockCost : cfg.nextLevelCost(lvl));
          const isEpic = cfg.kind === "epic";
          const borderCls = isEpic ? "border-fuchsia-400/60" : "border-cyan-400/60";
          const accentCls = isEpic ? "text-fuchsia-200" : "text-cyan-200";
          // Effect display
          let nowEff = "—", nextEff = "—";
          if (sid === "hitomania" || sid === "prisa_minera") {
            nowEff = `+${Math.round(cfg.effectAt(lvl) * 100)}%`;
            nextEff = maxed ? "—" : `+${Math.round(cfg.effectAt(lvl + 1) * 100)}%`;
          } else if (sid === "super_value") {
            nowEff = lvl > 0 ? `×${cfg.effectAt(lvl)}` : "—";
            nextEff = maxed ? "—" : `×${cfg.effectAt(lvl + 1)}`;
          }
          const durSec = Math.round(cfg.duration / 1000);
          const cdMin = (cfg.cooldown / 60000).toFixed(1).replace(/\.0$/, "");
          const es = getLocale() === "es";
          return (
            <div key={sid} className={`border-2 ${borderCls} bg-black/40 p-2 space-y-1`} data-testid={`skill-${sid}`}>
              <div className="flex items-center justify-between">
                <p className={`font-display text-[12px] font-black tracking-wide ${accentCls}`}>{tCfg("skills", sid, "name", cfg.name)}{isEpic && " ★"}</p>
                <p className="font-mono text-[9.5px] text-amber-300">{tr("common.lv")} {lvl}/{cfg.maxLevel}</p>
              </div>
              <p className="font-mono text-[9px] text-white/55 leading-snug">{tCfg("skills", sid, "desc", cfg.desc)}</p>
              <div className="flex justify-between font-mono text-[9px] text-white/45">
                <span>{es ? "Ahora" : "Now"} <span className={accentCls}>{nowEff}</span></span>
                <span>{es ? "Siguiente" : "Next"} <span className={accentCls}>{nextEff}</span></span>
              </div>
              <div className="flex justify-between font-mono text-[8.5px] text-white/35">
                <span>{es ? "Dur" : "Dur"}: {durSec}s</span>
                <span>{es ? "Recarga" : "CD"}: {cdMin}m</span>
              </div>
              <button
                onClick={() => onBuy(sid)}
                disabled={maxed || (state.gems || 0) < cost}
                className={`w-full py-1 border ${borderCls} bg-black/40 hover:bg-cyan-300/20 disabled:opacity-30 font-mono text-[9.5px] tracking-widest ${accentCls}`}
                data-testid={`skill-${sid}-buy`}
              >
                {maxed ? tr("common.maxed") : lvl === 0 ? `${getLocale() === "es" ? "DESBLOQUEAR" : "UNLOCK"} • ${cost} ♦` : `${tr("common.lv")} ${lvl + 1} • ${cost} ♦`}
              </button>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

// ---------------- SKILLS ACTION BAR (3 quick-action buttons above mini-inventory) ----------------
function SkillsActionBar({ state, onActivate, timers }) {
  const now = Date.now();
  return (
    <div
      className="shrink-0 border-b border-amber-300/15 bg-black/55 px-1.5 py-1 flex items-center gap-1.5"
      data-testid="skills-action-bar"
    >
      {SKILL_KEYS.map((sid) => {
        const cfg = SKILLS[sid];
        const lvl = state.skills?.[sid] || 0;
        const t = timers[sid];
        const isEpic = cfg.kind === "epic";
        const borderCls = isEpic ? "border-fuchsia-400" : "border-cyan-400";
        const accentCls = isEpic ? "text-fuchsia-200" : "text-cyan-200";
        const bgActive = isEpic ? "bg-fuchsia-400/30" : "bg-cyan-400/30";
        const bgCd     = "bg-rose-400/15";
        const isActive = lvl > 0 && now < t.activeUntil;
        const isCd     = lvl > 0 && !isActive && now < t.readyAt;
        const totalDur = cfg.duration;
        const totalCd  = cfg.cooldown;
        const activePct = isActive ? Math.max(0, (t.activeUntil - now) / totalDur) * 100 : 0;
        const cdPct     = isCd     ? Math.max(0, (t.readyAt - now) / totalCd) * 100 : 0;
        const secsLeft = isActive ? Math.ceil((t.activeUntil - now) / 1000) : isCd ? Math.ceil((t.readyAt - now) / 1000) : 0;
        const fmtTime = (s) => s >= 60 ? `${Math.floor(s/60)}m${s%60 ? (s%60)+"s" : ""}` : `${s}s`;
        return (
          <button
            key={sid}
            onClick={() => onActivate(sid)}
            disabled={lvl === 0 || isActive || isCd}
            className={`flex-1 relative overflow-hidden border-2 ${borderCls} ${isActive ? bgActive : isCd ? bgCd : "bg-black/40"} px-1 py-0.5 disabled:opacity-50`}
            data-testid={`skill-act-${sid}`}
          >
            {/* Fill bar (active = drains accent, cd = drains rose) */}
            {(isActive || isCd) && (
              <div
                className={`absolute inset-y-0 left-0 ${isActive ? bgActive : "bg-rose-400/30"}`}
                style={{ width: `${isActive ? activePct : cdPct}%` }}
              />
            )}
            <div className="relative flex flex-col items-center leading-none">
              <span className={`font-mono text-[9px] font-black tracking-wider ${accentCls}`}>
                {tCfg("skills", sid, "name", cfg.name).split(" ")[0].toUpperCase()}{isEpic ? "★" : ""}
              </span>
              <span className="font-mono text-[8px] text-white/60 mt-0.5">
                {lvl === 0 ? tr("common.locked") : isActive ? `${fmtTime(secsLeft)}` : isCd ? `CD ${fmtTime(secsLeft)}` : `${tr("common.lv")} ${lvl} • ${tr("skills.ready")}`}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}


// ---------------- GEM MARK (SVG shown on grid cells that hold a free gem) ----------------
function GemMark({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className="gem-pulse">
      <defs>
        <radialGradient id="gm-core" cx="50%" cy="40%" r="60%">
          <stop offset="0%"   stopColor="#ECFEFF" />
          <stop offset="50%"  stopColor="#22D3EE" />
          <stop offset="100%" stopColor="#0E7490" />
        </radialGradient>
        <radialGradient id="gm-glow" cx="50%" cy="50%" r="60%">
          <stop offset="0%"   stopColor="rgba(34,211,238,0.55)" />
          <stop offset="100%" stopColor="rgba(34,211,238,0)" />
        </radialGradient>
      </defs>
      <circle cx="16" cy="16" r="14" fill="url(#gm-glow)" />
      <polygon
        points="16,3 26,11 22,27 10,27 6,11"
        fill="url(#gm-core)"
        stroke="#155E75"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <polygon points="16,3 26,11 22,15 10,15 6,11" fill="rgba(255,255,255,0.35)" />
      <polygon points="13,15 19,15 18,22 14,22" fill="rgba(255,255,255,0.18)" />
      <circle cx="13" cy="9" r="1" fill="rgba(255,255,255,0.9)" />
    </svg>
  );
}


// ---------------- GEM STORE PANEL (Google Play Billing v8) ----------------
function GemStorePanel() {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);   // [{id, gems, label, price?}]
  const [busy, setBusy] = useState(null);
  const [billingReady, setBillingReady] = useState(false);
  const native = playBilling.isPlayBillingAvailable();

  // Load server-side catalog (gem amounts + ids), then enrich with localized Play prices when native.
  useEffect(() => {
    let alive = true;
    api.get("/payments/products").then(async ({ data }) => {
      if (!alive) return;
      if (native) {
        try {
          await playBilling.connect();
          setBillingReady(true);
          const r = await playBilling.queryProducts(data.map((p) => p.id));
          const priceByProduct = {};
          (r.products || []).forEach((pp) => { priceByProduct[pp.productId] = pp.price; });
          setProducts(data.map((p) => ({ ...p, price: priceByProduct[p.id] })));
        } catch (e) {
          setProducts(data);
        }
      } else {
        setProducts(data);
      }
    }).catch(() => {});
    return () => { alive = false; };
  }, [native]);

  // Listen for purchases coming from Play Store, verify with backend, then acknowledge.
  useEffect(() => {
    if (!native) return undefined;
    const removeOk = playBilling.onPurchase(async (evt) => {
      try {
        const { data } = await api.post("/payments/play/verify", {
          product_id: evt.productId,
          purchase_token: evt.purchaseToken,
        });
        toast.success(tr("store.purchase_ok", { n: data.gems_credited }));
        // Acknowledge to Google Play so the user isn't refunded after 3 days.
        await playBilling.acknowledge(evt.purchaseToken);
        // Apply gem credit to Firestore (source of truth) and broadcast new state.
        try {
          if (user?.uid && !data.already_credited && data.gems_credited) {
            const cur = await fetchUserState(user.uid);
            const newGems = (cur?.gems || 0) + (data.gems_credited || 0);
            await updateUserState(user.uid, { gems: newGems });
            window.dispatchEvent(new CustomEvent("minadiction:gem-credited", { detail: { ...cur, gems: newGems } }));
          }
        } catch (_) {}
      } catch (e) {
        toast.error(getLocale() === "es" ? "Verificación fallida" : "Verification failed");
      } finally {
        setBusy(null);
      }
    });
    const removeErr = playBilling.onPurchaseError((evt) => {
      if (evt.responseCode !== 1 /* USER_CANCELED */) toast.error(getLocale() === "es" ? "Error de Play Store" : "Play Store error");
      setBusy(null);
    });
    return () => { try { removeOk(); removeErr(); } catch (_) {} };
  }, [native]);

  const buy = async (productId) => {
    if (!native) {
      toast.error(tr("store.web_only"));
      return;
    }
    if (!billingReady) { toast.error(getLocale() === "es" ? "Servicio de facturación no disponible" : "Billing service not ready"); return; }
    setBusy(productId);
    const r = await playBilling.purchase(productId);
    if (!r.launched) {
      toast.error(getLocale() === "es" ? "No se pudo iniciar la compra" : "Could not start purchase");
      setBusy(null);
    }
  };

  return (
    <Panel title={tr("panel.gem_store")}>
      <p className="font-mono text-[10px] text-white/40 mb-2">
        {native ? tr("store.hint_native") : tr("store.hint_web")}
      </p>
      <div className="grid grid-cols-2 gap-1.5" data-testid="gem-store-panel">
        {products.map((p) => (
          <div key={p.id} className="border-2 border-cyan-400/50 bg-black/40 p-1.5 space-y-1" data-testid={`pack-${p.id}`}>
            <div className="flex items-center justify-between">
              <p className="font-display text-[10.5px] font-black text-cyan-200 tracking-wide truncate">{tCfg("packs", p.id, "name", p.label)}</p>
              <span className="text-cyan-300 text-sm">♦</span>
            </div>
            <p className="font-display text-base font-black text-cyan-100 leading-none">{p.gems.toLocaleString()}</p>
            <p className="font-mono text-[9px] text-white/40">{tr("store.gems_label")}</p>
            <button
              onClick={() => buy(p.id)}
              disabled={busy !== null || !native}
              className="w-full py-1 border border-cyan-400 bg-cyan-400/15 hover:bg-cyan-400 hover:text-black disabled:opacity-30 font-mono text-[10px] tracking-widest text-cyan-100"
              data-testid={`buy-${p.id}`}
            >
              {busy === p.id ? "..." : native ? (p.price || tr("shop.buy")) : (getLocale() === "es" ? "SOLO ANDROID" : "ANDROID ONLY")}
            </button>
          </div>
        ))}
      </div>
      <p className="font-mono text-[8px] text-white/30 mt-2 leading-snug">
        {tr("store.footer")}
      </p>
    </Panel>
  );
}


// ---------------- SETTINGS PANEL (audio + language) ----------------
function SettingsPanel({ saveNow, logout }) {
  useLocale(); // re-render on locale change
  const [vol, setVol] = useState(getSfxVolume());
  const [muted, setMutedState] = useState(getMuted());
  const [musicOn, setMusicOnState] = useState(isMusicEnabled());
  const [musicVol, setMusicVolState] = useState(getMusicVolume());
  const [exiting, setExiting] = useState(false);
  const onVol = (e) => { const v = parseFloat(e.target.value); setVol(v); setSfxVolume(v); };
  const onMute = () => { const m = !muted; setMutedState(m); setMuted(m); };
  const onMusicToggle = () => { const m = !musicOn; setMusicOnState(m); setMusicEnabled(m); };
  const onMusicVol = (e) => { const v = parseFloat(e.target.value); setMusicVolState(v); setMusicVolume(v); };
  const onLang = (loc) => setLocale(loc);
  const locale = getLocale();

  // Save → confirm → logout. On native Capacitor we additionally close the app.
  const onExit = async () => {
    if (exiting) return;
    if (!window.confirm(tr("settings.exit_confirm"))) return;
    setExiting(true);
    toast.message(tr("settings.exit_saving"));
    try { await saveNow?.(); } catch (_) {}
    toast.success(tr("settings.exit_saved"));
    try {
      const { Capacitor } = await import("@capacitor/core");
      if (Capacitor?.isNativePlatform?.()) {
        const { App } = await import("@capacitor/app");
        // give the toast a beat to render, then close the app entirely
        setTimeout(() => { App.exitApp().catch(() => {}); }, 400);
        return;
      }
    } catch (_) { /* not under Capacitor → fall through to logout */ }
    setTimeout(() => { try { logout?.(); } catch (_) {} }, 400);
  };
  return (
    <Panel title={tr("settings.title")}>
      {/* AUDIO */}
      <p className="font-mono text-[10px] tracking-widest text-amber-200/70 mb-2">{tr("settings.audio")}</p>
      <div className="space-y-2 border border-amber-300/15 bg-black/30 p-2 mb-3">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] text-white/70">{tr("settings.volume_sfx")}</span>
          <span className="font-mono text-[10px] text-amber-300 w-8 text-right">{Math.round(vol * 100)}%</span>
        </div>
        <input
          type="range" min="0" max="1" step="0.05" value={vol} onChange={onVol}
          className="w-full accent-amber-400"
          disabled={muted}
          data-testid="settings-sfx-volume"
        />
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={muted} onChange={onMute} data-testid="settings-mute" />
          <span className="font-mono text-[10px] text-white/70">{tr("settings.mute")}</span>
        </label>
      </div>
      {/* MUSIC */}
      <p className="font-mono text-[10px] tracking-widest text-amber-200/70 mb-2">{tr("settings.music")}</p>
      <div className="space-y-2 border border-amber-300/15 bg-black/30 p-2 mb-3">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={musicOn} onChange={onMusicToggle} data-testid="settings-music-on" />
          <span className="font-mono text-[10px] text-white/70">{tr("settings.music_on")}</span>
        </label>
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] text-white/70">{tr("settings.music_volume")}</span>
          <span className="font-mono text-[10px] text-amber-300 w-8 text-right">{Math.round(musicVol * 100)}%</span>
        </div>
        <input
          type="range" min="0" max="1" step="0.05" value={musicVol} onChange={onMusicVol}
          className="w-full accent-amber-400"
          disabled={!musicOn}
          data-testid="settings-music-volume"
        />
      </div>
      {/* LANGUAGE */}
      <p className="font-mono text-[10px] tracking-widest text-amber-200/70 mb-2">{tr("settings.language")}</p>
      <div className="grid grid-cols-2 gap-1.5" data-testid="settings-language">
        {[
          { id: "es", label: tr("settings.lang_es") },
          { id: "en", label: tr("settings.lang_en") },
        ].map((opt) => (
          <button
            key={opt.id}
            onClick={() => onLang(opt.id)}
            className={`py-1.5 border font-mono text-[10px] tracking-widest ${
              locale === opt.id
                ? "border-amber-300 bg-amber-300 text-black"
                : "border-amber-300/20 bg-black/40 text-amber-100/80 hover:border-amber-300/50"
            }`}
            data-testid={`settings-lang-${opt.id}`}
          >
            {opt.label}
          </button>
        ))}
      </div>
      {/* LEGAL */}
      <p className="font-mono text-[10px] tracking-widest text-amber-200/70 mt-3 mb-2">{tr("settings.legal")}</p>
      <a
        href="/privacy"
        target="_blank"
        rel="noreferrer"
        className="block py-1.5 border border-amber-300/20 bg-black/40 text-amber-100/80 hover:border-amber-300/50 font-mono text-[10px] tracking-widest text-center"
        data-testid="settings-privacy-link"
      >
        {locale === "es" ? "POLÍTICA DE PRIVACIDAD" : "PRIVACY POLICY"} ↗
      </a>
      {/* GDPR / UMP consent re-open (Google requires this option to remain accessible) */}
      <button
        onClick={async () => {
          try {
            const { resetConsentForTesting, ensureConsent } = await import("../lib/admob");
            await resetConsentForTesting();
            await ensureConsent();
            toast.success(locale === "es" ? "Preferencia actualizada" : "Preference updated");
          } catch (_) {
            toast.message(locale === "es" ? "Sólo disponible en Android" : "Android only");
          }
        }}
        className="block w-full mt-1.5 py-1.5 border border-amber-300/20 bg-black/40 text-amber-100/80 hover:border-amber-300/50 font-mono text-[10px] tracking-widest text-center"
        data-testid="settings-consent-btn"
      >
        {locale === "es" ? "GESTIONAR CONSENTIMIENTO DE ANUNCIOS" : "MANAGE AD CONSENT"}
      </button>
      {/* EXIT */}
      <button
        onClick={onExit}
        disabled={exiting}
        className="w-full mt-3 py-2.5 border-2 border-red-400/60 bg-red-500/15 hover:bg-red-500/30 hover:border-red-300 text-red-100 font-display font-black text-[11px] tracking-[0.25em] uppercase disabled:opacity-50 transition-colors"
        data-testid="settings-exit-btn"
      >
        {exiting ? tr("settings.exit_saving") : `⤴ ${tr("settings.exit")}`}
      </button>
      <p className="font-mono text-[9.5px] text-white/45 mt-1.5 text-center">{tr("settings.exit_hint")}</p>
    </Panel>
  );
}

// ---------------- AD GEM BUTTON (visible from main HUD; 10m cooldown, daily cap) ----------------
function AdGemButton({ level, onCredited }) {
  useLocale();
  const [ready, setReady] = useState(true);
  const [secs, setSecs] = useState(0);
  const [busy, setBusy] = useState(false);
  const [reward, setReward] = useState(5);            // dynamic — scales with level (lv7+)
  const [adsLeft, setAdsLeft] = useState(20);
  const [adsMax, setAdsMax] = useState(20);

  const refresh = async () => {
    try {
      const { data } = await api.get("/ads/reward/status", { params: { level: level || 1 } });
      setReady(!!data.ready);
      setSecs(data.seconds_left || 0);
      setReward(data.next_reward_gems || 5);
      setAdsLeft(data.ads_left_today != null ? data.ads_left_today : 20);
      setAdsMax(data.ads_max_per_day || 20);
    } catch (_) {}
  };

  useEffect(() => {
    refresh();
    const id = setInterval(() => {
      setSecs((s) => {
        if (s <= 1) { setReady(true); return 0; }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level]);

  const watch = async () => {
    if (!ready || busy || adsLeft <= 0) return;
    setBusy(true);
    const r = await admob.showRewarded();
    if (!r.rewarded) {
      toast.error(tr("ads.error"));
      setBusy(false);
      return;
    }
    try {
      const { data } = await api.post("/ads/reward/claim", null, { params: { level: level || 1 } });
      toast.success(tr("ads.reward_credited"), { description: `+${data.gems_credited} ♦` });
      setReady(false);
      setSecs(10 * 60);
      setAdsLeft(data.ads_left_today != null ? data.ads_left_today : Math.max(0, adsLeft - 1));
      onCredited && onCredited(data.gems_credited || 0);
    } catch (e) {
      toast.error(tr("ads.error"));
    } finally {
      setBusy(false);
    }
  };

  const noAdsLeft = adsLeft <= 0;
  const disabled = !ready || busy || noAdsLeft;
  const label = busy ? "..."
              : noAdsLeft ? `0/${adsMax}`
              : !ready    ? `${Math.floor(secs/60)}:${String(secs%60).padStart(2,"0")}`
              : `▶ +${reward} ♦`;
  const title = noAdsLeft
    ? (getLocale() === "es" ? `Límite diario (${adsMax} anuncios) alcanzado` : `Daily limit (${adsMax} ads) reached`)
    : ready ? tr("ads.watch_for_gems")
            : tr("ads.cooldown", { m: Math.floor(secs/60), s: secs%60 });
  return (
    <button
      onClick={watch}
      disabled={disabled}
      title={title}
      className={`px-1 py-0.5 border font-mono text-[8px] tracking-widest leading-none shrink-0 ${
        disabled
          ? "border-white/15 bg-black/40 text-white/40"
          : "border-emerald-400/60 bg-emerald-400/10 text-emerald-200 hover:bg-emerald-400 hover:text-black"
      }`}
      data-testid="ad-gem-btn"
    >
      {label}
    </button>
  );
}

