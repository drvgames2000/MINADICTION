import { useEffect, useState } from "react";
import { t as tr, tCfg, tMineral, getLocale } from "../lib/i18n";
import { fmt, MINERALS } from "../lib/gameConfig";
import {
  QUEST_POOL, pickDailyQuests,
  NPC_SHOP_POOL, pickNpcShop, SHOP_ROTATE_INTERVAL_MS,
  HOUSE_COSMETICS,
} from "../lib/townConfig";
import { MineralIcon } from "./MineralIcon";
import { toast } from "sonner";

const POOL_BY_ID = Object.fromEntries(QUEST_POOL.map((q) => [q.id, q]));
const NPC_BY_ID  = Object.fromEntries(NPC_SHOP_POOL.map((o) => [o.id, o]));
const HOUSE_BY_ID = Object.fromEntries(HOUSE_COSMETICS.map((c) => [c.id, c]));

const TIER_COLORS = {
  easy:      { border: "border-green-400/40",   text: "text-green-300",   bg: "bg-green-500/10" },
  medium:    { border: "border-cyan-400/40",    text: "text-cyan-300",    bg: "bg-cyan-500/10" },
  hard:      { border: "border-purple-400/50",  text: "text-purple-300",  bg: "bg-purple-500/10" },
  epic:      { border: "border-fuchsia-400/60", text: "text-fuchsia-300", bg: "bg-fuchsia-500/10" },
  legendary: { border: "border-amber-300/70",   text: "text-amber-300",   bg: "bg-amber-500/10" },
};
const TIER_LABEL = {
  easy: { es: "Fácil", en: "Easy" },
  medium: { es: "Media", en: "Medium" },
  hard: { es: "Difícil", en: "Hard" },
  epic: { es: "Épica", en: "Epic" },
  legendary: { es: "Legendaria", en: "Legendary" },
};

const todayStr = () => new Date().toISOString().slice(0, 10);
const epochHalfDay = () => Math.floor(Date.now() / SHOP_ROTATE_INTERVAL_MS);

// Calculate live progress for a quest based on the current stats vs the snapshot
function questProgress(quest, stats) {
  const snap = quest.snapshot || {};
  if (quest.goal_type === "total_mined") {
    return Math.max(0, (stats.total_mined || 0) - (snap.total_mined || 0));
  }
  if (quest.goal_type === "total_coins_earned") {
    return Math.max(0, (stats.total_coins_earned || 0) - (snap.total_coins_earned || 0));
  }
  if (quest.goal_type === "total_xp_earned") {
    return Math.max(0, (stats.total_xp_earned || 0) - (snap.total_xp_earned || 0));
  }
  const r = stats.rarity_mined || {};
  const s = snap.rarity_mined || {};
  const sumFrom = (keys) => keys.reduce((acc, k) => acc + (r[k] || 0) - (s[k] || 0), 0);
  if (quest.goal_type === "rare_or_above")      return Math.max(0, sumFrom(["rare","epic","legendary","mythic","heroic","divine","ultimate"]));
  if (quest.goal_type === "epic_or_above")      return Math.max(0, sumFrom(["epic","legendary","mythic","heroic","divine","ultimate"]));
  if (quest.goal_type === "legendary_or_above") return Math.max(0, sumFrom(["legendary","mythic","heroic","divine","ultimate"]));
  return 0;
}

function makeQuestSnapshot(stats) {
  return {
    total_mined: stats?.total_mined || 0,
    total_coins_earned: stats?.total_coins_earned || 0,
    total_xp_earned: stats?.total_xp_earned || 0,
    rarity_mined: { ...(stats?.rarity_mined || {}) },
  };
}

function fmtCountdown(ms) {
  if (ms <= 0) return { h: 0, m: 0 };
  const totalMin = Math.floor(ms / 60000);
  return { h: Math.floor(totalMin / 60), m: totalMin % 60 };
}

// ─────────────────────────────────────────────────────────────────
// QUESTS SUB-TAB
// Each quest now refreshes on its OWN timer (refresh_ms). On refresh the
// snapshot is reset and the claimed flag is cleared. Quests are not tied to
// a calendar date anymore — they reset relative to the player's last claim.
// ─────────────────────────────────────────────────────────────────
function QuestsTab({ state, setState, userId }) {
  // Seed missing quests + auto-refresh on tick if expired.
  useEffect(() => {
    if (!state) return;
    const now = Date.now();
    const cur = state.town || {};
    const stored = Array.isArray(cur.quests) ? cur.quests : [];
    const next = QUEST_POOL.map((def) => {
      const ex = stored.find((q) => q.id === def.id);
      const expired = !ex || !ex.refresh_at || ex.refresh_at <= now;
      if (expired) {
        return {
          id: def.id,
          goal_type: def.goal_type,
          goal: def.goal,
          reward_kind: def.reward_kind,
          reward: def.reward,
          reward_extra: def.reward_extra || null,
          refresh_ms: def.refresh_ms,
          refresh_at: now + def.refresh_ms,
          snapshot: makeQuestSnapshot(state.stats),
          claimed: false,
        };
      }
      return ex;
    });
    // Only commit if something changed
    const same = stored.length === next.length && stored.every((q, i) =>
      q.id === next[i].id && q.refresh_at === next[i].refresh_at && q.claimed === next[i].claimed
    );
    if (same) return;
    setState((prev) => ({
      ...prev,
      town: { ...(prev.town || {}), quests: next },
    }));
  }, [state?.town?.quests?.length, userId]);

  // Refresh tick every 30s for countdowns; also re-evaluates expired quests.
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => {
      setTick((x) => x + 1);
      // Trigger re-seed if any quest expired since last render.
      const now = Date.now();
      const stored = (state?.town?.quests) || [];
      const expiredAny = stored.some((q) => q.refresh_at && q.refresh_at <= now);
      if (expiredAny) {
        setState((prev) => {
          const cur = (prev.town?.quests) || [];
          const updated = cur.map((q) => {
            if (q.refresh_at && q.refresh_at <= Date.now()) {
              return {
                ...q,
                refresh_at: Date.now() + q.refresh_ms,
                snapshot: makeQuestSnapshot(prev.stats),
                claimed: false,
              };
            }
            return q;
          });
          return { ...prev, town: { ...(prev.town || {}), quests: updated } };
        });
      }
    }, 30000);
    return () => clearInterval(id);
  }, [state?.town?.quests]);

  const quests = state?.town?.quests || [];
  const loc = getLocale();

  const claim = (qid) => {
    setState((prev) => {
      const list = (prev.town?.quests || []).slice();
      const idx = list.findIndex((q) => q.id === qid);
      if (idx < 0) return prev;
      const q = list[idx];
      if (q.claimed) return prev;
      const progress = questProgress(q, prev.stats || {});
      if (progress < q.goal) {
        toast.error(tr("town.quests.not_done"));
        return prev;
      }
      list[idx] = { ...q, claimed: true };
      const updated = { ...prev, town: { ...(prev.town || {}), quests: list } };
      // Primary reward
      const primaryAmt = q.reward;
      if (q.reward_kind === "red_gems") updated.red_gems = (prev.red_gems || 0) + primaryAmt;
      else if (q.reward_kind === "gems") updated.gems = (prev.gems || 0) + primaryAmt;
      else updated.coins = (prev.coins || 0) + primaryAmt;
      const unitPrimary = q.reward_kind === "red_gems" ? "♦R" : q.reward_kind === "gems" ? "♦" : (loc === "es" ? "monedas" : "coins");
      let toastDesc = `+${primaryAmt} ${unitPrimary}`;
      // Secondary reward
      if (q.reward_extra && q.reward_extra.amount > 0) {
        const ex = q.reward_extra;
        if (ex.kind === "gems")     updated.gems     = (updated.gems || 0)     + ex.amount;
        if (ex.kind === "red_gems") updated.red_gems = (updated.red_gems || 0) + ex.amount;
        if (ex.kind === "coins")    updated.coins    = (updated.coins || 0)    + ex.amount;
        const unitEx = ex.kind === "red_gems" ? "♦R" : ex.kind === "gems" ? "♦" : (loc === "es" ? "monedas" : "coins");
        toastDesc += ` · +${ex.amount} ${unitEx}`;
      }
      toast.success(tr("town.quests.claim_done"), { description: toastDesc });
      return updated;
    });
  };

  return (
    <div className="space-y-2" data-testid="town-quests-panel">
      <p className="font-mono text-[10px] text-white/40">{tr("town.quests.hint_v2")}</p>
      {quests.length === 0 && <p className="font-mono text-[10px] text-white/30">{tr("town.quests.empty")}</p>}
      {quests.map((q) => {
        const cur = questProgress(q, state.stats || {});
        const pct = Math.min(100, (cur / q.goal) * 100);
        const ready = cur >= q.goal && !q.claimed;
        // Per-quest refresh countdown
        const msLeft = Math.max(0, (q.refresh_at || 0) - Date.now());
        const cd = fmtCountdown(msLeft);
        const refreshHours = Math.round(q.refresh_ms / 3600000);
        const tierColor =
          refreshHours >= 24 ? TIER_COLORS.legendary :
          refreshHours >= 6  ? TIER_COLORS.hard :
                               TIER_COLORS.medium;
        return (
          <div key={q.id} className={`border ${tierColor.border} ${tierColor.bg} p-2 space-y-1`} data-testid={`quest-${q.id}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className={`px-1 py-0 border ${tierColor.border} ${tierColor.text} font-mono text-[8px] tracking-widest uppercase`}>
                  {refreshHours >= 24 ? "24H" : refreshHours >= 6 ? "6H" : "1H"}
                </span>
                <p className="font-mono text-[10.5px] uppercase tracking-wider text-amber-100 truncate">
                  {tCfg("quests", q.id, "name", q.id)}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <p className="font-display text-[10px] font-black text-red-300">+{fmt(q.reward)} ♦R</p>
                {q.reward_extra && q.reward_extra.amount > 0 && (
                  <p className="font-display text-[10px] font-black text-cyan-300">+{fmt(q.reward_extra.amount)} ♦</p>
                )}
              </div>
            </div>
            <div className="h-1.5 bg-white/10 overflow-hidden">
              <div
                className={`h-full transition-all ${ready ? "bg-amber-300" : q.claimed ? "bg-green-500/50" : "bg-amber-300/40"}`}
                style={{ width: `${q.claimed ? 100 : pct}%` }}
              />
            </div>
            <div className="flex items-center justify-between">
              <p className="font-mono text-[9px] text-white/50">
                {tr("town.quests.progress", { cur: fmt(Math.min(cur, q.goal)), tgt: fmt(q.goal) })}
              </p>
              <p className="font-mono text-[8.5px] text-white/40">
                {q.claimed ? tr("town.quests.next_in", { h: cd.h, m: cd.m }) : ""}
              </p>
              <button
                onClick={() => claim(q.id)}
                disabled={q.claimed || !ready}
                className={`px-2 py-0.5 border font-mono text-[9px] tracking-widest ${
                  q.claimed
                    ? "border-green-500/40 text-green-300/60 cursor-not-allowed"
                    : ready
                    ? "border-amber-300 bg-amber-300 text-black hover:bg-amber-200"
                    : "border-white/15 text-white/30 cursor-not-allowed"
                }`}
                data-testid={`quest-${q.id}-claim`}
              >
                {q.claimed ? tr("town.quests.claimed") : tr("town.quests.claim")}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// NPC SHOP (POTIONS) SUB-TAB
// ─────────────────────────────────────────────────────────────────
function NpcShopTab({ state, setState }) {
  useEffect(() => {
    if (!state) return;
    const now = Date.now();
    const cur = state.town || {};
    const exp = cur.shop_expires_at ? new Date(cur.shop_expires_at).getTime() : 0;
    if (Array.isArray(cur.shop) && cur.shop.length === 4 && now < exp) return;
    const half = epochHalfDay();
    const expiresAt = new Date((half + 1) * SHOP_ROTATE_INTERVAL_MS).toISOString();
    const picked = pickNpcShop(half);
    setState((prev) => ({
      ...prev,
      town: { ...(prev.town || {}), shop: picked, shop_expires_at: expiresAt },
    }));
  }, [state?.town?.shop_expires_at]);

  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((x) => x + 1), 30000);
    return () => clearInterval(id);
  }, []);

  const shop = state?.town?.shop || [];
  const msLeft = () => {
    const exp = state?.town?.shop_expires_at ? new Date(state.town.shop_expires_at).getTime() : 0;
    return Math.max(0, exp - Date.now());
  };
  const cd = fmtCountdown(msLeft());

  // Convert a potion buy into a buff activation. If the same buff is already
  // active, EXTEND its duration; if a higher multiplier is active, do not
  // downgrade it (keep the better one but still extend the time).
  const applyPotion = (cfg, prev) => {
    const buffs = { ...(prev.buffs || {}) };
    const now = Date.now();
    if (cfg.kind === "buff_rarity") {
      const cur = buffs.rarity || { until: 0, tier_bonus: 0 };
      const baseUntil = Math.max(cur.until || 0, now);
      buffs.rarity = {
        until: baseUntil + cfg.payload.duration_ms,
        tier_bonus: Math.max(cur.tier_bonus || 0, cfg.payload.rarity_tier_bonus || 1),
      };
    } else {
      const kindKey = cfg.kind === "buff_xp" ? "xp" : cfg.kind === "buff_gold" ? "gold" : "spawn";
      const cur = buffs[kindKey] || { until: 0, mult: 1 };
      const baseUntil = Math.max(cur.until || 0, now);
      buffs[kindKey] = {
        until: baseUntil + cfg.payload.duration_ms,
        mult: Math.max(cur.mult || 1, cfg.payload.mult || 2),
      };
    }
    return buffs;
  };

  const buy = (slot) => {
    setState((prev) => {
      const list = (prev.town?.shop || []).slice();
      const offer = list[slot];
      if (!offer || offer.bought) return prev;
      const cfg = NPC_BY_ID[offer.id];
      if (!cfg) return prev;
      const have = cfg.price_kind === "red_gems" ? (prev.red_gems || 0)
                 : cfg.price_kind === "gems"     ? (prev.gems || 0)
                 :                                  (prev.coins || 0);
      if (have < cfg.price) { toast.error(tr("town.shop.too_poor")); return prev; }
      const newBuffs = applyPotion(cfg, prev);
      list[slot] = { ...offer, bought: true };
      const minutes = Math.round(cfg.payload.duration_ms / 60000);
      toast.success(tr("town.shop.activated", { name: tCfg("npc_offers", offer.id, "name", offer.id), m: minutes }));
      const next = { ...prev, buffs: newBuffs, town: { ...(prev.town || {}), shop: list } };
      if (cfg.price_kind === "red_gems") next.red_gems = (prev.red_gems || 0) - cfg.price;
      else if (cfg.price_kind === "gems") next.gems = (prev.gems || 0) - cfg.price;
      else next.coins = (prev.coins || 0) - cfg.price;
      return next;
    });
  };

  return (
    <div className="space-y-2" data-testid="town-shop-panel">
      <p className="font-mono text-[10px] text-white/40">{tr("town.shop.hint")}</p>
      <p className="font-mono text-[9px] text-amber-200/60" data-testid="shop-refresh-countdown">
        {tr("town.shop.refresh_in", { h: cd.h, m: cd.m })}
      </p>
      <div className="grid grid-cols-2 gap-1.5">
        {shop.map((offer) => {
          const cfg = NPC_BY_ID[offer.id];
          if (!cfg) return null;
          const isRed  = cfg.price_kind === "red_gems";
          const isGem  = cfg.price_kind === "gems";
          const have = isRed ? (state.red_gems || 0) : isGem ? (state.gems || 0) : (state.coins || 0);
          const canAfford = have >= cfg.price;
          const priceIcon = isRed ? "♦R" : isGem ? "♦" : "◆";
          return (
            <div
              key={offer.slot}
              className={`border p-1.5 space-y-1 ${offer.bought ? "border-white/10 opacity-50" : "border-cyan-300/30 bg-black/30"}`}
              data-testid={`npc-offer-${offer.slot}`}
            >
              <p className="font-mono text-[10px] uppercase tracking-wider text-cyan-100 truncate">
                {tCfg("npc_offers", offer.id, "name", offer.id)}
              </p>
              <p className="font-mono text-[8.5px] text-white/55 leading-snug min-h-[26px]">
                {tCfg("npc_offers", offer.id, "desc", "")}
              </p>
              <button
                onClick={() => buy(offer.slot)}
                disabled={offer.bought || !canAfford}
                className={`w-full py-1 border font-mono text-[9px] tracking-widest ${
                  offer.bought
                    ? "border-white/15 text-white/30 cursor-not-allowed"
                    : canAfford
                    ? "border-red-300/60 bg-red-400/10 text-red-100 hover:bg-red-400 hover:text-black"
                    : "border-white/15 text-white/30 cursor-not-allowed"
                }`}
                data-testid={`npc-buy-${offer.slot}`}
              >
                {offer.bought ? tr("town.shop.bought") : `${fmt(cfg.price)} ${priceIcon}`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// HOUSE / COSMETICS SUB-TAB
// ─────────────────────────────────────────────────────────────────
function HouseTab({ state, setState }) {
  const owned = state?.town?.house || {};
  const equipped = state?.town?.equipped || {};

  const buy = (cid) => {
    setState((prev) => {
      const cfg = HOUSE_BY_ID[cid];
      if (!cfg) return prev;
      if (prev.town?.house?.[cid]) return prev;
      const isGem = cfg.price_kind === "gems";
      if (isGem && (prev.gems || 0) < cfg.price) { toast.error(tr("town.shop.too_poor")); return prev; }
      if (!isGem && (prev.coins || 0) < cfg.price) { toast.error(tr("town.shop.too_poor")); return prev; }
      const label = getLocale() === "es" ? cfg.label_es : cfg.label_en;
      toast.success(tr("town.house.buy_toast", { name: label }));
      const next = {
        ...prev,
        town: { ...(prev.town || {}), house: { ...(prev.town?.house || {}), [cid]: true } },
      };
      if (isGem) next.gems = (prev.gems || 0) - cfg.price;
      else next.coins = (prev.coins || 0) - cfg.price;
      return next;
    });
  };

  const equip = (cid) => {
    setState((prev) => {
      const cfg = HOUSE_BY_ID[cid];
      if (!cfg) return prev;
      if (!prev.town?.house?.[cid]) return prev;
      const eq = { ...(prev.town?.equipped || {}) };
      const isEquipped = eq[cfg.kind] === cid;
      if (isEquipped) {
        eq[cfg.kind] = null;
        toast.message(tr("town.house.unequipped"));
      } else {
        eq[cfg.kind] = cid;
        const label = getLocale() === "es" ? cfg.label_es : cfg.label_en;
        toast.success(tr("town.house.equip_toast", { name: label }));
      }
      return { ...prev, town: { ...(prev.town || {}), equipped: eq } };
    });
  };

  const bonusLabel = (cfg) => {
    if (cfg.bonus_kind === "xp_pct")    return tr("town.house.bonus_xp",   { n: cfg.bonus });
    if (cfg.bonus_kind === "gold_pct")  return tr("town.house.bonus_gold", { n: cfg.bonus });
    if (cfg.bonus_kind === "gem_extra") return tr("town.house.bonus_gem",  { n: cfg.bonus });
    return "";
  };

  return (
    <div className="space-y-2" data-testid="town-house-panel">
      <p className="font-mono text-[10px] text-white/40">{tr("town.house.hint")}</p>
      <div className="grid grid-cols-2 gap-1.5">
        {HOUSE_COSMETICS.map((cfg) => {
          const has = !!owned[cfg.id];
          const isEquipped = equipped[cfg.kind] === cfg.id;
          const isGem = cfg.price_kind === "gems";
          const canAfford = isGem ? (state.gems || 0) >= cfg.price : (state.coins || 0) >= cfg.price;
          return (
            <div
              key={cfg.id}
              className={`border p-1.5 space-y-1 ${
                isEquipped ? "border-fuchsia-300/70 bg-fuchsia-500/10"
                : has ? "border-amber-300/60 bg-amber-300/5"
                : isGem ? "border-cyan-400/30 bg-cyan-950/15"
                : "border-white/15 bg-black/30"
              }`}
              data-testid={`house-${cfg.id}`}
            >
              <p className="font-mono text-[10px] uppercase tracking-wider text-amber-100 truncate">
                {tCfg("house", cfg.id, "name", cfg.id)}
              </p>
              <p className={`font-mono text-[9px] font-bold ${has ? "text-green-300" : "text-amber-200/80"}`}>
                {bonusLabel(cfg)}
              </p>
              {!has ? (
                <button
                  onClick={() => buy(cfg.id)}
                  disabled={!canAfford}
                  className={`w-full py-1 border font-mono text-[9px] tracking-widest ${
                    canAfford
                      ? isGem
                        ? "border-cyan-300 bg-cyan-300/10 text-cyan-100 hover:bg-cyan-300 hover:text-black"
                        : "border-amber-300 bg-amber-300/10 text-amber-100 hover:bg-amber-300 hover:text-black"
                      : "border-white/15 text-white/30 cursor-not-allowed"
                  }`}
                  data-testid={`house-buy-${cfg.id}`}
                >
                  {`${fmt(cfg.price)} ${isGem ? "♦" : "◆"}`}
                </button>
              ) : (
                <button
                  onClick={() => equip(cfg.id)}
                  className={`w-full py-1 border font-mono text-[9px] tracking-widest ${
                    isEquipped
                      ? "border-fuchsia-300 bg-fuchsia-400 text-black hover:bg-fuchsia-300"
                      : "border-amber-300/60 text-amber-200 hover:bg-amber-300 hover:text-black"
                  }`}
                  data-testid={`house-equip-${cfg.id}`}
                >
                  {isEquipped ? tr("town.house.equipped") : tr("town.house.equip")}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// MAIN TOWN PANEL
// ─────────────────────────────────────────────────────────────────
export function TownPanel({ state, setState, userId, unlockLevel }) {
  const [sub, setSub] = useState("quests");
  if ((state?.level || 1) < unlockLevel) {
    return (
      <div className="border border-white/15 bg-black/30 p-4 text-center" data-testid="town-locked">
        <p className="font-display font-black text-amber-300 text-base tracking-wider">{tr("panel.town")}</p>
        <p className="font-mono text-[11px] text-white/40 mt-2">{tr("town.locked", { lvl: unlockLevel })}</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="font-display font-black text-amber-300 text-sm tracking-widest mb-1">{tr("panel.town")}</p>
      <div className="flex gap-1 mb-1.5" data-testid="town-subtabs">
        {[
          { id: "quests", label: tr("town.sub.quests") },
          { id: "shop",   label: tr("town.sub.shop") },
          { id: "house",  label: tr("town.sub.house") },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSub(t.id)}
            className={`flex-1 py-1 border font-mono text-[9.5px] tracking-widest ${
              sub === t.id
                ? "border-amber-300 bg-amber-300 text-black"
                : "border-amber-300/20 bg-black/40 text-amber-100/70"
            }`}
            data-testid={`town-sub-${t.id}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {sub === "quests" && <QuestsTab state={state} setState={setState} userId={userId} />}
      {sub === "shop"   && <NpcShopTab state={state} setState={setState} />}
      {sub === "house"  && <HouseTab state={state} setState={setState} />}
    </div>
  );
}
