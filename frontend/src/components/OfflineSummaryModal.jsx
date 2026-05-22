import { useEffect, useState } from "react";
import { t as tr, useLocale, tMineral, getLocale } from "../lib/i18n";
import { MineralIcon } from "./MineralIcon";

const fmt = (n) => Intl.NumberFormat("en-US").format(n);

function formatDuration(secs) {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  if (h > 0) return tr("offline.duration_h", { h, m });
  return tr("offline.duration_m", { m });
}

/**
 * Welcome-back modal shown when the backend returns a non-empty `offline_summary`.
 * Displays which minerals were auto-mined while the user was away, total units,
 * total XP, and the rules of the offline mining system.
 *
 * Props:
 *   - summary: { duration_secs, gains: {mineralKey: units}, total_units, total_xp }
 *   - onClose: () => void
 */
export function OfflineSummaryModal({ summary, onClose }) {
  useLocale();
  const [closing, setClosing] = useState(false);

  // ESC closes
  useEffect(() => {
    const h = (e) => { if (e.key === "Escape") handleClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleClose = () => {
    setClosing(true);
    setTimeout(onClose, 220);
  };

  const items = Object.entries(summary?.gains || {}).filter(([, n]) => n > 0);
  if (items.length === 0) return null;

  return (
    <div
      className={`fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-3 transition-opacity duration-200 ${closing ? "opacity-0" : "opacity-100"}`}
      style={{ background: "rgba(0,0,0,0.78)", backdropFilter: "blur(6px)" }}
      data-testid="offline-modal"
    >
      <div
        className={`w-full max-w-md border-2 border-amber-300/60 bg-gradient-to-b from-amber-950/95 via-black/95 to-black panel-glow font-mono transition-transform duration-200 ${closing ? "translate-y-3" : "translate-y-0"}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 pt-4 pb-3 border-b border-amber-300/30 text-center">
          <p className="font-display text-2xl font-black tracking-widest text-amber-300" data-testid="offline-title">
            {tr("offline.title")}
          </p>
          <p className="text-[11px] text-white/70 mt-1">{tr("offline.subtitle")}</p>
          <p className="text-[10px] text-amber-200/70 mt-2 tracking-widest uppercase">
            {tr("offline.away_for", { d: formatDuration(summary.duration_secs) })}
          </p>
        </div>

        {/* Mined list */}
        <div className="px-4 py-3 max-h-[42vh] overflow-y-auto">
          <p className="text-[10px] tracking-widest text-amber-200/70 mb-2">{tr("offline.mined")}</p>
          <div className="grid grid-cols-2 gap-2" data-testid="offline-grid">
            {items.map(([key, n]) => (
              <div
                key={key}
                className="flex items-center gap-2 border border-amber-300/15 bg-black/40 px-2 py-1.5"
                data-testid={`offline-row-${key}`}
              >
                <MineralIcon mineral={key} size={20} rarity="common" />
                <div className="min-w-0">
                  <p className="text-[10px] uppercase truncate text-white/85">{tMineral(key)}</p>
                  <p className="text-[12px] font-black text-amber-300 leading-none mt-0.5">+{fmt(n)}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Totals */}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="border border-amber-300/30 bg-black/40 px-2 py-1.5">
              <p className="text-[9px] tracking-widest text-white/50">TOTAL</p>
              <p className="text-[13px] font-black text-amber-200">{tr("offline.total_units", { n: fmt(summary.total_units) })}</p>
            </div>
            <div className="border border-fuchsia-300/30 bg-black/40 px-2 py-1.5">
              <p className="text-[9px] tracking-widest text-white/50">XP</p>
              <p className="text-[13px] font-black text-fuchsia-300">{tr("offline.total_xp", { n: fmt(summary.total_xp) })}</p>
            </div>
          </div>
        </div>

        {/* Rules + CTA */}
        <div className="px-4 pb-4 pt-2 space-y-3 border-t border-amber-300/20">
          <p className="text-[9.5px] leading-relaxed text-white/55 text-center">
            {tr("offline.rules")}
          </p>
          <button
            onClick={handleClose}
            className="w-full py-3 bg-amber-300 hover:bg-amber-200 text-black font-display font-black tracking-[0.25em] text-[12px] transition-colors"
            data-testid="offline-claim-btn"
            autoFocus
          >
            {tr("offline.claim")}
          </button>
        </div>
      </div>
    </div>
  );
}
