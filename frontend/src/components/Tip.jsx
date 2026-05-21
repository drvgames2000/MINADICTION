import { useState, useRef, useCallback, useEffect } from "react";

// Themed game tooltip with `position: fixed`. When followCursor=true, the
// tooltip tracks the mouse position via a document-level mousemove listener
// (avoids edge cases where React synthetic events miss some movements over
// nested children).
export function Tip({ children, content, placement = "top", className = "", followCursor = false, followCursorY = false }) {
  const [show, setShow] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const ref = useRef(null);

  const computeAnchorPos = useCallback(() => {
    const el = ref.current;
    if (!el) return { top: 0, left: 0 };
    const r = el.getBoundingClientRect();
    if (placement === "right")  return { top: r.top + r.height / 2, left: r.right + 8 };
    if (placement === "left")   return { top: r.top + r.height / 2, left: r.left - 8 };
    if (placement === "bottom") return { top: r.bottom + 8, left: r.left + r.width / 2 };
    return { top: r.top - 8, left: r.left + r.width / 2 };
  }, [placement]);

  // Document-level mousemove while shown — guarantees the tooltip keeps up
  // with the cursor even over nested children that might consume React events.
  useEffect(() => {
    if (!show) return;
    if (!followCursor && !followCursorY) return;
    const handler = (e) => {
      if (followCursor) {
        setPos({ top: e.clientY, left: e.clientX + 16 });
      } else if (followCursorY) {
        const anchor = computeAnchorPos();
        setPos({ top: e.clientY, left: anchor.left });
      }
    };
    document.addEventListener("mousemove", handler);
    return () => document.removeEventListener("mousemove", handler);
  }, [show, followCursor, followCursorY, computeAnchorPos]);

  const onEnter = (e) => {
    if (followCursor) {
      setPos({ top: e.clientY, left: e.clientX + 16 });
    } else if (followCursorY) {
      const anchor = computeAnchorPos();
      setPos({ top: e.clientY, left: anchor.left });
    } else {
      setPos(computeAnchorPos());
    }
    setShow(true);
  };
  const onLeave = () => setShow(false);

  let transform = "translate(-50%, -100%)";
  if (placement === "bottom") transform = "translate(-50%, 0)";
  else if (placement === "right") transform = "translate(0, -50%)";
  else if (placement === "left") transform = "translate(-100%, -50%)";
  if (followCursor) transform = "translate(0, -50%)";

  return (
    <div
      ref={ref}
      className={`tip-wrap ${className}`}
      onMouseEnter={onEnter}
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
