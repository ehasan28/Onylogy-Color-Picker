import type { PaletteEntry } from '../types';

export function exportKadence(entries: PaletteEntry[]): string {
  const palette = entries.slice(0, 9).map((e, i) => ({
    color: e.hex,
    slug: `palette${i + 1}`,
    name: titleCase(`${e.role} ${i + 1}`),
  }));
  return JSON.stringify(
    {
      _note:
        'Experimental: Kadence stores palettes in `kadence_global_palette` (wp_options). Shape varies by Kadence version. Verify before importing.',
      palette,
      second: [],
      third: [],
    },
    null,
    2,
  );
}

function titleCase(s: string): string {
  return s
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}
