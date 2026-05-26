import type { PaletteEntry } from '../types';
import { hslString, oklchString, rgbaString } from '../color/convert';

export function exportJson(entries: PaletteEntry[]): string {
  const out = entries.map((e, i) => ({
    name: `${e.role}-${i + 1}`,
    role: e.role,
    hex: e.hex,
    rgb: rgbaString({ ...e.rgba, a: 1 }),
    hsl: hslString({ ...e.rgba, a: 1 }),
    oklch: oklchString({ ...e.rgba, a: 1 }),
    usage: {
      area: e.area,
      percentage: e.percentage,
      appearances: e.appearances,
    },
  }));
  return JSON.stringify({ palette: out }, null, 2);
}
