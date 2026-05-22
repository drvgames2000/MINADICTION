// Relic SVG art — unlocked has detail; locked shows black silhouette.
export function RelicArt({ relicId, locked = false, size = 80 }) {
  switch (relicId) {
    case "super_coal_pickaxe": return <SuperCoalPickaxe locked={locked} size={size} />;
    case "copper_gear":        return <CopperGear locked={locked} size={size} />;
    case "knowledge_helmet":   return <KnowledgeHelmet locked={locked} size={size} />;
    case "gran_beta":          return <GranBeta locked={locked} size={size} />;
    default: return null;
  }
}

// ---------- 1. SUPER COAL PICKAXE ----------
function SuperCoalPickaxe({ locked, size }) {
  if (locked) {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100">
        <g fill="#000" stroke="#000" strokeWidth="2" strokeLinejoin="round">
          {/* Pickaxe head (wide arc) */}
          <path d="M 8 28 Q 50 8 92 28 L 84 36 Q 50 22 16 36 Z" />
          {/* Handle vertical down */}
          <rect x="46" y="32" width="8" height="58" rx="2" />
          {/* Pommel */}
          <rect x="42" y="86" width="16" height="8" rx="2" />
        </g>
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <defs>
        <linearGradient id="pk-head" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F5F5F5" />
          <stop offset="40%" stopColor="#A8A29E" />
          <stop offset="100%" stopColor="#1F2937" />
        </linearGradient>
        <linearGradient id="pk-handle" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#3D2415" />
          <stop offset="50%" stopColor="#8B5A2B" />
          <stop offset="100%" stopColor="#3D2415" />
        </linearGradient>
        <radialGradient id="pk-coal" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#71717A" />
          <stop offset="60%" stopColor="#27272A" />
          <stop offset="100%" stopColor="#000" />
        </radialGradient>
        <radialGradient id="pk-glint" cx="50%" cy="40%" r="50%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.85)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </radialGradient>
      </defs>

      {/* HEAD — classic horizontal pickaxe head with two pointed ends */}
      <path
        d="M 6 26 Q 26 14 50 22 Q 74 14 94 26 L 88 34 Q 70 24 50 30 Q 30 24 12 34 Z"
        fill="url(#pk-head)"
        stroke="#0F172A"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Sharp tips highlight */}
      <polyline points="6,26 14,26 12,32" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.2" />
      <polyline points="94,26 86,26 88,32" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.2" />

      {/* Center socket where handle meets head */}
      <rect x="42" y="22" width="16" height="14" rx="2" fill="#374151" stroke="#0F172A" strokeWidth="1" />
      <rect x="44" y="24" width="12" height="3" fill="rgba(255,255,255,0.18)" />

      {/* Coal lump embedded in the center of the head */}
      <ellipse cx="50" cy="27" rx="6" ry="4" fill="url(#pk-coal)" stroke="#000" strokeWidth="0.7" />
      <circle cx="48" cy="26" r="1" fill="rgba(255,255,255,0.5)" />

      {/* HANDLE — vertical wooden shaft */}
      <rect x="45" y="34" width="10" height="56" rx="2" fill="url(#pk-handle)" stroke="#1F1208" strokeWidth="1.2" />
      {/* Wood grain */}
      <line x1="47" y1="38" x2="47" y2="88" stroke="rgba(0,0,0,0.4)" strokeWidth="0.7" />
      <line x1="51" y1="38" x2="51" y2="88" stroke="rgba(255,255,255,0.15)" strokeWidth="0.7" />
      <line x1="53" y1="38" x2="53" y2="88" stroke="rgba(0,0,0,0.35)" strokeWidth="0.7" />
      {/* Handle wrap (leather grip) */}
      <rect x="44" y="50" width="12" height="16" rx="1" fill="#1F1208" />
      <line x1="44" y1="54" x2="56" y2="54" stroke="rgba(255,255,255,0.15)" strokeWidth="0.6" />
      <line x1="44" y1="58" x2="56" y2="58" stroke="rgba(255,255,255,0.15)" strokeWidth="0.6" />
      <line x1="44" y1="62" x2="56" y2="62" stroke="rgba(255,255,255,0.15)" strokeWidth="0.6" />

      {/* Coal nuggets on lower handle */}
      <ellipse cx="50" cy="74" rx="3" ry="2.5" fill="url(#pk-coal)" stroke="#000" strokeWidth="0.5" />
      <circle cx="49" cy="73" r="0.7" fill="rgba(255,255,255,0.55)" />

      {/* Pommel */}
      <rect x="42" y="88" width="16" height="6" rx="1.5" fill="#3D2415" stroke="#1F1208" strokeWidth="1" />
      <rect x="43" y="89" width="14" height="1.2" fill="rgba(255,255,255,0.25)" />

      {/* Glint on head */}
      <ellipse cx="70" cy="24" rx="6" ry="2" fill="url(#pk-glint)" />
    </svg>
  );
}

// ---------- 2. COPPER GEAR ----------
function CopperGear({ locked, size }) {
  // 8-tooth gear, copper-toned
  const teeth = 8;
  const outer = 44;
  const inner = 36;
  const toothWidth = 0.20; // fraction of slot
  const pts = [];
  for (let i = 0; i < teeth * 2; i++) {
    const ang = (i / (teeth * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? outer : inner;
    // make teeth more square: pad the tooth segment
    const useR = (i % 2 === 0) ? outer : inner;
    pts.push(`${50 + Math.cos(ang) * useR},${50 + Math.sin(ang) * useR}`);
  }
  // Build proper "square tooth" gear path: 8 teeth with flat tops
  const buildSquareGear = () => {
    const segs = teeth * 2; // 16 alternations
    const halfArc = (Math.PI * 2) / (teeth * 4); // half slot width
    const path = [];
    for (let i = 0; i < segs; i++) {
      const baseAng = (i / segs) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? outer : inner;
      const a1 = baseAng - halfArc;
      const a2 = baseAng + halfArc;
      const p1 = [50 + Math.cos(a1) * r, 50 + Math.sin(a1) * r];
      const p2 = [50 + Math.cos(a2) * r, 50 + Math.sin(a2) * r];
      if (i === 0) path.push(`M ${p1[0].toFixed(2)} ${p1[1].toFixed(2)}`);
      else path.push(`L ${p1[0].toFixed(2)} ${p1[1].toFixed(2)}`);
      path.push(`L ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`);
    }
    path.push("Z");
    return path.join(" ");
  };
  const gearD = buildSquareGear();

  if (locked) {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100">
        <path d={gearD} fill="#000" stroke="#000" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="50" cy="50" r="11" fill="#000" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <defs>
        <radialGradient id="cg-body" cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#FBA372" />
          <stop offset="40%" stopColor="#D97742" />
          <stop offset="100%" stopColor="#6B2D14" />
        </radialGradient>
        <radialGradient id="cg-hole" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#1F1208" />
          <stop offset="100%" stopColor="#3D1F0D" />
        </radialGradient>
        <linearGradient id="cg-rim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(255,255,255,0.4)" />
          <stop offset="50%" stopColor="rgba(255,255,255,0)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.4)" />
        </linearGradient>
      </defs>

      {/* Outer gear body */}
      <path d={gearD} fill="url(#cg-body)" stroke="#3D1F0D" strokeWidth="1.5" strokeLinejoin="round" />
      {/* Subtle bevel */}
      <path d={gearD} fill="url(#cg-rim)" opacity="0.6" />

      {/* Tooth highlights (top of each tooth) */}
      {Array.from({ length: teeth }).map((_, k) => {
        const ang = (k / teeth) * Math.PI * 2 - Math.PI / 2;
        const x = 50 + Math.cos(ang) * (outer - 2);
        const y = 50 + Math.sin(ang) * (outer - 2);
        return <circle key={k} cx={x} cy={y} r="1.2" fill="rgba(255,237,213,0.9)" />;
      })}

      {/* Inner ring */}
      <circle cx="50" cy="50" r="26" fill="none" stroke="#6B2D14" strokeWidth="1" />
      <circle cx="50" cy="50" r="22" fill="#A85A2C" stroke="#6B2D14" strokeWidth="1" />

      {/* Spokes (3 angled) */}
      {[0, 60, 120].map((deg) => (
        <g key={deg} transform={`rotate(${deg} 50 50)`}>
          <rect x="48" y="22" width="4" height="20" rx="1" fill="#6B2D14" />
          <rect x="48.5" y="22.5" width="1" height="19" fill="rgba(255,237,213,0.4)" />
        </g>
      ))}

      {/* Center hex bolt */}
      <polygon
        points="50,40 58.66,45 58.66,55 50,60 41.34,55 41.34,45"
        fill="url(#cg-hole)"
        stroke="#1F1208"
        strokeWidth="1.2"
      />
      <polygon
        points="50,44 56.06,47.5 56.06,52.5 50,56 43.94,52.5 43.94,47.5"
        fill="#0F0805"
      />
      <circle cx="50" cy="50" r="2" fill="#D97742" />

      {/* Glint */}
      <ellipse cx="38" cy="36" rx="6" ry="3" fill="rgba(255,237,213,0.45)" transform="rotate(-30 38 36)" />
    </svg>
  );
}

// ---------- 3. KNOWLEDGE HELMET ----------
function KnowledgeHelmet({ locked, size }) {
  if (locked) {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100">
        <g fill="#000" stroke="#000" strokeWidth="2" strokeLinejoin="round">
          {/* Helmet dome */}
          <path d="M 14 62 Q 14 26 50 22 Q 86 26 86 62 L 80 70 L 20 70 Z" />
          {/* Brim */}
          <path d="M 8 62 L 14 58 L 86 58 L 92 62 L 86 72 L 14 72 Z" />
          {/* Lamp */}
          <rect x="42" y="30" width="16" height="10" rx="2" />
        </g>
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <defs>
        <linearGradient id="kh-dome" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
        <linearGradient id="kh-brim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#92400E" />
          <stop offset="100%" stopColor="#451A03" />
        </linearGradient>
        <radialGradient id="kh-lamp" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="40%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </radialGradient>
        <radialGradient id="kh-beam" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(254,243,199,0.85)" />
          <stop offset="100%" stopColor="rgba(254,243,199,0)" />
        </radialGradient>
      </defs>

      {/* Beam of light projected forward (decorative) */}
      <path d="M 50 38 L 8 8 L 8 22 Z" fill="url(#kh-beam)" opacity="0.85" />
      <path d="M 50 38 L 92 8 L 92 22 Z" fill="url(#kh-beam)" opacity="0.85" />

      {/* Helmet dome */}
      <path
        d="M 14 64 Q 14 24 50 20 Q 86 24 86 64 Z"
        fill="url(#kh-dome)"
        stroke="#3D1F0D"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Dome ridge */}
      <path d="M 50 20 L 50 64" stroke="#451A03" strokeWidth="2" />
      <path d="M 50 20 L 50 64" stroke="rgba(255,251,235,0.4)" strokeWidth="0.8" />

      {/* Side stripes */}
      <path d="M 24 30 Q 24 56 30 64" fill="none" stroke="rgba(255,251,235,0.35)" strokeWidth="1.5" />
      <path d="M 76 30 Q 76 56 70 64" fill="none" stroke="rgba(255,251,235,0.35)" strokeWidth="1.5" />

      {/* Brim (front lip) */}
      <path
        d="M 8 64 L 14 60 L 86 60 L 92 64 L 86 74 L 14 74 Z"
        fill="url(#kh-brim)"
        stroke="#1F0A02"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Brim highlight */}
      <path d="M 14 60 L 86 60 L 88 62 L 12 62 Z" fill="rgba(255,251,235,0.4)" />

      {/* Headlamp housing */}
      <rect x="40" y="30" width="20" height="14" rx="2.5" fill="#1F0A02" stroke="#451A03" strokeWidth="1.2" />
      {/* Lamp lens */}
      <circle cx="50" cy="37" r="6" fill="url(#kh-lamp)" stroke="#92400E" strokeWidth="1" />
      <circle cx="48" cy="35" r="2" fill="rgba(255,255,255,0.9)" />
      {/* Lamp screws */}
      <circle cx="43" cy="33" r="0.9" fill="#451A03" />
      <circle cx="57" cy="33" r="0.9" fill="#451A03" />
      <circle cx="43" cy="41" r="0.9" fill="#451A03" />
      <circle cx="57" cy="41" r="0.9" fill="#451A03" />

      {/* Book/wisdom emblem on the side of the dome */}
      <g transform="translate(50 54)">
        <rect x="-6" y="-4" width="12" height="8" rx="0.5" fill="#FFFBEB" stroke="#451A03" strokeWidth="0.8" />
        <line x1="0" y1="-4" x2="0" y2="4" stroke="#451A03" strokeWidth="0.6" />
        <line x1="-4" y1="-1.5" x2="-1" y2="-1.5" stroke="#92400E" strokeWidth="0.5" />
        <line x1="-4" y1="0" x2="-1" y2="0" stroke="#92400E" strokeWidth="0.5" />
        <line x1="1" y1="-1.5" x2="4" y2="-1.5" stroke="#92400E" strokeWidth="0.5" />
        <line x1="1" y1="0" x2="4" y2="0" stroke="#92400E" strokeWidth="0.5" />
      </g>

      {/* Top sparkle */}
      <g transform="translate(50 22)">
        <path d="M 0 -4 L 0.7 -0.7 L 4 0 L 0.7 0.7 L 0 4 L -0.7 0.7 L -4 0 L -0.7 -0.7 Z" fill="#FFFBEB" opacity="0.9" />
      </g>
    </svg>
  );
}


// ---------- 4. GRAN BETA (greek β with the 4 heavy-metal bands) ----------
function GranBeta({ locked, size }) {
  // Path of a stylized Greek beta — vertical stem on the left, with two lobes on the right.
  // We render it as a "thick" outline filled with a 4-band gradient (iron, silver, gold, platinum).
  // Outline path (stroke gives the thickness).
  const betaOutline = "M 36 88 L 36 18 Q 36 12 42 12 L 60 12 Q 76 12 76 28 Q 76 40 64 44 Q 80 46 80 60 Q 80 78 60 78 L 36 78";
  if (locked) {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100">
        <g fill="none" stroke="#000" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round">
          <path d={betaOutline} />
        </g>
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <defs>
        {/* 4-stop vertical gradient: iron (top), silver, gold, platinum (bottom) */}
        <linearGradient id="gb-bands" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="#A8A29E" /> {/* iron */}
          <stop offset="25%"  stopColor="#5C5751" />
          <stop offset="26%"  stopColor="#F1F5F9" /> {/* silver */}
          <stop offset="50%"  stopColor="#94A3B8" />
          <stop offset="51%"  stopColor="#FBBF24" /> {/* gold */}
          <stop offset="75%"  stopColor="#B45309" />
          <stop offset="76%"  stopColor="#E0F2FE" /> {/* platinum */}
          <stop offset="100%" stopColor="#7DD3FC" />
        </linearGradient>
        <linearGradient id="gb-hi" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%"   stopColor="rgba(255,255,255,0.55)" />
          <stop offset="50%"  stopColor="rgba(255,255,255,0)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.35)" />
        </linearGradient>
        <filter id="gb-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="0.8" />
        </filter>
      </defs>

      {/* Outer dark stroke for definition */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={betaOutline} stroke="#0F172A" strokeWidth="16" />
        {/* Main bands (4 metals) */}
        <path d={betaOutline} stroke="url(#gb-bands)" strokeWidth="13" />
        {/* Inner highlight */}
        <path d={betaOutline} stroke="url(#gb-hi)" strokeWidth="6" opacity="0.7" />
      </g>

      {/* Band separators (thin dark lines crossing the stem) */}
      <line x1="28" y1="32" x2="44" y2="32" stroke="rgba(0,0,0,0.7)" strokeWidth="1" />
      <line x1="28" y1="50" x2="44" y2="50" stroke="rgba(0,0,0,0.7)" strokeWidth="1" />
      <line x1="28" y1="68" x2="44" y2="68" stroke="rgba(0,0,0,0.7)" strokeWidth="1" />

      {/* Tiny metal dots flanking the stem to underline the 4 metals */}
      <circle cx="20" cy="22"  r="2.5" fill="#A8A29E" stroke="#0F172A" strokeWidth="0.6" />
      <circle cx="20" cy="40"  r="2.5" fill="#F1F5F9" stroke="#0F172A" strokeWidth="0.6" />
      <circle cx="20" cy="58"  r="2.5" fill="#FBBF24" stroke="#0F172A" strokeWidth="0.6" />
      <circle cx="20" cy="76"  r="2.5" fill="#E0F2FE" stroke="#0F172A" strokeWidth="0.6" />
      {/* Faint glow on dots */}
      <circle cx="20" cy="22" r="0.7" fill="rgba(255,255,255,0.9)" />
      <circle cx="20" cy="40" r="0.7" fill="rgba(255,255,255,0.95)" />
      <circle cx="20" cy="58" r="0.7" fill="rgba(255,255,255,0.85)" />
      <circle cx="20" cy="76" r="0.7" fill="rgba(255,255,255,0.95)" />

      {/* Speed lines suggesting the buff */}
      <path d="M 86 22 L 96 18" stroke="#FBBF24" strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
      <path d="M 86 50 L 98 48" stroke="#F1F5F9" strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
      <path d="M 86 78 L 96 82" stroke="#7DD3FC" strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
    </svg>
  );
}
