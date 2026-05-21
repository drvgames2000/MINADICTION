import { useEffect, useState } from "react";

// Render short-lived particle sparks at given positions in screen coords.
let nextId = 1;

export function SparkLayer({ sparks, onDone }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-50">
      {sparks.map((s) => (
        <Spark key={s.id} {...s} onDone={() => onDone(s.id)} />
      ))}
    </div>
  );
}

function Spark({ id, x, y, color, onDone }) {
  // Generate 7 particles flying outward from (x,y)
  const [parts] = useState(() =>
    Array.from({ length: 7 }).map((_, i) => {
      const angle = (Math.PI * 2 * i) / 7 + Math.random() * 0.5;
      const dist = 18 + Math.random() * 22;
      return { dx: Math.cos(angle) * dist, dy: Math.sin(angle) * dist, delay: Math.random() * 60 };
    })
  );

  useEffect(() => {
    const t = setTimeout(() => onDone(), 700);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <>
      {parts.map((p, i) => (
        <span
          key={i}
          className="absolute spark-particle"
          style={{
            left: x,
            top: y,
            background: color,
            boxShadow: `0 0 8px ${color}`,
            "--dx": `${p.dx}px`,
            "--dy": `${p.dy}px`,
            animationDelay: `${p.delay}ms`,
          }}
        />
      ))}
    </>
  );
}

export function makeSpark(x, y, color) {
  return { id: nextId++, x, y, color };
}
