// Relic SVG art — unlocked has detail; locked shows black silhouette
export function RelicArt({ relicId, locked = false, size = 80 }) {
  switch (relicId) {
    case "super_coal_pickaxe":
      return <SuperCoalPickaxe locked={locked} size={size} />;
    default:
      return null;
  }
}

function SuperCoalPickaxe({ locked, size }) {
  if (locked) {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100">
        {/* Silhouette only */}
        <g fill="#000" stroke="#000" strokeWidth="2" strokeLinejoin="round">
          <polygon points="14,86 26,98 78,42 88,32 80,22 70,18 68,28 14,82" />
          <polygon points="68,28 80,16 92,4 96,18 94,34 84,40 78,28" />
          <polygon points="68,28 60,20 50,12 38,12 36,22 50,28 60,28" />
        </g>
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <defs>
        <linearGradient id="handle-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#A0623D" />
          <stop offset="50%" stopColor="#6B3F22" />
          <stop offset="100%" stopColor="#3D2415" />
        </linearGradient>
        <linearGradient id="head-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E5E7EB" />
          <stop offset="40%" stopColor="#9CA3AF" />
          <stop offset="100%" stopColor="#374151" />
        </linearGradient>
        <radialGradient id="coal-grad" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#71717A" stopOpacity="0.9" />
          <stop offset="60%" stopColor="#27272A" stopOpacity="1" />
          <stop offset="100%" stopColor="#000000" stopOpacity="1" />
        </radialGradient>
      </defs>

      {/* Handle (diagonal wooden shaft) */}
      <polygon
        points="14,86 26,98 78,42 70,34"
        fill="url(#handle-grad)"
        stroke="#1F1208"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Wood grain lines */}
      <line x1="22" y1="80" x2="62" y2="40" stroke="rgba(255,255,255,0.10)" strokeWidth="1" />
      <line x1="28" y1="84" x2="68" y2="44" stroke="rgba(0,0,0,0.35)" strokeWidth="1" />

      {/* Coal incrustations on the handle */}
      <ellipse cx="32" cy="74" rx="4" ry="3" fill="url(#coal-grad)" stroke="#000" strokeWidth="0.5" transform="rotate(-45 32 74)" />
      <ellipse cx="46" cy="60" rx="3.5" ry="2.5" fill="url(#coal-grad)" stroke="#000" strokeWidth="0.5" transform="rotate(-45 46 60)" />
      <ellipse cx="58" cy="48" rx="3" ry="2" fill="url(#coal-grad)" stroke="#000" strokeWidth="0.5" transform="rotate(-45 58 48)" />
      <circle cx="40" cy="68" r="1.6" fill="#0F0F12" />
      <circle cx="52" cy="56" r="1.4" fill="#0F0F12" />

      {/* Pickaxe head — main central piece */}
      <polygon
        points="68,28 76,18 82,12 94,6 96,18 94,30 86,38 78,40"
        fill="url(#head-grad)"
        stroke="#1F2937"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Pickaxe head — opposite point (mirrored to the lower-left) */}
      <polygon
        points="68,28 60,18 50,10 38,10 36,18 46,24 56,28 64,30"
        fill="url(#head-grad)"
        stroke="#1F2937"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Highlight on top edge of pickaxe head */}
      <polyline points="68,28 78,18 90,10" stroke="rgba(255,255,255,0.55)" strokeWidth="1.2" fill="none" />
      <polyline points="68,28 58,18 46,12" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" fill="none" />

      {/* Tiny coal sparkles embedded in the head */}
      <circle cx="80" cy="22" r="1.4" fill="#0F0F12" />
      <circle cx="55" cy="20" r="1.2" fill="#0F0F12" />

      {/* Subtle outer glow */}
      <polygon
        points="14,86 26,98 78,42 96,18 96,6 82,8 68,28 50,10 36,18 40,32"
        fill="none"
        stroke="rgba(252,211,77,0.25)"
        strokeWidth="0.8"
      />
    </svg>
  );
}
