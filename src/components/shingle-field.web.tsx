import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

/** Course (row) height: roughly a shingle's exposed face, scaled down. */
const COURSE_HEIGHT = 30;
/** Darker band at the bottom of each course: the shadow it casts on the row below. */
const SHADOW_HEIGHT = 4;

export const ShingleColors = {
  /** Behind the orange call-to-action band. */
  orange: { tabs: ['#E8631A', '#DD5C16', '#EE681D', '#D85A15', '#E25F18'], deck: 'rgba(0, 0, 0, 0.12)', shadow: 'rgba(0, 0, 0, 0.22)' },
  /** Charcoal architectural shingles behind the dark hero. */
  charcoal: { tabs: ['#1C1C1C', '#212121', '#191919', '#252525', '#1E1E1E'], deck: '#0A0A0A', shadow: 'rgba(0, 0, 0, 0.55)' },
} as const;

export const TimberlineColors = [
  { name: 'Charcoal', tabs: ['#3A3B3D', '#2F3032', '#444548', '#35363A'] },
  { name: 'Pewter Gray', tabs: ['#6F7375', '#62666A', '#7C8083', '#585C60'] },
  { name: 'Slate', tabs: ['#55606A', '#49535C', '#626E78', '#404951'] },
  { name: 'Weathered Wood', tabs: ['#6B6257', '#5C544B', '#786E62', '#514A42'] },
  { name: 'Barkwood', tabs: ['#5A4A3E', '#4C3E34', '#685649', '#43362D'] },
  { name: 'Hickory', tabs: ['#7A5A3C', '#694C32', '#8A6846', '#5C422B'] },
] as const;

function seeded(seed: number) {
  let t = seed;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

type Tab = { left: number; width: number; color: string };

function buildCourse(row: number, width: number, tabColors: readonly string[]): Tab[] {
  const rand = seeded(row * 9973 + 17);
  const tabs: Tab[] = [];
  let x = -rand() * 80;
  while (x < width) {
    const w = 56 + Math.round(rand() * 84);
    tabs.push({ left: x, width: w, color: tabColors[Math.floor(rand() * tabColors.length)] });
    x += w;
  }
  return tabs;
}

const SWATCH_COURSES = 5;
const SWATCH_COURSE_HEIGHT = 22;
const SWATCH_W = 240;
const SWATCH_H = SWATCH_COURSES * SWATCH_COURSE_HEIGHT;

/**
 * Lightweight inline SVG shingle swatch (1 SVG instead of 46 nested RN Views).
 * Shrinks SSR HTML by ~45 KB and eliminates 270 static DOM nodes on the homepage.
 */
export function ShingleSwatch({ tabs, seed }: { tabs: readonly string[]; seed: number }) {
  const rand = seeded(seed * 7919 + 3);
  const rects: { x: number; y: number; w: number; color: string }[] = [];
  for (let course = 0; course < SWATCH_COURSES; course++) {
    let x = -Math.round(rand() * 40);
    const y = course * SWATCH_COURSE_HEIGHT;
    for (let i = 0; i < 8; i++) {
      const w = 34 + Math.round(rand() * 50);
      rects.push({ x, y, w, color: tabs[Math.floor(rand() * tabs.length)] });
      x += w + 2;
    }
  }
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${SWATCH_W} ${SWATCH_H}`}
      preserveAspectRatio="xMinYMin slice"
      style={{ width: '100%', height: SWATCH_H, display: 'block', borderRadius: 3, backgroundColor: '#0E0E0E' }}>
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={SWATCH_COURSE_HEIGHT - 3} fill={r.color} />
      ))}
      {Array.from({ length: SWATCH_COURSES }, (_, c) => (
        <rect key={`s${c}`} x={0} y={(c + 1) * SWATCH_COURSE_HEIGHT - 3} width={SWATCH_W} height={3} fill="rgba(0,0,0,0.4)" />
      ))}
    </svg>
  );
}

const STEP_Y = COURSE_HEIGHT - SHADOW_HEIGHT;
const ANIM_DUR = 360;

/**
 * Web-only canvas ShingleField:
 * - Zero react-native-reanimated / worklets dependency (cuts ~809 KB raw JS).
 * - 1 <canvas> per band instead of ~400–540 <Animated.View> nodes & compositor layers.
 * - Brief rAF lay-in animation from eave to ridge, then stops completely (0 CPU idle).
 */
export function ShingleField({ colors = ShingleColors.orange }: { colors?: (typeof ShingleColors)[keyof typeof ShingleColors] }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let visible = reduceMotion;
    let startedAt = 0;
    let settled = reduceMotion;
    let raf = 0;
    let courses: { y: number; tabs: Tab[] }[] = [];
    let maxEnd = 0;

    const rebuild = () => {
      const rect = wrap.getBoundingClientRect();
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      if (w <= 0 || h <= 0) return;
      if (w === width && h === height) return;
      width = w;
      height = h;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.ceil(h / STEP_Y) + 1;
      courses = [];
      maxEnd = 0;
      for (let fromEave = 0; fromEave < count; fromEave++) {
        const bottom = fromEave * STEP_Y - SHADOW_HEIGHT;
        const y = h - bottom - COURSE_HEIGHT;
        const tabs = buildCourse(fromEave, w, colors.tabs);
        courses.push({ y, tabs });
        const end = fromEave * 140 + Math.max(0, tabs.length - 1) * 22 + ANIM_DUR;
        if (end > maxEnd) maxEnd = end;
      }

      if (settled) {
        drawFrame(Infinity);
      } else if (visible) {
        schedule();
      }
    };

    const drawFrame = (elapsed: number) => {
      ctx.clearRect(0, 0, width, height);
      for (let row = 0; row < courses.length; row++) {
        const { y, tabs } = courses[row];
        const rowDelay = row * 140;
        for (let i = 0; i < tabs.length; i++) {
          const delay = rowDelay + i * 22;
          let p: number;
          if (elapsed === Infinity) {
            p = 1;
          } else {
            const t = (elapsed - delay) / ANIM_DUR;
            if (t <= 0) continue;
            // ease-out cubic
            p = t >= 1 ? 1 : 1 - Math.pow(1 - t, 3);
          }
          const tab = tabs[i];
          const dy = (1 - p) * -14;
          const tw = tab.width - 2;
          ctx.globalAlpha = p;
          ctx.fillStyle = tab.color;
          ctx.fillRect(tab.left, y + dy, tw, COURSE_HEIGHT - SHADOW_HEIGHT);
          ctx.fillStyle = colors.shadow;
          ctx.fillRect(tab.left, y + dy + COURSE_HEIGHT - SHADOW_HEIGHT, tw, SHADOW_HEIGHT);
        }
      }
      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      raf = 0;
      if (!width || !height) return;
      if (!startedAt) startedAt = now;
      const elapsed = now - startedAt;
      if (elapsed >= maxEnd) {
        settled = true;
        drawFrame(Infinity);
        return;
      }
      drawFrame(elapsed);
      raf = requestAnimationFrame(tick);
    };

    const schedule = () => {
      if (!raf && visible && !settled) {
        raf = requestAnimationFrame(tick);
      }
    };

    const ro = new ResizeObserver(rebuild);
    ro.observe(wrap);

    let io: IntersectionObserver | null = null;
    if (!visible && typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            visible = true;
            io?.disconnect();
            rebuild();
            schedule();
          }
        },
        { threshold: 0.2 }
      );
      io.observe(wrap);
    } else {
      visible = true;
      rebuild();
      if (settled) drawFrame(Infinity);
      else schedule();
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io?.disconnect();
    };
  }, [colors]);

  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: colors.deck, pointerEvents: 'none' }]} aria-hidden>
      <div ref={wrapRef} style={{ position: 'absolute', inset: 0 }}>
        <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
      </div>
    </View>
  );
}
