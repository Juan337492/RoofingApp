import { Platform } from 'react-native';

import { ROOF, type Mark, type Measure, type Point, type Stroke } from '@/components/line-geometry';
import { useLayoutWidth } from '@/components/ui';
import { Colors, Fonts } from '@/constants/theme';

/**
 * The home page's orange line: one stroke that becomes the roof over the services,
 * the steps of a claim, a row of stars and the map's frame. A white line joins it at
 * the map, and the two close into the logo at the top of the call-to-action band.
 * They run in two lanes, one in each side margin.
 */

/** Native apps do not draw the line, so they keep the plain layout. */
export const hasLine = Platform.OS === 'web';

/** The logo's own units (1536 grid). Lines are given by their center. */
const LOGO = { stroke: 77, left: 140, right: 1395, center: 767.5, top: 42.5, chimney: 1231.5, shoulder: 446, foot: 1168 };

/** The mark at the thickness of the line, and the dark notch it sits in at the top of the band. */
function markSize(stroke: number, desktop: boolean) {
  const scale = stroke / LOGO.stroke;
  const pad = desktop ? 24 : 14;
  /** From the white line down to the band. */
  const gap = stroke / 2 + (desktop ? 17 : 14);
  const half = ((LOGO.right - LOGO.left) / 2) * scale + pad;
  /** How far the notch's straight sides, then its point, reach into the band. */
  const sides = (LOGO.foot - LOGO.shoulder) * scale - gap + pad * 0.55;
  return { scale, gap, half, sides, depth: sides + half * ROOF, rise: gap + (LOGO.shoulder - LOGO.top) * scale + stroke / 2 };
}

const laneWidth = (offset: number) => (offset < 15 ? 10 : Math.round(12 + (offset - 16) * 0.375));

/** Sizes the page needs to leave room for the line. */
export function useLane() {
  const width = useLayoutWidth();
  const desktop = width >= 820;
  /** Distance from the page column to the center of a lane. */
  const offset = desktop ? Math.min(32, Math.max(32, width / 2 - 548) / 2) : 13;
  const stroke = laneWidth(offset);
  const column = Math.min(width, 1160) - 64;
  const mark = markSize(stroke, desktop);
  return {
    offset,
    stroke,
    /** Sideways distance between two claim steps on the slope. */
    pitch: Math.min(345, Math.floor((column + offset) / 3)),
    /** Room for the closing mark: above the band's edge, below it, and across. */
    markAbove: Math.ceil(mark.rise + (desktop ? 44 : 32)),
    markBelow: Math.ceil(mark.depth),
    markWidth: Math.ceil(mark.half * 2),
  };
}

const poly = (points: Point[]) => `M${points.map((p) => p.map((n) => n.toFixed(2)).join(' ')).join('L')}Z`;

const square = (x: number, y: number, size: number): string =>
  poly([
    [x - size / 2, y - size / 2],
    [x + size / 2, y - size / 2],
    [x + size / 2, y + size / 2],
    [x - size / 2, y + size / 2],
  ]);

const star = (x: number, y: number, r: number) =>
  poly(
    Array.from({ length: 10 }, (_, i): Point => {
      const angle = (i * Math.PI) / 5 - Math.PI / 2;
      const reach = i % 2 ? r * 0.45 : r;
      return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach];
    })
  );

/** The parts of the mark the lines themselves do not draw, on the logo's grid. */
const chimneyShape: Point[] = [[1053, 4], [1200, 4], [1200, 81], [1130, 81], [1130, 238], [1053, 192]];
const orangeShapes: Point[][] = [
  [[263, 383], [762, 74], [1130, 293], [1130, 374], [761, 158], [303, 439]],
  ...[[613, 324], [788, 324], [613, 512], [788, 512]].map(([x, y]): Point[] => [[x, y], [x + 129, y], [x + 129, y + 136], [x, y + 136]]),
  // The stroke's last few pixels, cut upright where it meets the white half.
  [[845, 1509], [845, 1373], [848, 1370], [878, 1400], [940, 1362.4], [940, 1451.5]],
];
const whiteShapes: Point[][] = [
  [[216, 407.5], [642, 1042], [217, 591], [180, 540], [180, 407.5]],
  [[380, 861], [847, 1370], [845, 1512]],
  [[640, 1376], [748, 1532], [595, 1436.4], [560, 1415.1], [560, 1327]],
  [[716, 834], [733, 816], [764, 793], [770, 760], [800, 732], [848, 707], [897, 695], [951, 703], [893, 724], [868, 756], [867, 775], [873, 795], [838, 829], [822, 834], [800, 840], [786, 860], [784, 876], [768, 886]],
  [[874, 806], [836, 836], [1160, 1167], [1183, 1180], [1222, 1138], [1214, 1120]],
  [[1120, 705], [1143, 695], [1212, 768], [1192, 787], [1165, 763], [1014, 914], [994, 897], [1144, 741], [1120, 717]],
  [[930, 957], [950, 976], [762, 1167], [728, 1180], [742, 1148]],
];

/** Where the line goes, from the measured content. */
export function fullRun(m: Measure): Stroke[] {
  const [trust, gable, column, title, map, faq, mark] = ['trust', 'gable', 'column', 'reviews-title', 'map', 'faq', 'mark'].map(m.box);
  const steps = m.all('step');
  if (!trust || !gable || !column || !title || !map || !faq || !mark || steps.length < 2) return [];

  const left = gable.x;
  const right = gable.r;
  const offset = column.x - left;
  const width = laneWidth(offset);
  const points: Point[] = [];
  const marks: Mark[] = [];
  const to = (x: number, y: number) => points.push([x, y]) - 1;

  // Down the right margin from the hero, then over the services as a roof.
  to(right, trust.y);
  to(right, gable.b);
  to(gable.cx, gable.y);
  to(left, gable.b);

  // Claim steps: down the roof slope on wide screens, straight down beside the text on phones.
  const node = m.desktop ? width * 2 + 4 : 30;
  const nodes = steps.map((step): Point => (m.desktop ? [step.x - offset, step.b] : [step.x + 16, step.y + 15]));
  const jog = (nodes[0][0] - left) * ROOF;
  if (!m.desktop) {
    to(left, nodes[0][1] - node / 2 - 6 - jog);
    to(nodes[0][0], nodes[0][1] - node / 2 - 6);
  }
  nodes.forEach(([x, y], i) => {
    const at = to(x, y);
    marks.push({ at, d: square(x, y, node), fill: i ? Colors.orange : Colors.white });
    marks.push({ at, text: String(i + 1), x, y, size: node * 0.78, font: Fonts.display, fill: Colors.ink });
  });
  const last = steps[steps.length - 1];
  if (!m.desktop) {
    to(nodes[0][0], last.b + 4);
    to(left, last.b + 4 + jog);
  }

  // Five stars into the right margin: beside the reviews heading if it fits, otherwise under it.
  const slot = m.box('stars');
  const from = points[points.length - 1][0];
  const beside = m.desktop && title.r + 40 < from;
  const starsY = beside || !slot ? title.cy : m.desktop ? title.b + 18 : slot.cy;
  const pitch = (right - from) / 5.6;
  const radius = Math.min(pitch * 0.42, m.desktop ? 38 : 24);
  to(from, starsY);
  for (let i = 0; i < 5; i++) {
    const x = (from + right) / 2 + (i - 2) * pitch;
    const reached = to(x, starsY);
    const y = starsY + radius * 0.06;
    // A little of the section's color around each star keeps its points clear of the line.
    marks.push({ at: reached, d: star(x, y, radius + width * 0.7), fill: Colors.flashing });
    marks.push({ at: reached, d: star(x, y, radius), fill: Colors.orange });
  }
  to(right, starsY);

  // Past the map, whose frame is half orange and half white, like the logo.
  const frame = { left: map.x - offset, top: map.y - offset, bottom: map.b + offset };

  // Both lines close into the mark, which straddles the top of the orange band.
  const size = markSize(width, m.desktop);
  const top = faq.b - size.gap - LOGO.shoulder * size.scale;
  const at = (x: number, y: number): Point => [mark.cx + (x - LOGO.center) * size.scale, top + y * size.scale];
  const shape = (when: number, fill: string, points: Point[]): Mark => ({ at: when, d: poly(points.map(([x, y]) => at(x, y))), fill });

  to(right, at(0, LOGO.top)[1]);
  const chimney = to(...at(LOGO.chimney, LOGO.top));
  to(...at(LOGO.chimney, 396.5));
  to(...at(1358.5, 471.5));
  to(...at(1358.5, 1153.5));
  const end = to(...at(900, 1431.2));
  marks.push(shape(chimney, Colors.orange, chimneyShape), ...orangeShapes.map((points) => shape(end, Colors.orange, points)));

  const white: Point[] = [[right, frame.top], [frame.left, frame.top]];
  // On phones the map fills the column, so its left side is already in the lane.
  if (frame.left - left > 1) white.push([frame.left, frame.bottom], [left, frame.bottom]);
  white.push([left, at(0, LOGO.shoulder)[1]], at(178.5, LOGO.shoulder), at(178.5, 1138), at(621, 1407));

  // The dark section dips into the band to hold the mark.
  const [x0, x1, y0] = [mark.cx - size.half, mark.cx + size.half, faq.b + size.sides];
  const notch = poly([[x0, faq.b - 1], [x1, faq.b - 1], [x1, y0], [mark.cx, faq.b + size.depth], [x0, y0]]);

  return [
    {
      id: 'white',
      width,
      color: Colors.white,
      points: white,
      marks: [{ at: 0, d: notch, fill: Colors.surface, behind: true }, ...whiteShapes.map((points) => shape(white.length - 1, Colors.white, points))],
    },
    { id: 'frame', width, color: Colors.orange, points: [[right, frame.bottom], [frame.left + width / 2, frame.bottom]] },
    { id: 'run', width, color: Colors.orange, points, marks },
  ];
}
