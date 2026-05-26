import type { ExportFormat, PaletteEntry } from '../types';
import { exportCssVars } from './css-vars';
import { exportTailwind } from './tailwind';
import { exportScss } from './scss';
import { exportJson } from './json';
import { exportKadence } from './kadence';

export function exportPalette(
  format: ExportFormat,
  entries: PaletteEntry[],
): string {
  switch (format) {
    case 'css-vars':
      return exportCssVars(entries);
    case 'tailwind':
      return exportTailwind(entries);
    case 'scss':
      return exportScss(entries);
    case 'json':
      return exportJson(entries);
    case 'kadence':
      return exportKadence(entries);
  }
}

export { exportCssVars, exportTailwind, exportScss, exportJson, exportKadence };
