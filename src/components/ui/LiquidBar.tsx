import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useTransform, useVelocity } from 'framer-motion';

export interface LiquidItem<T extends string> {
  id: T;
  /** Read aloud; also shown when `node` is missing. */
  label: string;
  node?: React.ReactNode;
  /** Slot width; without it the slots share the bar equally. */
  width?: number;
}

const FOLLOW = { type: 'spring', stiffness: 620, damping: 44, mass: 0.8 } as const;
const GLASS = { duration: 0.24, ease: [0.16, 1, 0.3, 1] } as const;
/** How much the lens enlarges what is under it, and how far it grows past the bar. */
const ZOOM = 1.14;
const GROW_X = 20;
const GROW_Y = 14;
const PAD = 6;

/**
 * Liquid glass switch. At rest a quiet pill marks the chosen item. Pressed, the pill becomes a clear lens
 * larger than the bar: it follows the finger, enlarges what is under it and splits colours at its edges.
 * The lens draws copies of the row (no backdrop refraction), so it looks the same in every Android WebView.
 */
export function LiquidBar<T extends string>({
  items,
  value,
  onSelect,
  height,
  className = '',
  scrollable,
}: {
  items: LiquidItem<T>[];
  value: T;
  onSelect: (id: T) => void;
  height: number;
  className?: string;
  /** Inside a scrolling page: a vertical swipe still scrolls it. */
  scrollable?: boolean;
}) {
  const bar = useRef<HTMLDivElement>(null);
  const slots = useRef(new Map<T, HTMLButtonElement>());
  const pressed = useRef(false);
  const handledAt = useRef(0);
  const placed = useRef(false);
  const [live, setLive] = useState(false);
  const [size, setSize] = useState(0);

  const center = useMotionValue(0);
  const width = useMotionValue(0);
  const glass = useMotionValue(0);
  const speed = useVelocity(center);

  const slot = (id: T) => {
    const el = slots.current.get(id);
    return el ? { c: el.offsetLeft + el.offsetWidth / 2, w: el.offsetWidth } : null;
  };
  const moveTo = (c: number, w: number) => {
    animate(center, c, FOLLOW);
    animate(width, w, FOLLOW);
  };
  const setGlass = (on: boolean, delay = 0) => {
    if (on) setLive(true);
    animate(glass, on ? 1 : 0, { ...GLASS, delay }).then(() => {
      if (!on && glass.get() === 0) setLive(false);
    });
  };
  const settle = (id: T) => {
    const s = slot(id);
    if (s) moveTo(s.c, s.w);
  };

  useLayoutEffect(() => {
    if (pressed.current) return;
    const s = slot(value);
    if (!s) return;
    if (!placed.current) {
      placed.current = true;
      center.jump(s.c);
      width.jump(s.w);
    } else if (Math.abs(center.get() - s.c) > 1) {
      if (!live) setGlass(true);
      settle(value);
      setGlass(false, 0.3);
    }
  }, [value]);

  useEffect(() => {
    const ro = new ResizeObserver(() => {
      setSize(bar.current?.offsetWidth || 0);
      const s = slot(value);
      if (!s || pressed.current || glass.get() > 0) return;
      center.jump(s.c);
      width.jump(s.w);
    });
    ro.observe(bar.current!);
    return () => ro.disconnect();
  }, [value]);

  const nearest = (x: number): LiquidItem<T> =>
    items.reduce((best, it) => (Math.abs((slot(it.id)?.c ?? 1e9) - x) < Math.abs((slot(best.id)?.c ?? 1e9) - x) ? it : best));
  const follow = (e: React.PointerEvent) => {
    const r = bar.current!.getBoundingClientRect();
    const x = e.clientX - r.left;
    const it = nearest(x);
    const s = slot(it.id);
    if (!s) return it;
    // Near the middle of an item the lens rests on it; between items it goes where the finger is.
    const off = x - s.c;
    const c = Math.abs(off) < s.w * 0.22 ? s.c : x;
    moveTo(Math.min(r.width - PAD - s.w / 2, Math.max(PAD + s.w / 2, c)), s.w);
    return it;
  };

  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pressed.current = true;
    setGlass(true);
    follow(e);
  };
  const up = (e: React.PointerEvent) => {
    if (!pressed.current) return;
    const it = follow(e);
    pressed.current = false;
    handledAt.current = performance.now();
    settle(it.id);
    setGlass(false, 0.16);
    if (it.id !== value) onSelect(it.id);
  };
  const cancel = () => {
    if (!pressed.current) return;
    pressed.current = false;
    settle(value);
    setGlass(false);
  };

  // Moving fast, the drop gets longer and thinner.
  const stretch = useTransform(speed, (v) => (glass.get() > 0 ? Math.min(0.16, Math.abs(v) / 9000) : 0));
  const scaleX = useTransform(stretch, (s) => 1 + s);
  const scaleY = useTransform(stretch, (s) => 1 - s * 0.55);
  const restX = useTransform([center, width], ([c, w]: number[]) => c - w / 2);
  const restOpacity = useTransform(glass, [0, 0.5], [1, 0]);
  const lensW = useTransform([width, glass], ([w, g]: number[]) => w + g * GROW_X);
  const lensH = useTransform(glass, (g) => height - PAD * 2 + g * (PAD * 2 + GROW_Y));
  const lensX = useTransform([center, lensW], ([c, w]: number[]) => c - w / 2);
  const lensY = useTransform(lensH, (h) => (height - h) / 2);
  const lensOpacity = useTransform(glass, [0, 0.45], [0, 1]);
  const copy = (extra: number) => ([c, w, g]: number[]) => {
    const z = 1 + g * (ZOOM - 1 + extra);
    return `translateX(${w / 2 - c * z}px) scale(${z})`;
  };
  const near = useTransform([center, lensW, glass], copy(0));
  const red = useTransform([center, lensW, glass], copy(0.045));
  const blue = useTransform([center, lensW, glass], copy(-0.055));
  const copyTop = useTransform(lensH, (h) => (h - height) / 2);

  const face = (it: LiquidItem<T>) => it.node ?? <span className="text-[16px] font-bold">{it.label}</span>;
  const box = (it: LiquidItem<T>) => (it.width ? { width: it.width, flex: 'none' } : undefined);
  const row = (
    <div className="gm-liquid-row flex h-full" style={{ padding: PAD, width: size }}>
      {items.map((it) => (
        <span key={it.id} className="flex-1 flex items-center justify-center" style={box(it)}>
          {face(it)}
        </span>
      ))}
    </div>
  );

  return (
    <div
      ref={bar}
      onPointerDown={down}
      onPointerMove={(e) => pressed.current && follow(e)}
      onPointerUp={up}
      onPointerCancel={cancel}
      className={`relative select-none ${className}`}
      style={{ height, touchAction: scrollable ? 'pan-y' : 'none' }}
    >
      {/* The bar's own glass is a layer of its own, so the lens can look through to the page. */}
      <div aria-hidden className="gm-glass absolute inset-0 rounded-full" />
      <motion.span
        aria-hidden
        className="gm-liquid-rest absolute left-0 rounded-full"
        style={{ x: restX, width, opacity: restOpacity, top: PAD, bottom: PAD }}
      />
      <div className="relative flex h-full" style={{ padding: PAD }}>
        {items.map((it) => (
          <button
            key={it.id}
            ref={(el) => {
              if (el) slots.current.set(it.id, el);
              else slots.current.delete(it.id);
            }}
            type="button"
            aria-label={it.node ? it.label : undefined}
            aria-current={it.id === value ? 'page' : undefined}
            // Fingers are handled above; this is for the keyboard and screen readers.
            onClick={() => performance.now() - handledAt.current > 500 && it.id !== value && onSelect(it.id)}
            className={`flex-1 min-w-0 rounded-full flex items-center justify-center transition-colors duration-200 ${
              it.id === value ? 'text-ink' : 'text-muted'
            }`}
            style={box(it)}
          >
            {face(it)}
          </button>
        ))}
      </div>

      {live && (
        <motion.div
          aria-hidden
          className="gm-lens absolute left-0 top-0 z-10 rounded-full overflow-hidden pointer-events-none"
          style={{ x: lensX, y: lensY, width: lensW, height: lensH, opacity: lensOpacity, scaleX, scaleY }}
        >
          <motion.div className="absolute left-0 origin-left" style={{ top: copyTop, height, transform: near }}>
            <div className="gm-lens-band absolute inset-0 rounded-full" />
            <div className="relative h-full text-ink">{row}</div>
          </motion.div>
          <div className="gm-lens-edge absolute inset-0">
            <motion.div className="absolute left-0 origin-left text-[#ff5a6e]" style={{ top: copyTop, height, transform: red }}>{row}</motion.div>
            <motion.div className="absolute left-0 origin-left text-[#4fc3ff]" style={{ top: copyTop, height, transform: blue }}>{row}</motion.div>
          </div>
          <div className="gm-lens-rim absolute inset-0 rounded-full" />
        </motion.div>
      )}
    </div>
  );
}
