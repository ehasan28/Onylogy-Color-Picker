export type ColorFormat = 'hex' | 'rgb' | 'hsl' | 'oklch';

export interface RgbaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface ColorAllFormats {
  hex: string;
  rgb: string;
  hsl: string;
  oklch: string;
  rgba: RgbaColor;
}

export type ColorRole =
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'neutral'
  | 'text'
  | 'background'
  | 'border';

export interface PaletteEntry {
  hex: string;
  rgba: RgbaColor;
  role: ColorRole;
  roleConfidence: 'likely' | 'detected';
  area: number;
  percentage: number;
  appearances: number;
}

export interface ElementColors {
  selector: string;
  tag: string;
  rect: { x: number; y: number; width: number; height: number };
  background: string | null;
  backgroundEffective: string | null;
  text: string | null;
  borderTop: string | null;
  borderRight: string | null;
  borderBottom: string | null;
  borderLeft: string | null;
  boxShadow: string | null;
  gradient: string | null;
  opacity: number;
  cssVariables: Record<string, string>;
}

export interface A11yPair {
  textHex: string;
  bgHex: string;
  ratio: number;
  aaNormal: boolean;
  aaLarge: boolean;
  aaaNormal: boolean;
  aaaLarge: boolean;
  indeterminate: boolean;
  sample: string;
}

export interface PaletteResult {
  entries: PaletteEntry[];
  a11y: A11yPair[];
  scanned: number;
  elapsedMs: number;
}

export type ExportFormat =
  | 'css-vars'
  | 'tailwind'
  | 'scss'
  | 'json'
  | 'kadence';
