import { useState, useRef, useCallback } from "react";

// Themed game tooltip. Position is `fixed` so it escapes overflow:auto containers.
// followCursorY: when true, the vertical position tracks the mouse cursor.
export function Tip({ children, content, placement = "top", className = "", followCursorY = false }) {
  const [show, setShow] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const ref = useRef(null);

  const computePos = useCallback((mouseY) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    let top, left;
    if (placement === "right") {
      top = followCursorY && mouseY != null ? mouseY : r.top + r.height / 2;
      left = r.right + 8;
    } else if (placement === "left") {
      top = followCursorY && mouseY != null ? mouseY : r.top + r.height / 2;
      left = r.left - 8;
    } else if (placement === "bottom") {
      top = r.bottom + 8;
      left = r.left + r.width / 2;
    } else {
      top = r.top - 8;
      left = r.left + r.width / 2;
    }
    setPos({ top, left });
  }, [placement, followCursorY]);

  const onEnter = (e) => { computePos(e.clientY); setShow(true); };
  const onMove = (e) => { if (followCursorY) computePos(e.clientY); };
  const onLeave = () => setShow(false);

  let transform = "translate(-50%, -100%)";
  if (placement === "bottom") transform = "translate(-50%, 0)";
  else if (placement === "right") transform = "translate(0, -50%)";
  else if (placement === "left") transform = "translate(-100%, -50%)";

  return (
    <div
      ref={ref}
      className={`relative inline-flex ${className}`}
      onMouseEnter={onEnter}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
    >
      {children}
      {show && (
        <div
          className="fixed z-[100] pointer-events-none"
          style={{ top: pos.top, left: pos.left, transform }}
        >
          <div className="ttip-panel">{content}</div>
        </div>
      )}
    </div>
  );
}
