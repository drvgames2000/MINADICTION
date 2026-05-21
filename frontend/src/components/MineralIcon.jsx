import { MINERALS, RARITY_MAP } from "../lib/gameConfig";

// =============================================
// MineralIcon — unique SVG design per mineral
// + shape-following rarity border (stroked silhouette)
// =============================================

// Returns { svgContent: JSX, borderEl: JSX } given mineral + rarity color
function renderMineral(mineralKey, rarityBorder) {
  const m = MINERALS[mineralKey];
  const c = m.color;
  const gid = `g-${mineralKey}`;
  const sid = `s-${mineralKey}`;

  const defs = (
    <defs>
      <radialGradient id={gid} cx="30%" cy="26%" r="80%">
        <stop offset="0%"  stopColor="#FFFFFF" stopOpacity="0.85" />
        <stop offset="22%" stopColor="#FFFFFF" stopOpacity="0.35" />
        <stop offset="58%" stopColor={c} stopOpacity="1" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0.55" />
      </radialGradient>
      <linearGradient id={sid} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.6" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
      {rarityBorder === "rainbow" && (
        <linearGradient id={`rb-${mineralKey}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ff5252" />
          <stop offset="20%" stopColor="#ffb347" />
          <stop offset="40%" stopColor="#f7e84c" />
          <stop offset="60%" stopColor="#57e389" />
          <stop offset="80%" stopColor="#6bb6ff" />
          <stop offset="100%" stopColor="#b76bff" />
        </linearGradient>
      )}
    </defs>
  );

  const sparkle = (cx, cy, rr = 1.2) => (
    <g key={`s-${cx}-${cy}`}>
      <circle cx={cx} cy={cy} r={rr * 1.8} fill="white" opacity="0.35" />
      <circle cx={cx} cy={cy} r={rr} fill="white" opacity="0.95" />
    </g>
  );

  const stroke = rarityBorder === "transparent" ? null : (rarityBorder === "rainbow" ? `url(#rb-${mineralKey})` : rarityBorder);
  const SW = 1.6;

  // Helper to render the rarity outline matching the mineral's silhouette
  const Border = ({ children }) => stroke ? (
    <g style={{ filter: "drop-shadow(0 0 3px rgba(255,255,255,0.4))" }}>{children}</g>
  ) : null;

  switch (mineralKey) {
    case "coal": { // Irregular rocky black lump
      const pts = "5,7 9,4 14,4 18,7 19,12 17,18 12,20 7,19 4,15 4,10";
      return (
        <>
          {defs}
          <polygon points={pts} fill={`url(#${gid})`} stroke="#000" strokeWidth="0.5" />
          <polygon points="9,4 14,4 12,11 8,9" fill={`url(#${sid})`} />
          <polyline points="6,15 9,13 12,15 15,13" stroke="rgba(0,0,0,0.45)" strokeWidth="0.6" fill="none" />
          {sparkle(8.5, 7, 0.9)}
          <Border><polygon points={pts} fill="none" stroke={stroke} strokeWidth={SW} strokeLinejoin="round" /></Border>
        </>
      );
    }
    case "copper": { // Chunky angular nugget
      const pts = "4,8 8,4 14,3 18,5 20,10 19,16 14,20 8,19 5,16 3,12";
      return (
        <>
          {defs}
          <polygon points={pts} fill={`url(#${gid})`} stroke="#000" strokeWidth="0.5" />
          <polygon points="8,4 14,3 13,11 7,10" fill={`url(#${sid})`} />
          <line x1="6" y1="14" x2="11" y2="13" stroke="rgba(255,255,255,0.35)" strokeWidth="0.5" />
          {sparkle(9, 6, 1.0)}
          {sparkle(16, 14, 0.6)}
          <Border><polygon points={pts} fill="none" stroke={stroke} strokeWidth={SW} strokeLinejoin="round" /></Border>
        </>
      );
    }
    case "iron": { // Rectangular ingot bar
      const pts = "3,9 5,7 19,7 21,9 21,15 19,17 5,17 3,15";
      return (
        <>
          {defs}
          <polygon points={pts} fill={`url(#${gid})`} stroke="#000" strokeWidth="0.5" />
          <rect x="5" y="7.5" width="14" height="2.5" fill="rgba(255,255,255,0.4)" />
          <line x1="6" y1="13" x2="18" y2="13" stroke="rgba(0,0,0,0.4)" strokeWidth="0.5" />
          {sparkle(8, 9, 0.7)}
          <Border><polygon points={pts} fill="none" stroke={stroke} strokeWidth={SW} strokeLinejoin="round" /></Border>
        </>
      );
    }
    case "silver": { // Crystalline cluster (multiple peaks)
      const pts = "2,18 5,8 7,12 9,5 12,11 14,7 17,13 19,9 22,18";
      return (
        <>
          {defs}
          <polygon points={pts} fill={`url(#${gid})`} stroke="#000" strokeWidth="0.5" />
          <polyline points="5,8 7,12 9,5 12,11 14,7 17,13 19,9" stroke="rgba(255,255,255,0.55)" strokeWidth="0.6" fill="none" />
          {sparkle(9, 7, 1.1)}
          {sparkle(15, 9, 0.8)}
          {sparkle(6, 13, 0.7)}
          <Border><polygon points={pts} fill="none" stroke={stroke} strokeWidth={SW} strokeLinejoin="round" /></Border>
        </>
      );
    }
    case "gold": { // Rounded teardrop nugget — distinct from silver/platinum
      const d = "M12 3 C 17 3, 21 7, 21 12 C 21 18, 16 21, 12 21 C 8 21, 3 18, 3 12 C 3 7, 7 3, 12 3 Z";
      return (
        <>
          {defs}
          <path d={d} fill={`url(#${gid})`} stroke="#000" strokeWidth="0.5" />
          <ellipse cx="9" cy="7" rx="3.5" ry="1.6" fill="rgba(255,255,255,0.6)" transform="rotate(-25 9 7)" />
          <ellipse cx="14" cy="14" rx="2" ry="0.8" fill="rgba(255,255,255,0.4)" transform="rotate(20 14 14)" />
          {sparkle(15, 8, 1.2)}
          {sparkle(8, 14, 0.7)}
          <Border><path d={d} fill="none" stroke={stroke} strokeWidth={SW} strokeLinejoin="round" /></Border>
        </>
      );
    }
    case "platinum": { // Sleek horizontal bar with brushed lines
      const pts = "3,10 5,8 19,8 21,10 21,14 19,16 5,16 3,14";
      return (
        <>
          {defs}
          <polygon points={pts} fill={`url(#${gid})`} stroke="#000" strokeWidth="0.5" />
          <line x1="5" y1="10" x2="19" y2="10" stroke="rgba(255,255,255,0.6)" strokeWidth="0.4" />
          <line x1="5" y1="12" x2="19" y2="12" stroke="rgba(255,255,255,0.3)" strokeWidth="0.3" />
          <line x1="5" y1="14" x2="19" y2="14" stroke="rgba(0,0,0,0.3)" strokeWidth="0.3" />
          {sparkle(7, 10, 0.6)}
          <Border><polygon points={pts} fill="none" stroke={stroke} strokeWidth={SW} strokeLinejoin="round" /></Border>
        </>
      );
    }
    case "ruby": { // Marquise / kite cut (elongated)
      const pts = "12,1 17,9 17,15 12,23 7,15 7,9";
      return (
        <>
          {defs}
          <polygon points={pts} fill={`url(#${gid})`} stroke="#000" strokeWidth="0.5" />
          <polygon points="12,1 17,9 12,12" fill={`url(#${sid})`} />
          <line x1="12" y1="1" x2="12" y2="23" stroke="rgba(255,255,255,0.3)" strokeWidth="0.4" />
          <line x1="7" y1="9" x2="17" y2="15" stroke="rgba(255,255,255,0.18)" strokeWidth="0.4" />
          <line x1="7" y1="15" x2="17" y2="9" stroke="rgba(255,255,255,0.18)" strokeWidth="0.4" />
          {sparkle(10, 5, 1.1)}
          {sparkle(15, 17, 0.6)}
          <Border><polygon points={pts} fill="none" stroke={stroke} strokeWidth={SW} strokeLinejoin="round" /></Border>
        </>
      );
    }
    case "emerald": { // Emerald cut (rectangle with cut corners)
      const pts = "6,3 9,1 15,1 18,3 21,9 21,15 18,21 15,23 9,23 6,21 3,15 3,9";
      return (
        <>
          {defs}
          <polygon points={pts} fill={`url(#${gid})`} stroke="#000" strokeWidth="0.5" />
          <polygon points="6,3 9,1 15,1 18,3 18,6 6,6" fill={`url(#${sid})`} />
          <rect x="6" y="9" width="12" height="6" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="0.4" />
          <rect x="8" y="11" width="8" height="2" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="0.4" />
          {sparkle(8, 5, 1.0)}
          {sparkle(16, 18, 0.6)}
          <Border><polygon points={pts} fill="none" stroke={stroke} strokeWidth={SW} strokeLinejoin="round" /></Border>
        </>
      );
    }
    case "diamond": { // Brilliant round cut (octagonal with star facets)
      const pts = "8,2 16,2 22,8 22,16 16,22 8,22 2,16 2,8";
      return (
        <>
          {defs}
          <polygon points={pts} fill={`url(#${gid})`} stroke="#000" strokeWidth="0.5" />
          <polygon points="8,2 16,2 12,8" fill="rgba(255,255,255,0.7)" />
          <polygon points="2,8 8,2 12,8" fill="rgba(255,255,255,0.45)" />
          <polygon points="16,2 22,8 12,8" fill="rgba(255,255,255,0.45)" />
          <line x1="12" y1="2" x2="12" y2="22" stroke="rgba(255,255,255,0.35)" strokeWidth="0.4" />
          <line x1="2" y1="12" x2="22" y2="12" stroke="rgba(255,255,255,0.35)" strokeWidth="0.4" />
          <line x1="5" y1="5" x2="19" y2="19" stroke="rgba(255,255,255,0.2)" strokeWidth="0.3" />
          <line x1="19" y1="5" x2="5" y2="19" stroke="rgba(255,255,255,0.2)" strokeWidth="0.3" />
          {sparkle(9, 5, 1.2)}
          {sparkle(17, 16, 0.7)}
          <Border><polygon points={pts} fill="none" stroke={stroke} strokeWidth={SW} strokeLinejoin="round" /></Border>
        </>
      );
    }
    case "mythril": { // 5-point radiant star
      const pts = "12,1 14.6,8.5 22.5,8.5 16.1,13.5 18.7,21 12,16.5 5.3,21 7.9,13.5 1.5,8.5 9.4,8.5";
      return (
        <>
          {defs}
          <polygon points={pts} fill={`url(#${gid})`} stroke="#000" strokeWidth="0.5" />
          <polygon points="12,1 14.6,8.5 12,11 9.4,8.5" fill="rgba(255,255,255,0.55)" />
          {sparkle(12, 6, 1.2)}
          {sparkle(18, 11, 0.7)}
          {sparkle(7, 17, 0.6)}
          <Border><polygon points={pts} fill="none" stroke={stroke} strokeWidth={SW} strokeLinejoin="round" /></Border>
        </>
      );
    }
    case "alexandrite": { // Oval with color shift (purple-green)
      return (
        <>
          {defs}
          <defs>
            <linearGradient id={`alx-${mineralKey}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="50%" stopColor="#EC4899" />
              <stop offset="100%" stopColor="#8B5CF6" />
            </linearGradient>
          </defs>
          <ellipse cx="12" cy="12" rx="9" ry="7" fill={`url(#alx-${mineralKey})`} stroke="#000" strokeWidth="0.5" />
          <ellipse cx="12" cy="12" rx="9" ry="7" fill={`url(#${gid})`} opacity="0.55" />
          <ellipse cx="9" cy="9" rx="3.5" ry="1.6" fill="rgba(255,255,255,0.55)" transform="rotate(-20 9 9)" />
          {sparkle(8, 9, 1.0)}
          {sparkle(16, 14, 0.6)}
          <Border><ellipse cx="12" cy="12" rx="9" ry="7" fill="none" stroke={stroke} strokeWidth={SW} /></Border>
        </>
      );
    }
    case "blackopal": { // Rounded rect with rainbow play-of-color patches
      return (
        <>
          {defs}
          <rect x="3" y="6" width="18" height="12" rx="3" fill="#0F172A" stroke="#000" strokeWidth="0.5" />
          <ellipse cx="7" cy="10" rx="2.5" ry="1.5" fill="#10B981" opacity="0.85" />
          <ellipse cx="13" cy="9" rx="2.2" ry="1.3" fill="#EC4899" opacity="0.85" />
          <ellipse cx="17" cy="11" rx="1.8" ry="1.2" fill="#06B6D4" opacity="0.85" />
          <ellipse cx="9" cy="14" rx="2" ry="1.1" fill="#FBBF24" opacity="0.85" />
          <ellipse cx="15" cy="15" rx="2.4" ry="1.3" fill="#8B5CF6" opacity="0.85" />
          <rect x="3" y="6" width="18" height="6" rx="3" fill={`url(#${sid})`} opacity="0.6" />
          {sparkle(6, 8, 0.7)}
          {sparkle(18, 16, 0.6)}
          <Border><rect x="3" y="6" width="18" height="12" rx="3" fill="none" stroke={stroke} strokeWidth={SW} /></Border>
        </>
      );
    }
    default:
      return (
        <>
          {defs}
          <circle cx="12" cy="12" r="9" fill={c} />
        </>
      );
  }
}

export function MineralIcon({ mineral, size = 24, rarity = "common" }) {
  const m = MINERALS[mineral];
  if (!m) return null;
  const r = RARITY_MAP[rarity] || RARITY_MAP.common;
  const content = renderMineral(mineral, r.border);

  // Outer glow filter
  const glowFilter = (() => {
    if (rarity === "common") return `drop-shadow(0 0 3px ${m.color}AA)`;
    if (r.glow === "rainbow") return `drop-shadow(0 0 5px #fff) drop-shadow(0 0 9px #FBBF24)`;
    if (r.glow === "transparent") return undefined;
    return `drop-shadow(0 0 4px ${r.glow}) drop-shadow(0 0 8px ${m.color}99)`;
  })();

  return (
    <div
      className={`rarity-glow-${rarity}`}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        filter: glowFilter,
      }}
    >
      <svg width={size} height={size} viewBox="0 0 24 24">{content}</svg>
    </div>
  );
}
