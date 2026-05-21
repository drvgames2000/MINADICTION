import { useState, useRef, useCallback } from "react";

// Themed game tooltip with `position: fixed` (escapes overflow:auto containers).
// followCursor: tooltip tracks BOTH cursor X and Y (appears next to the pointer).
// followCursorY: only tracks cursor Y (X stays anchored to the trigger edge).
export function Tip({ children, content, placement = "top", className = "", followCursor = false, followCursorY = false }) {
  const [show, setShow] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const ref = useRef(null);

  const computePos = useCallback((mouseX, mouseY) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    let top, left;
    if (followCursor && mouseX != null) {
      top = mouseY;
      left = mouseX + 16; // offset to the right of the cursor
    } else if (placement === "right") {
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
  }, [placement, followCursor, followCursorY]);

  const onEnter = (e) => { computePos(e.clientX, e.clientY); setShow(true); };
  const onMove = (e) => { if (followCursor || followCursorY) computePos(e.clientX, e.clientY); };
  const onLeave = () => setShow(false);

  let transform = "translate(-50%, -100%)";
  if (placement === "bottom") transform = "translate(-50%, 0)";
  else if (placement === "right") transform = "translate(0, -50%)";
  else if (placement === "left") transform = "translate(-100%, -50%)";
  if (followCursor) transform = "translate(0, -50%)"; // anchor at left-center to cursor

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
