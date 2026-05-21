import { MINERALS, RARITY_MAP } from "../lib/gameConfig";

// Rich, gem-like mineral SVGs. Each shape has gradients, facets and a sparkle highlight.
// rarity adds a ring (CSS class) and outer glow.
export function MineralIcon({ mineral, size = 24, rarity = "common" }) {
  const m = MINERALS[mineral];
  if (!m) return null;
  const r = RARITY_MAP[rarity] || RARITY_MAP.common;
  const gid = `mg-${mineral}`;
  const sid = `ms-${mineral}`;
  const c = m.color;

  // Helper: shared defs for gradients
  const defs = (
    <defs>
      <radialGradient id={gid} cx="32%" cy="28%" r="78%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
        <stop offset="22%" stopColor="#FFFFFF" stopOpacity="0.35" />
        <stop offset="55%" stopColor={c} stopOpacity="1" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0.55" />
      </radialGradient>
      <linearGradient id={sid} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.6" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
  );

  const sparkle = (cx, cy, rr = 1.2) => (
    <g>
      <circle cx={cx} cy={cy} r={rr * 1.8} fill="white" opacity="0.35" />
      <circle cx={cx} cy={cy} r={rr} fill="white" opacity="0.95" />
    </g>
  );

  const shape = (() => {
    switch (m.shape) {
      case "square": // COAL — irregular rocky lump
        return (
          <svg width={size} height={size} viewBox="0 0 24 24">
            {defs}
            <polygon points="5,7 9,4 14,4 18,7 19,12 17,18 12,20 7,19 4,15 4,10" fill={`url(#${gid})`} stroke="#000" strokeWidth="0.6" />
            <polygon points="9,4 14,4 12,11 8,9" fill={`url(#${sid})`} />
            <polyline points="6,15 9,13 12,15 15,13" stroke="rgba(0,0,0,0.45)" strokeWidth="0.6" fill="none" />
            {sparkle(8.5, 7, 1)}
          </svg>
        );
      case "triangle": // COPPER — bright faceted triangle
        return (
          <svg width={size} height={size} viewBox="0 0 24 24">
            {defs}
            <polygon points="12,2 22,21 2,21" fill={`url(#${gid})`} stroke="#000" strokeWidth="0.6" />
            <polygon points="12,2 17,11 12,11" fill={`url(#${sid})`} />
            <line x1="12" y1="2" x2="12" y2="21" stroke="rgba(255,255,255,0.25)" strokeWidth="0.5" />
            <line x1="2" y1="21" x2="22" y2="21" stroke="rgba(0,0,0,0.4)" strokeWidth="0.5" />
            {sparkle(10, 7, 1.1)}
            {sparkle(15, 17, 0.7)}
          </svg>
        );
      case "hexagon": // IRON/EMERALD — faceted hex gem
        return (
          <svg width={size} height={size} viewBox="0 0 24 24">
            {defs}
            <polygon points="12,1 21,6.5 21,17.5 12,23 3,17.5 3,6.5" fill={`url(#${gid})`} stroke="#000" strokeWidth="0.6" />
            <polygon points="12,1 21,6.5 12,12" fill={`url(#${sid})`} opacity="0.85" />
            <polygon points="12,1 3,6.5 12,12" fill="rgba(0,0,0,0.18)" />
            <line x1="12" y1="12" x2="12" y2="23" stroke="rgba(255,255,255,0.18)" strokeWidth="0.5" />
            <line x1="12" y1="12" x2="3" y2="17.5" stroke="rgba(0,0,0,0.3)" strokeWidth="0.5" />
            <line x1="12" y1="12" x2="21" y2="17.5" stroke="rgba(255,255,255,0.18)" strokeWidth="0.5" />
            {sparkle(8.5, 5.5, 1.2)}
            {sparkle(16, 9, 0.7)}
          </svg>
        );
      case "diamond": // SILVER/GOLD/DIAMOND — brilliant cut
        return (
          <svg width={size} height={size} viewBox="0 0 24 24">
            {defs}
            <polygon points="12,1 22,12 12,23 2,12" fill={`url(#${gid})`} stroke="#000" strokeWidth="0.6" />
            <polygon points="12,1 22,12 12,12" fill={`url(#${sid})`} opacity="0.9" />
            <polygon points="2,12 12,12 12,23" fill="rgba(0,0,0,0.25)" />
            <line x1="12" y1="1" x2="12" y2="23" stroke="rgba(255,255,255,0.3)" strokeWidth="0.5" />
            <line x1="2" y1="12" x2="22" y2="12" stroke="rgba(255,255,255,0.25)" strokeWidth="0.5" />
            <polyline points="6,12 12,4 18,12" stroke="rgba(255,255,255,0.4)" strokeWidth="0.5" fill="none" />
            {sparkle(9, 5, 1.3)}
            {sparkle(16, 10, 0.7)}
          </svg>
        );
      case "octagon": // RUBY — star-cut
        return (
          <svg width={size} height={size} viewBox="0 0 24 24">
            {defs}
            <polygon points="8,1 16,1 23,8 23,16 16,23 8,23 1,16 1,8" fill={`url(#${gid})`} stroke="#000" strokeWidth="0.6" />
            <polygon points="8,1 16,1 23,8 12,12" fill={`url(#${sid})`} opacity="0.9" />
            <polygon points="1,8 1,16 12,12" fill="rgba(0,0,0,0.2)" />
            <line x1="12" y1="1" x2="12" y2="23" stroke="rgba(255,255,255,0.25)" strokeWidth="0.4" />
            <line x1="1" y1="12" x2="23" y2="12" stroke="rgba(255,255,255,0.25)" strokeWidth="0.4" />
            <line x1="4" y1="4" x2="20" y2="20" stroke="rgba(255,255,255,0.18)" strokeWidth="0.4" />
            <line x1="20" y1="4" x2="4" y2="20" stroke="rgba(255,255,255,0.18)" strokeWidth="0.4" />
            {sparkle(9, 5, 1.3)}
            {sparkle(17, 16, 0.7)}
          </svg>
        );
      case "star": // MYTHRIL/VOIDSTONE — radiant star
        return (
          <svg width={size} height={size} viewBox="0 0 24 24">
            {defs}
            <polygon points="12,1 14.6,8.5 22.5,8.5 16.1,13.5 18.7,21 12,16.5 5.3,21 7.9,13.5 1.5,8.5 9.4,8.5"
              fill={`url(#${gid})`} stroke="#000" strokeWidth="0.6" />
            <polygon points="12,1 14.6,8.5 12,11" fill="rgba(255,255,255,0.55)" />
            <polygon points="9.4,8.5 12,11 7.9,13.5 1.5,8.5" fill="rgba(0,0,0,0.18)" />
            {sparkle(12, 6, 1.2)}
            {sparkle(18, 11, 0.7)}
            {sparkle(7, 17, 0.6)}
          </svg>
        );
      default:
        return (
          <svg width={size} height={size} viewBox="0 0 24 24">
            <circle cx={12} cy={12} r="9" fill={c} />
          </svg>
        );
    }
  })();

  const containerClass = `rarity-ring rarity-${rarity}`;
  const padding = rarity === "common" ? 0 : Math.max(2, Math.floor(size * 0.08));

  return (
    <div
      className={containerClass}
      style={{
        padding,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        filter: rarity === "common"
          ? `drop-shadow(0 0 4px ${c}80)`
          : (r.glow !== "transparent" && r.glow !== "rainbow"
              ? `drop-shadow(0 0 6px ${r.glow}) drop-shadow(0 0 10px ${c}66)`
              : `drop-shadow(0 0 6px ${c}99)`),
      }}
    >
      {shape}
    </div>
  );
}
