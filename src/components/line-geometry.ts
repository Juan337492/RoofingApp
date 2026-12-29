import { Platform } from 'react-native';

export type Point = [number, number];
/** An anchor's frame, in the layer's own coordinates. */
export type Box = { x: number; y: number; w: number; h: number; r: number; b: number; cx: number; cy: number };

/** Something the line reaches: it appears once the line gets to point `at`. A shape, or a short centered label. */
export type Mark = { at: number; fill?: string; /** Drawn under its line. */ behind?: boolean } & (
  | { d: string; stroke?: string; strokeWidth?: number }
  | { text: string; x: number; y: number; size: number; font: string }
);

export type Stroke = {
  id: string;
  points: Point[];
  width: number;
  color: string;
  /** How corners look. The logo's are sharp, so miter is the default. */
  join?: 'miter' | 'round' | 'bevel';
  marks?: Mark[];
};

export type Measure = {
  W: number;
  H: number;
  /** Same 820px switch as useIsDesktop. */
  desktop: boolean;
  box: (name: string) => Box | null;
  all: (name: string) => Box[];
};

export type LineLayerProps = {
  layout: (m: Measure) => Stroke[];
  /** How far down the window the tip of the line sits while scrolling, 0 to 1. */
  tip?: number;
};

/** Slopes taken from the logo: the roof falls 31 degrees, the bolt 53. */
export const ROOF = Math.tan((31.3 * Math.PI) / 180);
export const BOLT = Math.tan((53.5 * Math.PI) / 180);

/** Tags an element so a line layout can measure it by name. */
export function anchor(name: string): object {
  return Platform.OS === 'web' ? { dataSet: { line: name } } : {};
}
