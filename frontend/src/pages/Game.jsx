import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { api } from "../lib/api";
import { MINERALS, UPGRADES, ACHIEVEMENTS, LEVEL_THRESHOLDS, MAX_LEVEL, pickMineral, xpForNext } from "../lib/gameConfig";
import { playMine, playLevelUp } from "../lib/audio";
import { MineralIcon } from "../components/MineralIcon";
import { SparkLayer, makeSpark } from "../components/Sparks";
import { toast } from "sonner";

const GRID_SIZE = 20;
const TOTAL_CELLS = GRID_SIZE * GRID_SIZE;

function emptyGrid() {
  return new Array(TOTAL_CELLS).fill(null); // each cell: null or { mineral }
}

export default function Game() {
  const { user, logout, loading } = useAuth();
  const [state, setState] = useState(null); // server-synced game state
  const [grid, setGrid] = useState(emptyGrid);
  const [sparks, setSparks] = useState([]);
  const [levelUpFlash, setLevelUpFlash] = useState(null);
  const [tab, setTab] = useState("shop");
  const stateRef = useRef(state);
  const lastSaveRef = useRef(0);
  stateRef.current = state;

  // Load state on mount
  useEffect(() => {
    if (!user) return;
    api.get("/game/state").then(({ data }) => {
      setState({
        level: data.level,
        xp: data.xp,
        coins: data.coins,
        inventory: data.inventory,
        upgrades: data.upgrades,
        stats: data.stats,
        achievements: data.achievements || [],
      });
    });
  }, [user]);

  // Save state (debounced via interval)
  const saveState = useCallback(async (s) => {
    if (!s) return;
    try { await api.put("/game/state", s); } catch (e) {}
  }, []);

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

  // Save on page unload
  useEffect(() => {
    const handler = () => {
      const s = stateRef.current;
      if (!s) return;
      const token = localStorage.getItem("mining_token");
      const url = `${process.env.REACT_APP_BACKEND_URL}/api/game/state`;
      try {
        fetch(url, {
          method: "PUT",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify(s),
          keepalive: true,
        });
      } catch (e) {}
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);

  // Spawn loop
  const spawnInterval = useMemo(() => {
    if (!state) return 1000;
    return UPGRADES.haste.effect(state.upgrades.haste || 0);
  }, [state]);

  const fortuneMult = useMemo(() => {
    if (!state) return 1;
    return UPGRADES.fortune.effect(state.upgrades.fortune || 0);
  }, [state]);

  useEffect(() => {
    if (!state) return;
    const id = setInterval(() => {
      setGrid((g) => {
        // find empty cells
        const empties = [];
        for (let i = 0; i < g.length; i++) if (!g[i]) empties.push(i);
        if (empties.length === 0) return g;
        const idx = empties[Math.floor(Math.random() * empties.length)];
        const mineral = pickMineral(stateRef.current.level, fortuneMult);
        const ng = g.slice();
        ng[idx] = { mineral, spawnedAt: Date.now() };
        return ng;
      });
    }, spawnInterval);
    return () => clearInterval(id);
  }, [state, spawnInterval, fortuneMult]);

  // Mine handler
  const onMine = (idx, evt) => {
    // Capture DOM coords synchronously before any setState (React nullifies currentTarget after handler)
    const rect = evt.currentTarget.getBoundingClientRect();
    const sparkX = rect.left + rect.width / 2;
    const sparkY = rect.top + rect.height / 2;
    setGrid((g) => {
      const cell = g[idx];
      if (!cell) return g;
      const mineralKey = cell.mineral;
      const mineral = MINERALS[mineralKey];
      const ng = g.slice();
      ng[idx] = null;

      // Sound + spark
      playMine(mineralKey);
      setSparks((s) => [...s, makeSpark(sparkX, sparkY, mineral.color)]);

      // Update state
      setState((prev) => {
        if (!prev) return prev;
        const mult = UPGRADES.pickaxe.effect(prev.upgrades.pickaxe || 0);
        const gained = Math.floor(mineral.xp * mult);
        const newInv = { ...prev.inventory, [mineralKey]: (prev.inventory[mineralKey] || 0) + 1 };
        const newStats = {
          ...prev.stats,
          total_mined: prev.stats.total_mined + 1,
          total_xp_earned: prev.stats.total_xp_earned + gained,
        };
        let newLevel = prev.level;
        let newXp = prev.xp + gained;
        while (newLevel < MAX_LEVEL && newXp >= LEVEL_THRESHOLDS[newLevel + 1]) {
          newLevel += 1;
          const unlocked = Object.entries(MINERALS).find(([, m]) => m.minLevel === newLevel);
          setLevelUpFlash({ level: newLevel, mineral: unlocked ? unlocked[0] : null });
          setTimeout(() => setLevelUpFlash(null), 2200);
          playLevelUp();
        }
        const next = {
          ...prev,
          xp: newXp,
          level: newLevel,
          inventory: newInv,
          stats: newStats,
        };
        // achievements
        const earned = ACHIEVEMENTS.filter((a) => !next.achievements.includes(a.id) && a.check(next));
        if (earned.length) {
          earned.forEach((a) => toast.success(`Achievement: ${a.name}`, { description: a.desc }));
          next.achievements = [...next.achievements, ...earned.map((a) => a.id)];
        }
        return next;
      });
      return ng;
    });
  };

  const sellAll = (key) => {
    setState((prev) => {
      const count = prev.inventory[key] || 0;
      if (count <= 0) return prev;
      const earned = count * MINERALS[key].sell;
      toast.success(`Sold ${count} × ${MINERALS[key].name}`, { description: `+${earned} coins` });
      return {
        ...prev,
        coins: prev.coins + earned,
        inventory: { ...prev.inventory, [key]: 0 },
        stats: { ...prev.stats, total_coins_earned: prev.stats.total_coins_earned + earned },
      };
    });
  };

  const buyUpgrade = (key) => {
    setState((prev) => {
      const lvl = prev.upgrades[key] || 0;
      const cfg = UPGRADES[key];
      if (lvl >= cfg.maxLevel) return prev;
      const cost = cfg.cost(lvl);
      if (prev.coins < cost) {
        toast.error("Not enough coins");
        return prev;
      }
      toast.success(`Upgraded ${cfg.name} → Lv ${lvl + 1}`);
      return {
        ...prev,
        coins: prev.coins - cost,
        upgrades: { ...prev.upgrades, [key]: lvl + 1 },
      };
    });
  };

  if (loading) return <div className="min-h-screen bg-black flex items-center justify-center text-white font-mono">Loading…</div>;
  if (user === false) return <Navigate to="/login" replace />;
  if (!state) return <div className="min-h-screen bg-black flex items-center justify-center text-white font-mono">Synchronizing mine…</div>;

  const xpReqCur = LEVEL_THRESHOLDS[state.level];
  const xpReqNext = xpForNext(state.level);
  const xpPct = state.level >= MAX_LEVEL ? 100 : Math.min(100, ((state.xp - xpReqCur) / (xpReqNext - xpReqCur)) * 100);

  return (
    <div className="min-h-screen game-bg text-white font-body relative">
      <SparkLayer sparks={sparks} onDone={(id) => setSparks((s) => s.filter((x) => x.id !== id))} />

      {levelUpFlash && (
        <div className="fixed inset-0 z-40 flex items-center justify-center pointer-events-none">
          <div className="absolute inset-0 bg-cyan-400/10 animate-pulse" />
          <div className="relative text-center level-up-anim">
            <p className="text-cyan-400 font-mono tracking-[0.4em] text-sm">// LEVEL UP</p>
            <h2 className="font-display text-7xl font-black text-white mt-2">LV {levelUpFlash.level}</h2>
            {levelUpFlash.mineral && (
              <p className="font-mono text-white/80 mt-2 uppercase tracking-widest">
                Unlocked: {MINERALS[levelUpFlash.mineral].name}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Header */}
      <header className="border-b border-white/10 backdrop-blur-md bg-black/40">
        <div className="max-w-[1600px] mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 border border-cyan-400/60 flex items-center justify-center">
              <span className="font-display font-black text-cyan-400">◆</span>
            </div>
            <div>
              <h1 className="font-display text-xl font-black tracking-wide">DEEPCORE</h1>
              <p className="font-mono text-[10px] tracking-[0.3em] text-white/40">UNDERGROUND PROTOCOL</p>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-right font-mono text-xs">
              <p className="text-white/40 tracking-widest">OPERATOR</p>
              <p className="text-white">{user.username}</p>
            </div>
            <button
              onClick={logout}
              className="px-3 py-1.5 border border-white/20 hover:border-cyan-400 hover:text-cyan-400 font-mono text-xs uppercase tracking-widest transition-colors"
              data-testid="logout-btn"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Body */}
      <div className="max-w-[1600px] mx-auto px-6 py-6 grid grid-cols-1 lg:grid-cols-[300px_1fr_320px] gap-6">
        {/* LEFT */}
        <aside className="space-y-4">
          <Panel title="OPERATOR">
            <div className="space-y-3">
              <div className="flex items-end justify-between">
                <div>
                  <p className="font-mono text-xs text-white/40 tracking-widest">LEVEL</p>
                  <p className="font-display text-5xl font-black text-cyan-400" data-testid="hud-level">{state.level}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-xs text-white/40 tracking-widest">COINS</p>
                  <p className="font-display text-2xl font-bold" data-testid="hud-coins">{state.coins.toLocaleString()}</p>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[10px] font-mono text-white/50 tracking-widest mb-1">
                  <span>XP</span>
                  <span data-testid="hud-xp">
                    {state.xp.toLocaleString()} {state.level < MAX_LEVEL && `/ ${xpReqNext.toLocaleString()}`}
                  </span>
                </div>
                <div className="h-2 bg-white/10 overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-cyan-400 to-fuchsia-500 transition-all" style={{ width: `${xpPct}%` }} />
                </div>
              </div>
            </div>
          </Panel>

          <Panel title="INVENTORY">
            <div className="space-y-1.5" data-testid="inventory-panel">
              {Object.entries(MINERALS).map(([key, m]) => {
                const unlocked = state.level >= m.minLevel;
                const count = state.inventory[key] || 0;
                return (
                  <div
                    key={key}
                    className={`flex items-center justify-between gap-2 px-2 py-1.5 border ${
                      unlocked ? "border-white/5 hover:border-white/20" : "border-white/5 opacity-30"
                    } transition-colors`}
                  >
                    <div className="flex items-center gap-2">
                      <MineralIcon mineral={key} size={20} />
                      <span className="font-mono text-xs uppercase tracking-wider">{m.name}</span>
                    </div>
                    <span className="font-mono text-sm font-bold" data-testid={`inv-${key}`}>{count}</span>
                  </div>
                );
              })}
            </div>
          </Panel>
        </aside>

        {/* CENTER GRID */}
        <main className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="font-mono text-xs tracking-[0.3em] text-white/40">// MINING_GRID_20×20</p>
            <p className="font-mono text-xs tracking-widest text-white/40">
              SPAWN <span className="text-cyan-400">{spawnInterval}ms</span>
            </p>
          </div>
          <div
            className="grid border border-white/10 bg-black/40 p-1 aspect-square mx-auto"
            style={{ gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`, maxWidth: "min(900px, 100%)" }}
            data-testid="mining-grid"
          >
            {grid.map((cell, i) => {
              const x = i % GRID_SIZE;
              const y = Math.floor(i / GRID_SIZE);
              return (
                <button
                  key={i}
                  onClick={cell ? (e) => onMine(i, e) : undefined}
                  className={`aspect-square flex items-center justify-center border border-white/[0.04] ${
                    cell ? "cell-active cursor-pointer" : "hover:bg-white/[0.03]"
                  }`}
                  data-testid={`grid-cell-${x}-${y}`}
                >
                  {cell && (
                    <div className="cell-spawn-anim w-full h-full flex items-center justify-center">
                      <MineralIcon mineral={cell.mineral} size={Math.floor(Math.min(900 / GRID_SIZE, 36) * 0.85)} />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </main>

        {/* RIGHT */}
        <aside className="space-y-4">
          <div className="flex gap-1 border border-white/10">
            {[
              { id: "shop", label: "Shop" },
              { id: "upgrades", label: "Upgrades" },
              { id: "stats", label: "Stats" },
              { id: "achievements", label: "Awards" },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex-1 py-2 font-mono text-[10px] uppercase tracking-widest transition-colors ${
                  tab === t.id ? "bg-cyan-400 text-black" : "bg-black/40 text-white/60 hover:text-white"
                }`}
                data-testid={`tab-${t.id}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === "shop" && <ShopPanel state={state} onSell={sellAll} />}
          {tab === "upgrades" && <UpgradePanel state={state} onBuy={buyUpgrade} />}
          {tab === "stats" && <StatsPanel state={state} />}
          {tab === "achievements" && <AchievementsPanel state={state} />}
        </aside>
      </div>
    </div>
  );
}

function Panel({ title, children }) {
  return (
    <section className="border border-white/10 bg-black/50 backdrop-blur-md">
      <header className="px-3 py-2 border-b border-white/10 flex justify-between items-center">
        <h3 className="font-mono text-[10px] tracking-[0.3em] text-white/60">{title}</h3>
        <span className="text-cyan-400 font-mono text-[10px]">◆</span>
      </header>
      <div className="p-3">{children}</div>
    </section>
  );
}

function ShopPanel({ state, onSell }) {
  return (
    <Panel title="MARKET">
      <p className="font-mono text-[10px] text-white/40 mb-3">Sell minerals for coins.</p>
      <div className="space-y-1.5">
        {Object.entries(MINERALS).map(([key, m]) => {
          const count = state.inventory[key] || 0;
          return (
            <div key={key} className="flex items-center justify-between gap-2 px-2 py-1.5 border border-white/5">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <MineralIcon mineral={key} size={20} />
                <div className="min-w-0">
                  <p className="font-mono text-xs uppercase truncate">{m.name}</p>
                  <p className="font-mono text-[10px] text-white/40">{m.sell} / unit</p>
                </div>
              </div>
              <button
                onClick={() => onSell(key)}
                disabled={count === 0}
                className="px-2 py-1 border border-cyan-400/40 hover:bg-cyan-400 hover:text-black disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-white font-mono text-[10px] tracking-widest"
                data-testid={`sell-${key}`}
              >
                SELL {count}
              </button>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

function UpgradePanel({ state, onBuy }) {
  return (
    <Panel title="UPGRADES">
      <div className="space-y-3">
        {Object.entries(UPGRADES).map(([key, u]) => {
          const lvl = state.upgrades[key] || 0;
          const maxed = lvl >= u.maxLevel;
          const cost = maxed ? 0 : u.cost(lvl);
          return (
            <div key={key} className="border border-white/10 p-2 space-y-2">
              <div className="flex justify-between items-baseline">
                <p className="font-mono text-xs uppercase tracking-widest">{u.name}</p>
                <p className="font-mono text-[10px] text-cyan-400">LV {lvl}/{u.maxLevel}</p>
              </div>
              <p className="font-mono text-[10px] text-white/50">{u.desc}</p>
              <button
                onClick={() => onBuy(key)}
                disabled={maxed || state.coins < cost}
                className="w-full py-1.5 border border-cyan-400/40 hover:bg-cyan-400 hover:text-black disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-white font-mono text-[10px] tracking-widest"
                data-testid={`upgrade-${key}-btn`}
              >
                {maxed ? "MAXED" : `BUY • ${cost.toLocaleString()}`}
              </button>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

function StatsPanel({ state }) {
  const rows = [
    ["Total Mined", state.stats.total_mined.toLocaleString()],
    ["Total XP", state.stats.total_xp_earned.toLocaleString()],
    ["Coins Earned", state.stats.total_coins_earned.toLocaleString()],
    ["Current Level", state.level],
    ["Achievements", `${state.achievements.length} / ${ACHIEVEMENTS.length}`],
  ];
  return (
    <Panel title="STATISTICS">
      <div className="space-y-1.5" data-testid="stats-panel">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between border-b border-white/5 py-1">
            <span className="font-mono text-[11px] text-white/50 uppercase tracking-wider">{k}</span>
            <span className="font-mono text-xs text-white font-bold">{v}</span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

function AchievementsPanel({ state }) {
  return (
    <Panel title="ACHIEVEMENTS">
      <div className="space-y-1.5" data-testid="achievements-panel">
        {ACHIEVEMENTS.map((a) => {
          const earned = state.achievements.includes(a.id);
          return (
            <div
              key={a.id}
              className={`border p-2 ${earned ? "border-cyan-400/60 bg-cyan-400/5" : "border-white/5 opacity-50"}`}
            >
              <div className="flex justify-between items-center">
                <p className={`font-mono text-xs uppercase tracking-wider ${earned ? "text-cyan-400" : ""}`}>{a.name}</p>
                <span className="font-mono text-[10px]">{earned ? "◆" : "◇"}</span>
              </div>
              <p className="font-mono text-[10px] text-white/50 mt-0.5">{a.desc}</p>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
