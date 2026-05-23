// Mining-themed wordmark "MINADICTION".
// Solid GOLD letters with a polished metal effect:
//  · vertical gold gradient (deep brown → warm gold → bright highlight → deep amber)
//  · subtle inner top sheen and bottom shadow
//  · dark amber stroke for definition against any background
//  · two decorative gems flanking the title remain for visual rhythm
export function MinadictionTitle({ className = "" }) {
  return (
    <svg
      viewBox="0 0 1200 240"
      preserveAspectRatio="xMidYMid meet"
      className={`w-full h-auto select-none ${className}`}
      aria-label="MINADICTION"
    >
      <defs>
        {/* Main gold gradient (vertical) */}
        <linearGradient id="mn-gold-main" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="#FFF1B8" />
          <stop offset="18%"  stopColor="#FBBF24" />
          <stop offset="50%"  stopColor="#D97706" />
          <stop offset="70%"  stopColor="#B45309" />
          <stop offset="100%" stopColor="#3A1F08" />
        </linearGradient>
        {/* Top sheen — bright reflection on the upper part of each letter */}
        <linearGradient id="mn-sheen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="rgba(255, 250, 220, 0.85)" />
          <stop offset="35%"  stopColor="rgba(255, 250, 220, 0)" />
        </linearGradient>
        {/* Bottom warm glow */}
        <linearGradient id="mn-glow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="65%"  stopColor="rgba(120, 53, 15, 0)" />
          <stop offset="100%" stopColor="rgba(254, 215, 80, 0.55)" />
        </linearGradient>
        {/* Drop shadow for depth */}
        <filter id="mn-shadow" x="-10%" y="-10%" width="120%" height="140%">
          <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#000" floodOpacity="0.85" />
        </filter>
        {/* Soft outer glow (gold halo) */}
        <filter id="mn-halo" x="-15%" y="-15%" width="130%" height="130%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      {/* Faint gold halo behind the title */}
      <g filter="url(#mn-halo)" opacity="0.5">
        <text
          x="600" y="170" textAnchor="middle"
          fontFamily="'Unbounded','Inter',sans-serif" fontWeight="900"
          fontSize="180" letterSpacing="-4"
          textLength="1100" lengthAdjust="spacingAndGlyphs"
          fill="#FBBF24"
        >MINADICTION</text>
      </g>

      {/* Solid GOLD letters */}
      <g filter="url(#mn-shadow)">
        {/* Main gold body */}
        <text
          x="600" y="170" textAnchor="middle"
          fontFamily="'Unbounded','Inter',sans-serif" fontWeight="900"
          fontSize="180" letterSpacing="-4"
          textLength="1100" lengthAdjust="spacingAndGlyphs"
          fill="url(#mn-gold-main)" stroke="#451A03" strokeWidth="3.5"
          paintOrder="stroke fill"
        >MINADICTION</text>
        {/* Top sheen (lighter overlay on the upper part of each letter) */}
        <text
          x="600" y="170" textAnchor="middle"
          fontFamily="'Unbounded','Inter',sans-serif" fontWeight="900"
          fontSize="180" letterSpacing="-4"
          textLength="1100" lengthAdjust="spacingAndGlyphs"
          fill="url(#mn-sheen)"
        >MINADICTION</text>
        {/* Bottom glow (warm light on the lower part) */}
        <text
          x="600" y="170" textAnchor="middle"
          fontFamily="'Unbounded','Inter',sans-serif" fontWeight="900"
          fontSize="180" letterSpacing="-4"
          textLength="1100" lengthAdjust="spacingAndGlyphs"
          fill="url(#mn-glow)"
        >MINADICTION</text>
      </g>

      {/* Two decorative gems flanking the title */}
      <g transform="translate(70 50)">
        <polygon points="0,0 14,3 18,14 10,24 -3,21 -6,9" fill="#22D3EE" stroke="#0E7490" strokeWidth="1" strokeLinejoin="round" />
        <polygon points="0,0 14,3 10,14 -3,9" fill="rgba(255,255,255,0.55)" />
      </g>
      <g transform="translate(1110 50)">
        <polygon points="0,0 14,3 18,14 10,24 -3,21 -6,9" fill="#F43F5E" stroke="#7F1D1D" strokeWidth="1" strokeLinejoin="round" />
        <polygon points="0,0 14,3 10,14 -3,9" fill="rgba(255,255,255,0.55)" />
      </g>
    </svg>
  );
}
