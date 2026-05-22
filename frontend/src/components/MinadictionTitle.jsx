// Mining-themed wordmark "MINADICTION".
// Stone-carved letters with a gold-vein inlay running through them.
// Uses textLength to force the word to fit the available width perfectly.
export function MinadictionTitle({ className = "" }) {
  return (
    <svg
      viewBox="0 0 1200 240"
      preserveAspectRatio="xMidYMid meet"
      className={`w-full h-auto select-none ${className}`}
      aria-label="MINADICTION"
    >
      <defs>
        {/* Stone face (cool grey with deep shadows) */}
        <linearGradient id="mn-stone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="#6B6862" />
          <stop offset="48%"  stopColor="#3A3835" />
          <stop offset="100%" stopColor="#100F0D" />
        </linearGradient>
        {/* Gold for the vein */}
        <linearGradient id="mn-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="#FFE9A3" />
          <stop offset="35%"  stopColor="#FBBF24" />
          <stop offset="80%"  stopColor="#B45309" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
        {/* Top bevel highlight on the letters */}
        <linearGradient id="mn-hi" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="rgba(255,237,178,0.55)" />
          <stop offset="35%"  stopColor="rgba(255,237,178,0)" />
        </linearGradient>
        {/* Subtle inner shadow filter for depth */}
        <filter id="mn-shadow" x="-10%" y="-10%" width="120%" height="140%">
          <feDropShadow dx="0" dy="4" stdDeviation="3" floodColor="#000" floodOpacity="0.9" />
        </filter>
        {/* Mask: only let the gold vein show INSIDE the letter shapes */}
        <mask id="mn-letter-mask">
          <text
            x="600" y="170" textAnchor="middle"
            fontFamily="'Unbounded','Inter',sans-serif" fontWeight="900"
            fontSize="180" letterSpacing="-4"
            textLength="1100" lengthAdjust="spacingAndGlyphs"
            fill="#fff"
          >MINADICTION</text>
        </mask>
      </defs>

      {/* Decorative crossed pickaxes behind the title */}
      <g opacity="0.18" transform="translate(600 120)">
        <g transform="rotate(-32)">
          <rect x="-110" y="-3" width="220" height="6" fill="#A0623D" />
          <polygon points="-115,-12 -90,-22 -75,-3 -90,16 -115,8" fill="#9CA3AF" />
          <polygon points="115,-12 90,-22 75,-3 90,16 115,8" fill="#9CA3AF" />
        </g>
        <g transform="rotate(32)">
          <rect x="-110" y="-3" width="220" height="6" fill="#A0623D" />
          <polygon points="-115,-12 -90,-22 -75,-3 -90,16 -115,8" fill="#9CA3AF" />
          <polygon points="115,-12 90,-22 75,-3 90,16 115,8" fill="#9CA3AF" />
        </g>
      </g>

      {/* Carved letters with drop shadow */}
      <g filter="url(#mn-shadow)">
        {/* Black outline behind to give chiseled edge */}
        <text
          x="600" y="170" textAnchor="middle"
          fontFamily="'Unbounded','Inter',sans-serif" fontWeight="900"
          fontSize="180" letterSpacing="-4"
          textLength="1100" lengthAdjust="spacingAndGlyphs"
          fill="url(#mn-stone)" stroke="#000" strokeWidth="4" paintOrder="stroke fill"
        >MINADICTION</text>
        {/* Bevel highlight on the top of each letter */}
        <text
          x="600" y="170" textAnchor="middle"
          fontFamily="'Unbounded','Inter',sans-serif" fontWeight="900"
          fontSize="180" letterSpacing="-4"
          textLength="1100" lengthAdjust="spacingAndGlyphs"
          fill="url(#mn-hi)"
        >MINADICTION</text>
      </g>

      {/* Gold vein running through ONLY the letter shapes (masked) */}
      <g mask="url(#mn-letter-mask)">
        <path
          d="M 40 138 Q 180 108 320 132 Q 460 152 600 122 Q 740 96 880 128 Q 1020 152 1160 122"
          fill="none"
          stroke="url(#mn-gold)"
          strokeWidth="22"
          strokeLinecap="round"
        />
        <path
          d="M 40 138 Q 180 108 320 132 Q 460 152 600 122 Q 740 96 880 128 Q 1020 152 1160 122"
          fill="none"
          stroke="rgba(255,251,235,0.9)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {/* Gold nuggets sprinkled inside the letters */}
        <circle cx="170" cy="110" r="4" fill="#FCD34D" />
        <circle cx="420" cy="145" r="3" fill="#FBBF24" />
        <circle cx="720" cy="108" r="4.5" fill="#FCD34D" />
        <circle cx="980" cy="140" r="3.5" fill="#FBBF24" />
      </g>

      {/* Subtle cracks across the stone (not masked — they go over the letters) */}
      <g stroke="rgba(0,0,0,0.55)" strokeWidth="0.8" fill="none" strokeLinecap="round">
        <path d="M 240 70 L 252 110 L 245 170" />
        <path d="M 600 60 L 612 110 L 605 160 L 620 200" />
        <path d="M 950 80 L 964 120 L 958 170" />
      </g>

      {/* Tiny gem highlight in the dot/serif of the I — replaces nothing, just decorative top corner */}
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
