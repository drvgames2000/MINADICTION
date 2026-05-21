import { MINERALS, RARITY_MAP } from "../lib/gameConfig";

// Mineral icon with rarity border and effects.
// rarity: id ("common", "uncommon", ...). If "common" or unspecified, no border.
export function MineralIcon({ mineral, size = 24, rarity = "common" }) {
  const m = MINERALS[mineral];
  if (!m) return null;
  const c = m.color;
  const r = RARITY_MAP[rarity] || RARITY_MAP.common;

  // Shape SVG
  const shape = (() => {
    switch (m.shape) {
      case "square":
        return (
          <svg width={size} height={size} viewBox="0 0 24 24">
            <rect x="4" y="4" width="16" height="16" fill={c} stroke="#000" strokeWidth="0.8" />
            <rect x="4" y="4" width="16" height="3" fill="rgba(255,255,255,0.22)" />
          </svg>
        );
      case "triangle":
        return (
          <svg width={size} height={size} viewBox="0 0 24 24">
            <polygon points="12,3 22,21 2,21" fill={c} stroke="#000" strokeWidth="0.8" />
            <polygon points="12,3 17,12 12,12" fill="rgba(255,255,255,0.28)" />
          </svg>
        );
      case "hexagon":
        return (
          <svg width={size} height={size} viewBox="0 0 24 24">
            <polygon points="12,2 21,7 21,17 12,22 3,17 3,7" fill={c} stroke="#000" strokeWidth="0.8" />
            <polygon points="12,2 21,7 12,12" fill="rgba(255,255,255,0.25)" />
          </svg>
        );
      case "diamond":
        return (
          <svg width={size} height={size} viewBox="0 0 24 24">
            <polygon points="12,2 22,12 12,22 2,12" fill={c} stroke="#000" strokeWidth="0.8" />
            <polygon points="12,2 22,12 12,12" fill="rgba(255,255,255,0.35)" />
          </svg>
        );
      case "octagon":
        return (
          <svg width={size} height={size} viewBox="0 0 24 24">
            <polygon points="8,2 16,2 22,8 22,16 16,22 8,22 2,16 2,8" fill={c} stroke="#000" strokeWidth="0.8" />
            <polygon points="8,2 16,2 22,8 12,12" fill="rgba(255,255,255,0.3)" />
          </svg>
        );
      case "star":
        return (
          <svg width={size} height={size} viewBox="0 0 24 24">
            <polygon
              points="12,1 14.5,9 23,9 16,14 18.5,22 12,17 5.5,22 8,14 1,9 9.5,9"
              fill={c}
              stroke="#000"
              strokeWidth="0.8"
            />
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

  // Compose border container (rarity ring)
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
        filter: r.glow !== "transparent" && r.glow !== "rainbow" ? `drop-shadow(0 0 6px ${r.glow})` : undefined,
      }}
    >
      {shape}
    </div>
  );
}
