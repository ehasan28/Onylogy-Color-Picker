import type { PaletteEntry } from '../types';
import { hslString, oklchString, rgbaString } from '../color/convert';

export function exportCssVars(entries: PaletteEntry[]): string {
  const lines: string[] = [':root {'];
  entries.forEach((e, i) => {
    const name = slugify(e.role, i);
    lines.push(`  --${name}: ${e.hex};`);
    lines.push(`  --${name}-rgb: ${rgbaString({ ...e.rgba, a: 1 }).replace(/^rgb\(|\)$/g, '')};`);
    lines.push(`  --${name}-hsl: ${hslString({ ...e.rgba, a: 1 })};`);
  });
  lines.push('}');
  lines.push('');
  lines.push('@supports (color: oklch(0 0 0)) {');
  lines.push('  :root {');
  entries.forEach((e, i) => {
    const name = slugify(e.role, i);
    lines.push(`    --${name}: ${oklchString({ ...e.rgba, a: 1 })};`);
  });
  lines.push('  }');
  lines.push('}');
  return lines.join('\n');
}

function slugify(role: string, idx: number): string {
  return `${role}-${idx + 1}`;
}
