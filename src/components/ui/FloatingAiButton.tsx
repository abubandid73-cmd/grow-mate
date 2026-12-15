import React, { useRef, useState } from 'react';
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

/** Height of the bottom navigation and its gap to the screen edge (BottomNavigation.tsx). */
const NAV_CLEARANCE = '(max(14px, env(safe-area-inset-bottom)) + 90px)';

/** A spot the person dragged the button to, or null for the default one. */
function loadSpot(): Spot | null {
  try {
    const s = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (s && Number.isFinite(s.x) && Number.isFinite(s.y)) {
      return { x: Math.min(1, Math.max(0, s.x)), y: Math.min(1, Math.max(0, s.y)) };
    }
  } catch {
    // ignore a broken saved position
  }
  return null;
}

/**
 * Round AI button that floats over the screen. Drag it anywhere; the spot is remembered.
 * A tap (no drag) calls onOpen.
 */
export const FloatingAiButton: React.FC<{ onOpen: () => void; label: string }> = ({ onOpen, label }) => {
  const ref = useRef<HTMLButtonElement>(null);
  const [spot, setSpot] = useState<Spot | null>(loadSpot);
  const drag = useRef<{
    id: number;
    startX: number;
    startY: number;
    left: number;
    top: number;
    freeW: number;
    freeH: number;
    moved: boolean;
  } | null>(null);
  const [live, setLive] = useState<{ left: number; top: number } | null>(null);

  // The resting spot is plain CSS (a share of the parent's free space), so the very first
  // frame is already in place on any phone. Measuring the screen first and then moving the
  // button made it come down from the top-left corner on some Android WebViews.
  // By default it sits at the right edge just above the navigation on every screen height, so it
  // never lands on the check-in card in the middle of Home.
  const restLeft = `calc(${MARGIN}px + ${spot?.x ?? 1} * (100% - ${SIZE + MARGIN * 2}px))`;
  const restTop = spot
    ? `calc(${MARGIN}px + ${spot.y} * (100% - ${SIZE + MARGIN * 2}px))`
    : `calc(100% - ${NAV_CLEARANCE} - ${MARGIN + SIZE}px)`;

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const parent = ref.current?.offsetParent as HTMLElement | null;
    const freeW = Math.max(0, (parent?.clientWidth || 0) - SIZE - MARGIN * 2);
    const freeH = Math.max(0, (parent?.clientHeight || 0) - SIZE - MARGIN * 2);
    drag.current = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      left: ref.current?.offsetLeft ?? MARGIN + (spot?.x ?? 1) * freeW,
      top: ref.current?.offsetTop ?? MARGIN + (spot?.y ?? 1) * freeH,
      freeW,
      freeH,
      moved: false,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved && Math.hypot(dx, dy) < TAP_SLOP) return;
    d.moved = true;
    setLive({
      left: Math.min(MARGIN + d.freeW, Math.max(MARGIN, d.left + dx)),
      top: Math.min(MARGIN + d.freeH, Math.max(MARGIN, d.top + dy)),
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
        x: d.freeW ? (live.left - MARGIN) / d.freeW : 1,
        y: d.freeH ? (live.top - MARGIN) / d.freeH : 1,
      };
      setSpot(next);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // the spot is only a convenience
      }
    }
    setLive(null);
  };

  const onPointerCancel = () => {
    drag.current = null;
    setLive(null);
  };

  // Only the press effect animates, never left/top.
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
      className={`gm-float absolute z-40 rounded-full flex items-center justify-center text-white select-none touch-none ${
        live ? 'scale-110' : 'transition-transform duration-200 active:scale-95'
      }`}
      style={{
        left: live ? live.left : restLeft,
        top: live ? live.top : restTop,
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
