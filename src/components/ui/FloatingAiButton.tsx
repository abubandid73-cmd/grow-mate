import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';

const STORAGE_KEY = 'aiBubblePosition';
const SIZE = 64;
const MARGIN = 12;
/** A press that moves less than this is a tap, not a drag. */
const TAP_SLOP = 8;

/** Position as a share of the free space, so it stays in place on any screen size. */
interface Spot {
  x: number;
  y: number;
}

function loadSpot(): Spot {
  try {
    const s = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (s && Number.isFinite(s.x) && Number.isFinite(s.y)) {
      return { x: Math.min(1, Math.max(0, s.x)), y: Math.min(1, Math.max(0, s.y)) };
    }
  } catch {
    // ignore a broken saved position
  }
  // Default: right edge, above the bottom navigation.
  return { x: 1, y: 0.78 };
}

/**
 * Round AI button that floats over the screen. Drag it anywhere; the spot is remembered.
 * A tap (no drag) calls onOpen.
 */
export const FloatingAiButton: React.FC<{ onOpen: () => void; label: string }> = ({ onOpen, label }) => {
  const ref = useRef<HTMLButtonElement>(null);
  const [spot, setSpot] = useState<Spot>(loadSpot);
  const [area, setArea] = useState({ w: 0, h: 0 });
  const drag = useRef<{ id: number; startX: number; startY: number; left: number; top: number; moved: boolean } | null>(null);
  const [live, setLive] = useState<{ left: number; top: number } | null>(null);

  // The free space is the parent box minus the button and a small margin on every side.
  const measure = useCallback(() => {
    const parent = ref.current?.offsetParent as HTMLElement | null;
    if (parent) setArea({ w: parent.clientWidth, h: parent.clientHeight });
  }, []);
  useLayoutEffect(measure, [measure]);
  useEffect(() => {
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);

  const freeW = Math.max(0, area.w - SIZE - MARGIN * 2);
  const freeH = Math.max(0, area.h - SIZE - MARGIN * 2);
  const left = live?.left ?? MARGIN + spot.x * freeW;
  const top = live?.top ?? MARGIN + spot.y * freeH;

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, startX: e.clientX, startY: e.clientY, left, top, moved: false };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved && Math.hypot(dx, dy) < TAP_SLOP) return;
    d.moved = true;
    setLive({
      left: Math.min(MARGIN + freeW, Math.max(MARGIN, d.left + dx)),
      top: Math.min(MARGIN + freeH, Math.max(MARGIN, d.top + dy)),
    });
  };

  const onPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.moved) {
      onOpen();
      return;
    }
    if (live) {
      const next = {
        x: freeW ? (live.left - MARGIN) / freeW : 1,
        y: freeH ? (live.top - MARGIN) / freeH : 0.78,
      };
      setSpot(next);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
    setLive(null);
  };

  const onPointerCancel = () => {
    drag.current = null;
    setLive(null);
  };

  // Only the press effect animates. Animating left/top made the button fly in from the
  // top-left corner each time Home mounted (it starts at 0,0 before the screen is measured).
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onOpen()}
      className={`absolute z-40 rounded-full flex items-center justify-center text-white select-none touch-none ${
        live ? 'scale-110' : 'transition-transform duration-200 active:scale-95'
      } ${area.w ? '' : 'invisible'}`}
      style={{
        left,
        top,
        width: SIZE,
        height: SIZE,
        background: 'linear-gradient(135deg, var(--blue), var(--accent))',
        boxShadow: '0 10px 30px -6px rgba(0,0,0,0.45)',
      }}
    >
      <Sparkles size={28} />
    </button>
  );
};
