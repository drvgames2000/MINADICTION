import { MineralIcon } from "./MineralIcon";

// Scattered decorative minerals (cover art) for auth screens.
// Hardcoded positions for deterministic, balanced layout.
const SCATTER = [
  { mineral: "diamond",    top: "8%",  left: "6%",  size: 80,  rot: -12, opacity: 0.5 },
  { mineral: "ruby",       top: "18%", left: "78%", size: 70,  rot: 18,  opacity: 0.55 },
  { mineral: "emerald",    top: "5%",  left: "42%", size: 60,  rot: -5,  opacity: 0.45 },
  { mineral: "gold",       top: "32%", left: "12%", size: 90,  rot: 22,  opacity: 0.55 },
  { mineral: "silver",     top: "40%", left: "88%", size: 55,  rot: -30, opacity: 0.4 },
  { mineral: "platinum",   top: "70%", left: "82%", size: 75,  rot: 8,   opacity: 0.45 },
  { mineral: "mythril",    top: "65%", left: "8%",  size: 70,  rot: 25,  opacity: 0.55 },
  { mineral: "alexandrite",top: "85%", left: "20%", size: 60,  rot: -18, opacity: 0.5 },
  { mineral: "blackopal",  top: "88%", left: "62%", size: 70,  rot: 12,  opacity: 0.55 },
  { mineral: "copper",     top: "55%", left: "30%", size: 50,  rot: -8,  opacity: 0.35 },
  { mineral: "iron",       top: "22%", left: "26%", size: 45,  rot: 35,  opacity: 0.3 },
  { mineral: "coal",       top: "78%", left: "92%", size: 50,  rot: 14,  opacity: 0.35 },
  { mineral: "ruby",       top: "92%", left: "5%",  size: 45,  rot: -25, opacity: 0.4 },
  { mineral: "diamond",    top: "60%", left: "58%", size: 40,  rot: 18,  opacity: 0.32 },
  { mineral: "gold",       top: "12%", left: "60%", size: 38,  rot: -16, opacity: 0.35 },
  { mineral: "emerald",    top: "48%", left: "48%", size: 42,  rot: 5,   opacity: 0.32 },
  { mineral: "mythril",    top: "30%", left: "92%", size: 38,  rot: -10, opacity: 0.4 },
  { mineral: "silver",     top: "76%", left: "44%", size: 38,  rot: 22,  opacity: 0.3 },
];

export function ScatteredMinerals() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {SCATTER.map((s, i) => (
        <div
          key={i}
          className="absolute"
          style={{
            top: s.top,
            left: s.left,
            transform: `translate(-50%, -50%) rotate(${s.rot}deg)`,
            opacity: s.opacity,
            filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.6))",
          }}
        >
          <MineralIcon mineral={s.mineral} size={s.size} />
        </div>
      ))}
    </div>
  );
}
