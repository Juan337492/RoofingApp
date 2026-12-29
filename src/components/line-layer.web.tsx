import { useEffect, useRef } from 'react';

import type { Box, LineLayerProps, Mark, Measure, Point, Stroke } from '@/components/line-geometry';

const NS = 'http://www.w3.org/2000/svg';

type Drawn = {
  path: SVGPathElement;
  length: number;
  /** Length along the line, and the lowest y reached by then, at each corner. */
  stops: { at: number; y: number }[];
  marks: { el: SVGElement; at: number }[];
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
  return el;
}

function build(svg: SVGSVGElement, stroke: Stroke): Drawn {
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', stroke.points.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(''));
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', stroke.color);
  path.setAttribute('stroke-width', String(stroke.width));
  path.setAttribute('stroke-linejoin', stroke.join ?? 'miter');
  path.setAttribute('stroke-miterlimit', '8');
  path.setAttribute('data-stroke', stroke.id);
  svg.appendChild(path);

  let at = 0;
  let low = -Infinity;
  const stops = stroke.points.map((p, i) => {
    if (i) at += Math.hypot(p[0] - stroke.points[i - 1][0], p[1] - stroke.points[i - 1][1]);
    low = Math.max(low, p[1]);
    return { at, y: low };
  });
  const marks = (stroke.marks ?? []).map((mark) => {
    const el = drawMark(mark);
    if (mark.behind) svg.insertBefore(el, path);
    else svg.appendChild(el);
    return { el, at: stops[mark.at].at };
  });
  return { path, length: at, stops, marks, shown: 0 };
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
  const done = length >= line.length - 0.5;
  line.path.style.strokeDasharray = done ? 'none' : `${length} ${line.length + 10}`;
  line.path.style.visibility = length <= 0 ? 'hidden' : 'visible';
  for (const mark of line.marks) mark.el.style.opacity = length >= mark.at - 1 ? '1' : '0';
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

    const reach = () => {
      // Everything is drawn once the page is scrolled to the end.
      const scroller = root.parentElement;
      if (scroller && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2) return Infinity;
      return window.innerHeight * tip - root.getBoundingClientRect().top;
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
        // Close the gap quickly but visibly, so flat runs draw instead of popping in.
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

    const relayout = () => {
      const origin = root.getBoundingClientRect();
      const toBox = (el: Element): Box => {
        const f = el.getBoundingClientRect();
        const x = f.left - origin.left;
        const y = f.top - origin.top;
        return { x, y, w: f.width, h: f.height, r: x + f.width, b: y + f.height, cx: x + f.width / 2, cy: y + f.height / 2 };
      };
      const all = (name: string) => Array.from(root.querySelectorAll(`[data-line="${name}"]`)).map(toBox).filter((b) => b.w > 0);
      const measure: Measure = {
        W: origin.width,
        H: origin.height,
        desktop: window.innerWidth >= 820,
        all,
        box: (name) => all(name)[0] ?? null,
      };
      const before = new Map(lines.map((line) => [line.path.getAttribute('data-stroke'), line.shown / (line.length || 1)]));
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
      cancelAnimationFrame(layoutFrame);
      layoutFrame = requestAnimationFrame(relayout);
    };

    const sizes = new ResizeObserver(queue);
    sizes.observe(root);
    root.querySelectorAll('[data-line]').forEach((el) => sizes.observe(el));
    document.fonts?.ready.then(queue);
    // The page scrolls inside a container, and scroll events only reach the document while capturing.
    document.addEventListener('scroll', wake, { passive: true, capture: true });
    still.addEventListener('change', queue);
    relayout();
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(layoutFrame);
      sizes.disconnect();
      document.removeEventListener('scroll', wake, { capture: true });
      still.removeEventListener('change', queue);
    };
  }, [layout, tip]);

  return <svg ref={ref} aria-hidden="true" data-line-layer="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible', pointerEvents: 'none', zIndex: 1 }} />;
}

export type { Point };
