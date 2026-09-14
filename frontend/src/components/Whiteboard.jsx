import { useCallback, useEffect, useRef, useState } from "react";
import { Trash2, X } from "lucide-react";

const COLORS = ["#f8fafc", "#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#a855f7"];
const WIDTHS = [2, 4, 8];

/**
 * Shared drawing surface. Every stroke segment is broadcast over the socket
 * as it's drawn and replayed on everyone else's canvas — same board for
 * the whole meeting, not a local-only scratchpad.
 */
export default function Whiteboard({ strokes, onStroke, onClear, onClose }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const drawing = useRef(false);
  const lastPoint = useRef(null);
  const [color, setColor] = useState(COLORS[0]);
  const [width, setWidth] = useState(WIDTHS[1]);
  const drawnCount = useRef(0);

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const { width: w, height: h } = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    // A resize wipes the bitmap, so replay everything we've got so far.
    drawnCount.current = 0;
    drawAllStrokes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function drawSegment(ctx, seg) {
    ctx.strokeStyle = seg.color;
    ctx.lineWidth = seg.width;
    ctx.beginPath();
    ctx.moveTo(seg.x1 * ctx.canvas.clientWidth, seg.y1 * ctx.canvas.clientHeight);
    ctx.lineTo(seg.x2 * ctx.canvas.clientWidth, seg.y2 * ctx.canvas.clientHeight);
    ctx.stroke();
  }

  function drawAllStrokes() {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    strokes.forEach((seg) => drawSegment(ctx, seg));
    drawnCount.current = strokes.length;
  }

  // Redraw only the new segments as they arrive, instead of clearing and
  // replaying the whole history on every stroke (cheap even with lots of drawing).
  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    if (strokes.length < drawnCount.current) {
      // Board was cleared out from under us.
      ctx.clearRect(0, 0, ctx.canvas.clientWidth, ctx.canvas.clientHeight);
      drawnCount.current = 0;
    }
    for (let i = drawnCount.current; i < strokes.length; i++) {
      drawSegment(ctx, strokes[i]);
    }
    drawnCount.current = strokes.length;
  }, [strokes]);

  useEffect(() => {
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    return () => window.removeEventListener("resize", resizeCanvas);
  }, [resizeCanvas]);

  function getRelativePoint(e) {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: (clientX - rect.left) / rect.width, y: (clientY - rect.top) / rect.height };
  }

  function handleStart(e) {
    drawing.current = true;
    lastPoint.current = getRelativePoint(e);
  }

  function handleMove(e) {
    if (!drawing.current) return;
    const point = getRelativePoint(e);
    const seg = { x1: lastPoint.current.x, y1: lastPoint.current.y, x2: point.x, y2: point.y, color, width };
    const ctx = canvasRef.current.getContext("2d");
    drawSegment(ctx, seg);
    drawnCount.current += 1;
    onStroke(seg);
    lastPoint.current = point;
  }

  function handleEnd() {
    drawing.current = false;
    lastPoint.current = null;
  }

  function handleClear() {
    const ctx = canvasRef.current?.getContext("2d");
    ctx?.clearRect(0, 0, ctx.canvas.clientWidth, ctx.canvas.clientHeight);
    drawnCount.current = 0;
    onClear();
  }

  return (
    <div
      className="stack"
      style={{
        width: "100%", height: "100%", background: "var(--surface-container)",
        border: "1px solid var(--border)", borderRadius: 16, overflow: "hidden",
      }}
    >
      <div className="row" style={{ justifyContent: "space-between", padding: "10px 14px", borderBottom: "1px solid var(--border)" }}>
        <div className="row gap-3">
          {COLORS.map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              aria-label={`Use ${c} pen`}
              style={{
                width: 22, height: 22, borderRadius: "50%", background: c,
                border: color === c ? "2px solid white" : "2px solid transparent",
                boxShadow: color === c ? "0 0 0 2px var(--primary)" : "none",
              }}
            />
          ))}
          <div style={{ width: 1, height: 20, background: "var(--border)", margin: "0 4px" }} />
          {WIDTHS.map((w) => (
            <button
              key={w}
              onClick={() => setWidth(w)}
              aria-label={`${w}px pen`}
              className="row"
              style={{
                width: 28, height: 28, borderRadius: 8, justifyContent: "center",
                background: width === w ? "var(--surface-container-high)" : "transparent",
              }}
            >
              <span style={{ width: w + 2, height: w + 2, borderRadius: "50%", background: "var(--text)", display: "inline-block" }} />
            </button>
          ))}
        </div>
        <div className="row gap-2">
          <button className="btn btn-secondary btn-sm" onClick={handleClear}>
            <Trash2 size={14} /> Clear
          </button>
          {onClose && (
            <button className="btn-icon" style={{ width: 32, height: 32 }} onClick={onClose} aria-label="Close whiteboard">
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      <div ref={containerRef} style={{ flex: 1, position: "relative", touchAction: "none" }}>
        <canvas
          ref={canvasRef}
          onMouseDown={handleStart}
          onMouseMove={handleMove}
          onMouseUp={handleEnd}
          onMouseLeave={handleEnd}
          onTouchStart={handleStart}
          onTouchMove={handleMove}
          onTouchEnd={handleEnd}
          style={{ position: "absolute", inset: 0, cursor: "crosshair", background: "var(--surface-container-lowest)" }}
        />
      </div>
    </div>
  );
}
