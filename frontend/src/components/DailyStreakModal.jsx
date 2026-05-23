import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { t as tr, getLocale } from "../lib/i18n";
import { fmt } from "../lib/gameConfig";
import { toast } from "sonner";

// Modal shown on login if the player hasn't claimed today's reward.
// Renders a 7-day calendar grid where today (next_day) is highlighted and the
// CLAIM button credits gems via /api/daily/claim.
export function DailyStreakModal({ open, status, onClose, onClaimed }) {
  const [claiming, setClaiming] = useState(false);
  if (!open || !status) return null;

  const claim = async () => {
    if (claiming) return;
    setClaiming(true);
    try {
      const { data } = await api.post("/daily/claim");
      toast.success(tr("daily.claimed_toast", { d: data.day, n: data.gems_credited }));
      onClaimed?.(data);
      onClose?.();
    } catch (e) {
      const msg = e?.response?.data?.detail || (getLocale() === "es" ? "No se pudo reclamar" : "Could not claim");
      toast.error(msg);
    } finally {
      setClaiming(false);
    }
  };

  const rewards = status.rewards_table || [];
  const nextDay = status.next_day || 1;
  const claimedToday = status.claimed_today;
  const cur = status.current_streak || 0;
  const cycle = status.cycle_count || 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
      data-testid="daily-streak-modal"
    >
      <div className="w-full max-w-sm border-2 border-amber-300/60 bg-gradient-to-b from-stone-950 via-amber-950/30 to-stone-950 p-4 space-y-3 shadow-[0_0_40px_rgba(252,211,77,0.3)]">
        <div className="text-center">
          <h2 className="font-display text-2xl font-black text-amber-300 tracking-wider" data-testid="daily-title">
            {tr("daily.title")}
          </h2>
          <p className="font-mono text-[10px] text-amber-100/60 mt-0.5">{tr("daily.subtitle")}</p>
        </div>

        <div className="flex justify-between font-mono text-[9.5px] text-amber-200/80">
          <span data-testid="daily-streak-count">{tr("daily.streak_x", { n: cur })}</span>
          <span>{tr("daily.cycle_x", { n: cycle + 1 })}</span>
        </div>

        {/* 7-day grid (4 cols, last row centers day 7 across full width) */}
        <div className="grid grid-cols-4 gap-1.5">
          {rewards.slice(0, 6).map((r) => {
            const isToday = r.day === nextDay && !claimedToday;
            const isPast = r.day < nextDay || (r.day === nextDay && claimedToday);
            return (
              <div
                key={r.day}
                data-testid={`daily-day-${r.day}`}
                className={`border p-1.5 text-center transition-all ${
                  isToday
                    ? "border-amber-300 bg-amber-300/15 shadow-[0_0_12px_rgba(252,211,77,0.5)] animate-pulse"
                    : isPast
                    ? "border-green-500/40 bg-green-500/10"
                    : "border-white/15 bg-black/30"
                }`}
              >
                <p className={`font-mono text-[8px] tracking-wider ${isToday ? "text-amber-300" : "text-white/50"}`}>
                  {tr("daily.day_label", { n: r.day })}
                </p>
                <p className={`font-display text-sm font-black mt-0.5 ${isToday ? "text-amber-200" : isPast ? "text-green-300/70" : "text-white/70"}`}>
                  +{r.gems}
                </p>
                <p className="text-[10px]">♦</p>
              </div>
            );
          })}
          {/* Day 7 — full-width bonus tier */}
          {rewards[6] && (() => {
            const r = rewards[6];
            const isToday = r.day === nextDay && !claimedToday;
            const isPast = r.day < nextDay || (r.day === nextDay && claimedToday);
            return (
              <div
                key={r.day}
                data-testid={`daily-day-${r.day}`}
                className={`col-span-4 border-2 p-2 text-center transition-all relative overflow-hidden ${
                  isToday
                    ? "border-fuchsia-400 bg-gradient-to-r from-fuchsia-900/40 to-amber-900/40 shadow-[0_0_18px_rgba(232,121,249,0.6)] animate-pulse"
                    : isPast
                    ? "border-green-500/60 bg-green-500/10"
                    : "border-fuchsia-400/40 bg-fuchsia-950/20"
                }`}
              >
                <p className={`font-mono text-[9px] tracking-widest ${isToday ? "text-fuchsia-300" : "text-fuchsia-200/70"}`}>
                  {tr("daily.day_label", { n: r.day })} · {tr("daily.bonus")} ★
                </p>
                <p className={`font-display text-2xl font-black mt-0.5 ${isToday ? "text-amber-200" : isPast ? "text-green-300/80" : "text-fuchsia-200/90"}`}>
                  +{fmt(r.gems)} ♦
                </p>
              </div>
            );
          })()}
        </div>

        <button
          onClick={claim}
          disabled={claimedToday || claiming}
          className={`w-full py-2.5 border-2 font-display font-black tracking-widest text-sm transition-all ${
            claimedToday
              ? "border-white/15 text-white/40 cursor-not-allowed"
              : "border-amber-300 bg-amber-300 text-black hover:bg-amber-200"
          }`}
          data-testid="daily-claim-btn"
        >
          {claimedToday
            ? tr("daily.claimed_today")
            : claiming
            ? "..."
            : tr("daily.claim_today", { n: status.next_reward })}
        </button>

        <p className="font-mono text-[8.5px] text-white/40 leading-snug text-center">{tr("daily.miss_warn")}</p>

        <button
          onClick={onClose}
          className="w-full py-1 border border-white/15 text-white/50 hover:text-white hover:border-white/40 font-mono text-[9px] tracking-widest"
          data-testid="daily-close-btn"
        >
          {tr("common.close")}
        </button>
      </div>
    </div>
  );
}
