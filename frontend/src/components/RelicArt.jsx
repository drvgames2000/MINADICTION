// Relic SVG art — unlocked has detail; locked shows black silhouette.
export function RelicArt({ relicId, locked = false, size = 80 }) {
  switch (relicId) {
    case "super_coal_pickaxe": return <SuperCoalPickaxe locked={locked} size={size} />;
    case "copper_gear":        return <CopperGear locked={locked} size={size} />;
    case "knowledge_helmet":   return <KnowledgeHelmet locked={locked} size={size} />;
    case "gran_veta":          return <GranVeta locked={locked} size={size} />;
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


// ---------- 4. GRAN VETA (rocky ore vein with iron + silver + gold + platinum deposits) ----------
function GranVeta({ locked, size }) {
  // Irregular rocky chunk silhouette
  const rockPath = "M 14 32 Q 8 22 18 16 L 36 12 Q 52 8 66 14 L 84 18 Q 94 26 90 38 L 88 56 Q 92 70 82 80 L 64 88 Q 50 94 36 88 L 18 82 Q 6 72 12 60 L 14 32 Z";
  if (locked) {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100">
        <path d={rockPath} fill="#000" stroke="#000" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <defs>
        <linearGradient id="gv-rock" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%"   stopColor="#52525B" />
          <stop offset="50%"  stopColor="#3F3F46" />
          <stop offset="100%" stopColor="#1C1917" />
        </linearGradient>
        {/* Iron — bluish grey */}
        <radialGradient id="gv-iron" cx="40%" cy="35%" r="65%">
          <stop offset="0%"   stopColor="#E5E7EB" />
          <stop offset="50%"  stopColor="#A8A29E" />
          <stop offset="100%" stopColor="#3F3F46" />
        </radialGradient>
        {/* Silver — bright white-silver */}
        <radialGradient id="gv-silver" cx="40%" cy="35%" r="65%">
          <stop offset="0%"   stopColor="#FFFFFF" />
          <stop offset="50%"  stopColor="#F1F5F9" />
          <stop offset="100%" stopColor="#94A3B8" />
        </radialGradient>
        {/* Gold */}
        <radialGradient id="gv-gold" cx="40%" cy="35%" r="65%">
          <stop offset="0%"   stopColor="#FEF3C7" />
          <stop offset="50%"  stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#92400E" />
        </radialGradient>
        {/* Platinum — pale icy cyan */}
        <radialGradient id="gv-platinum" cx="40%" cy="35%" r="65%">
          <stop offset="0%"   stopColor="#FFFFFF" />
          <stop offset="50%"  stopColor="#E0F2FE" />
          <stop offset="100%" stopColor="#0E7490" />
        </radialGradient>
      </defs>

      {/* Rocky chunk body */}
      <path
        d={rockPath}
        fill="url(#gv-rock)"
        stroke="#0A0A0A"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Rock cracks */}
      <path d="M 22 30 L 38 38 L 30 52 L 46 60" fill="none" stroke="rgba(0,0,0,0.55)" strokeWidth="1" strokeLinecap="round" />
      <path d="M 64 24 L 58 36 L 72 44 L 64 58 L 76 66" fill="none" stroke="rgba(0,0,0,0.55)" strokeWidth="1" strokeLinecap="round" />
      <path d="M 32 70 L 50 78" fill="none" stroke="rgba(0,0,0,0.45)" strokeWidth="1" strokeLinecap="round" />
      {/* Rock highlights */}
      <path d="M 18 24 Q 30 18 44 18" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1" strokeLinecap="round" />
      <path d="M 72 20 Q 80 24 86 32" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="0.8" strokeLinecap="round" />

      {/* ─── 4 METAL DEPOSITS embedded in the rock ─── */}

      {/* IRON — top-left cluster of angular crystals */}
      <g>
        <polygon points="22,30 30,26 34,32 30,38 24,38 20,34" fill="url(#gv-iron)" stroke="#27272A" strokeWidth="0.8" strokeLinejoin="round" />
        <polygon points="30,38 36,36 38,42 32,44 28,42" fill="url(#gv-iron)" stroke="#27272A" strokeWidth="0.8" strokeLinejoin="round" />
        <polygon points="22,30 26,28 28,32 24,34" fill="rgba(255,255,255,0.5)" />
      </g>

      {/* SILVER — top-right shiny cluster */}
      <g>
        <polygon points="62,22 70,18 76,24 74,30 66,32 60,28" fill="url(#gv-silver)" stroke="#475569" strokeWidth="0.8" strokeLinejoin="round" />
        <polygon points="70,30 78,30 78,38 72,40 68,34" fill="url(#gv-silver)" stroke="#475569" strokeWidth="0.8" strokeLinejoin="round" />
        <polygon points="62,22 66,20 68,24 64,26" fill="rgba(255,255,255,0.85)" />
        <circle cx="74" cy="34" r="1.2" fill="rgba(255,255,255,0.9)" />
      </g>

      {/* GOLD — bottom-left nuggets */}
      <g>
        <ellipse cx="28" cy="62" rx="6" ry="5" fill="url(#gv-gold)" stroke="#78350F" strokeWidth="0.8" />
        <ellipse cx="36" cy="70" rx="5" ry="4" fill="url(#gv-gold)" stroke="#78350F" strokeWidth="0.8" />
        <ellipse cx="20" cy="68" rx="3.5" ry="3" fill="url(#gv-gold)" stroke="#78350F" strokeWidth="0.7" />
        <circle cx="26" cy="60" r="1.4" fill="rgba(255,251,235,0.9)" />
        <circle cx="35" cy="69" r="1" fill="rgba(255,251,235,0.85)" />
      </g>

      {/* PLATINUM — bottom-right pale crystals */}
      <g>
        <polygon points="58,62 66,60 70,66 68,72 60,74 54,68" fill="url(#gv-platinum)" stroke="#0E7490" strokeWidth="0.8" strokeLinejoin="round" />
        <polygon points="70,66 76,66 78,72 72,76 68,72" fill="url(#gv-platinum)" stroke="#0E7490" strokeWidth="0.8" strokeLinejoin="round" />
        <polygon points="58,62 62,60 64,64 60,66" fill="rgba(255,255,255,0.9)" />
        <circle cx="73" cy="71" r="1.1" fill="rgba(255,255,255,0.95)" />
      </g>

      {/* Tiny sparkles scattered over the metals */}
      <g fill="rgba(255,255,255,0.85)">
        <circle cx="26" cy="32" r="0.6" />
        <circle cx="67" cy="26" r="0.7" />
        <circle cx="32" cy="64" r="0.5" />
        <circle cx="64" cy="68" r="0.6" />
      </g>
    </svg>
  );
}

