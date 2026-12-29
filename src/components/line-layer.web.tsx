import { useEffect, useRef } from 'react';

import type { Box, LineLayerProps, Mark, Measure, Point, Stroke } from '@/components/line-geometry';

const NS = 'http://www.w3.org/2000/svg';

type Segment = {
  path: SVGPathElement;
  start: number;
  end: number;
  length: number;
  state: 'hidden' | 'partial' | 'full';
};

type Drawn = {
  id: string;
  length: number;
  /** Length along the line, and the lowest y reached by then, at each corner. */
  stops: { at: number; y: number }[];
  segments: Segment[];
  marks: { el: SVGElement; at: number; visible: boolean }[];
  shown: number;
};

function drawMark(mark: Mark): SVGElement {
  const el = document.createElementNS(NS, 'd' in mark ? 'path' : 'text');
  el.setAttribute('fill', mark.fill ?? 'none');
  if ('d' in mark) {
    el.setAttribute('d', mark.d);
    if (mark.stroke) {
      el.setAttribute('stroke', mark.stroke);
      el.setAttribute('stroke-width', String(mark.strokeWidth ?? 2));
    }
  } else {
    el.textContent = mark.text;
    el.setAttribute('x', String(mark.x));
    // Digits and capitals are about 0.7em tall, so this centers them on y.
    el.setAttribute('y', String(mark.y + mark.size * 0.35));
    el.setAttribute('text-anchor', 'middle');
    el.setAttribute('font-family', mark.font);
    el.setAttribute('font-size', String(mark.size));
  }
  el.style.transition = 'opacity 200ms ease-out';
  el.style.opacity = '0';
  return el;
}

/**
 * Splits a multi-thousand-pixel stroke into ~900px segments so scroll repaints
 * only invalidate the active section's bounding box instead of the entire page.
 */
function build(svg: SVGSVGElement, stroke: Stroke): Drawn {
  let at = 0;
  let low = -Infinity;
  const stops = stroke.points.map((p, i) => {
    if (i) at += Math.hypot(p[0] - stroke.points[i - 1][0], p[1] - stroke.points[i - 1][1]);
    low = Math.max(low, p[1]);
    return { at, y: low };
  });

  const segments: Segment[] = [];
  let segStartIdx = 0;
  let segStartAt = 0;

  const flush = (endIdx: number) => {
    const pts = stroke.points.slice(segStartIdx, endIdx + 1);
    const segEndAt = stops[endIdx].at;
    const len = Math.max(0.1, segEndAt - segStartAt);
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(''));
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', stroke.color);
    path.setAttribute('stroke-width', String(stroke.width));
    path.setAttribute('stroke-linejoin', stroke.join ?? 'miter');
    path.setAttribute('stroke-miterlimit', '8');
    path.setAttribute('data-stroke', stroke.id);
    const dashLen = len + 2;
    path.style.strokeDasharray = `${dashLen}`;
    path.style.strokeDashoffset = `${dashLen}`;
    path.style.visibility = 'hidden';
    svg.appendChild(path);
    segments.push({ path, start: segStartAt, end: segEndAt, length: dashLen, state: 'hidden' });
  };

  for (let i = 1; i < stroke.points.length; i++) {
    const span = stops[i].at - segStartAt;
    if (span >= 900 || i === stroke.points.length - 1) {
      flush(i);
      segStartIdx = i;
      segStartAt = stops[i].at;
    }
  }

  const firstPath = segments[0]?.path ?? null;
  const marks = (stroke.marks ?? []).map((mark) => {
    const el = drawMark(mark);
    if (mark.behind && firstPath) svg.insertBefore(el, firstPath);
    else svg.appendChild(el);
    return { el, at: stops[mark.at].at, visible: false };
  });

  return { id: stroke.id, length: at, stops, segments, marks, shown: 0 };
}

/** How much of the line should be drawn once the window has reached `y`. */
function target(line: Drawn, y: number) {
  const { stops } = line;
  if (y < stops[0].y) return 0;
  for (let i = 1; i < stops.length; i++) {
    if (stops[i].y > y) {
      const from = stops[i - 1];
      return from.at + ((y - from.y) / (stops[i].y - from.y)) * (stops[i].at - from.at);
    }
  }
  return line.length;
}

function show(line: Drawn, length: number) {
  line.shown = length;
  for (const seg of line.segments) {
    if (length <= seg.start + 0.01) {
      if (seg.state !== 'hidden') {
        seg.path.style.visibility = 'hidden';
        seg.path.style.strokeDashoffset = `${seg.length}`;
        seg.state = 'hidden';
      }
    } else if (length >= seg.end - 0.5) {
      if (seg.state !== 'full') {
        seg.path.style.visibility = 'visible';
        seg.path.style.strokeDashoffset = '0';
        seg.state = 'full';
      }
    } else {
      if (seg.state === 'hidden') seg.path.style.visibility = 'visible';
      seg.path.style.strokeDashoffset = `${Math.max(0, seg.length - (length - seg.start))}`;
      seg.state = 'partial';
    }
  }
  for (const mark of line.marks) {
    const nextVis = length >= mark.at - 1;
    if (nextVis !== mark.visible) {
      mark.visible = nextVis;
      mark.el.style.opacity = nextVis ? '1' : '0';
    }
  }
}

/**
 * Draws lines over its parent, measured from the real content (see `anchor`), and
 * extends them as the page scrolls. With reduced motion they are simply there.
 */
export function LineLayer({ layout, tip = 0.72 }: LineLayerProps) {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = ref.current;
    const root = svg?.parentElement;
    if (!svg || !root) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    let lines: Drawn[] = [];
    let frame = 0;
    let layoutFrame = 0;
    let last = 0;
    let lastSig = '';
    const observed = new WeakSet<Element>();

    // Cached scroll geometry (updated in relayout / resize) so rAF reads only scrollTop.
    const scroller = root.parentElement;
    let cachedWinH = window.innerHeight;
    let cachedRootOffset = 0;
    let cachedClientH = 0;
    let cachedScrollH = 0;

    const refreshScrollCache = () => {
      cachedWinH = window.innerHeight;
      if (scroller) {
        cachedClientH = scroller.clientHeight;
        cachedScrollH = scroller.scrollHeight;
        cachedRootOffset = root.getBoundingClientRect().top + scroller.scrollTop;
      } else {
        cachedRootOffset = root.getBoundingClientRect().top + window.scrollY;
      }
    };

    const reach = () => {
      if (scroller) {
        const st = scroller.scrollTop;
        if (st + cachedClientH >= cachedScrollH - 2) return Infinity;
        return cachedWinH * tip - (cachedRootOffset - st);
      }
      return cachedWinH * tip - (cachedRootOffset - window.scrollY);
    };

    const step = (now: number) => {
      const dt = Math.min(50, now - last);
      last = now;
      const y = reach();
      let moving = false;
      for (const line of lines) {
        const goal = still.matches ? line.length : target(line, y);
        const gap = goal - line.shown;
        if (Math.abs(gap) < 0.5) {
          if (gap) show(line, goal);
          continue;
        }
        const next = still.matches ? goal : line.shown + Math.sign(gap) * Math.min(Math.abs(gap), Math.max(Math.abs(gap) * 0.008, 1.1) * dt);
        show(line, next);
        moving = moving || next !== goal;
      }
      frame = moving ? requestAnimationFrame(step) : 0;
    };
    const wake = () => {
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(step);
      }
    };

    const sizes = new ResizeObserver(() => queue());

    const relayout = () => {
      layoutFrame = 0;
      const origin = root.getBoundingClientRect();
      refreshScrollCache();

      // Single DOM scan for all [data-line] anchors + observe any newly swapped elements.
      const byName = new Map<string, Box[]>();
      const sigParts: string[] = [`${Math.round(origin.width)}x${Math.round(origin.height)}:${still.matches ? 1 : 0}`];
      const nodes = root.querySelectorAll('[data-line]');
      for (let i = 0; i < nodes.length; i++) {
        const el = nodes[i];
        if (!observed.has(el)) {
          observed.add(el);
          sizes.observe(el);
        }
        const name = el.getAttribute('data-line');
        if (!name) continue;
        const f = el.getBoundingClientRect();
        if (f.width <= 0) continue;
        const x = f.left - origin.left;
        const y = f.top - origin.top;
        const box: Box = { x, y, w: f.width, h: f.height, r: x + f.width, b: y + f.height, cx: x + f.width / 2, cy: y + f.height / 2 };
        let list = byName.get(name);
        if (!list) {
          list = [];
          byName.set(name, list);
        }
        list.push(box);
        sigParts.push(`${name}:${Math.round(x)},${Math.round(y)},${Math.round(f.width)},${Math.round(f.height)}`);
      }

      const sig = sigParts.join('|');
      if (sig === lastSig && lines.length > 0) {
        wake();
        return;
      }
      lastSig = sig;

      const all = (name: string) => byName.get(name) ?? [];
      const measure: Measure = {
        W: origin.width,
        H: origin.height,
        desktop: window.innerWidth >= 820,
        all,
        box: (name) => byName.get(name)?.[0] ?? null,
      };
      const before = new Map(lines.map((line) => [line.id, line.shown / (line.length || 1)]));
      svg.setAttribute('viewBox', `0 0 ${origin.width} ${origin.height}`);
      svg.replaceChildren();
      lines = layout(measure)
        .filter((stroke) => stroke.points.length > 1)
        .map((stroke) => {
          const line = build(svg, stroke);
          show(line, still.matches ? line.length : (before.get(stroke.id) ?? 0) * line.length);
          return line;
        });
      wake();
    };

    const queue = () => {
      if (layoutFrame) cancelAnimationFrame(layoutFrame);
      layoutFrame = requestAnimationFrame(relayout);
    };

    observed.add(root);
    sizes.observe(root);
    document.fonts?.ready.then(queue);
    // Listen directly on the scroll container when present (avoids unrelated modal scroll triggers).
    const scrollTarget: EventTarget = scroller ?? document;
    const scrollOpts = scroller ? { passive: true } : { passive: true, capture: true };
    scrollTarget.addEventListener('scroll', wake, scrollOpts);
    window.addEventListener('resize', queue, { passive: true });
    still.addEventListener('change', queue);
    // Defer initial layout by 1 rAF so it runs after HydrationMarker instead of forcing sync layout.
    queue();

    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(layoutFrame);
      sizes.disconnect();
      scrollTarget.removeEventListener('scroll', wake, scrollOpts);
      window.removeEventListener('resize', queue);
      still.removeEventListener('change', queue);
    };
  }, [layout, tip]);

  return <svg ref={ref} aria-hidden="true" data-line-layer="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible', pointerEvents: 'none', zIndex: 1 }} />;
}

export type { Point };
