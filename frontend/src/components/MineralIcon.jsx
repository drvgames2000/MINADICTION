import { MINERALS } from "../lib/gameConfig";

// Renders an SVG shape for the given mineral key, scaled to fit container.
export function MineralIcon({ mineral, size = 24 }) {
  const m = MINERALS[mineral];
  if (!m) return null;
  const c = m.color;
  const half = size / 2;
  const filterStyle = { filter: `drop-shadow(0 0 6px ${m.glow})` };

  switch (m.shape) {
    case "square":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" style={filterStyle}>
          <rect x="4" y="4" width="16" height="16" fill={c} stroke="#000" strokeWidth="0.8" />
          <rect x="4" y="4" width="16" height="3" fill="rgba(255,255,255,0.18)" />
        </svg>
      );
    case "triangle":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" style={filterStyle}>
          <polygon points="12,3 22,21 2,21" fill={c} stroke="#000" strokeWidth="0.8" />
          <polygon points="12,3 17,12 12,12" fill="rgba(255,255,255,0.22)" />
        </svg>
      );
    case "hexagon":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" style={filterStyle}>
          <polygon points="12,2 21,7 21,17 12,22 3,17 3,7" fill={c} stroke="#000" strokeWidth="0.8" />
          <polygon points="12,2 21,7 12,12" fill="rgba(255,255,255,0.2)" />
        </svg>
      );
    case "diamond":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" style={filterStyle}>
          <polygon points="12,2 22,12 12,22 2,12" fill={c} stroke="#000" strokeWidth="0.8" />
          <polygon points="12,2 22,12 12,12" fill="rgba(255,255,255,0.28)" />
        </svg>
      );
    case "octagon":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" style={filterStyle}>
          <polygon points="8,2 16,2 22,8 22,16 16,22 8,22 2,16 2,8" fill={c} stroke="#000" strokeWidth="0.8" />
          <polygon points="8,2 16,2 22,8 12,12" fill="rgba(255,255,255,0.25)" />
        </svg>
      );
    case "star":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" style={filterStyle}>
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
        <svg width={size} height={size} viewBox="0 0 24 24" style={filterStyle}>
          <circle cx={12} cy={12} r="9" fill={c} />
        </svg>
      );
  }
}
