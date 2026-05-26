import type { PaletteEntry } from '../types';

export function exportScss(entries: PaletteEntry[]): string {
  return entries
    .map((e, i) => `$${e.role}-${i + 1}: ${e.hex};`)
    .join('\n');
}
