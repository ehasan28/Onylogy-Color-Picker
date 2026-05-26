import type { PaletteEntry } from '../types';

export function exportTailwind(entries: PaletteEntry[]): string {
  const colors: Record<string, string> = {};
  entries.forEach((e, i) => {
    const key = `${e.role}${entries.filter((x, idx) => x.role === e.role && idx <= i).length}`;
    colors[key] = e.hex;
  });
  const body = JSON.stringify(colors, null, 2).replace(/"([a-z0-9-]+)":/gi, '$1:');
  return [
    '// tailwind.config.{js,ts} — extend.theme.colors',
    'module.exports = {',
    '  theme: {',
    '    extend: {',
    `      colors: ${body.replace(/\n/g, '\n      ')},`,
    '    },',
    '  },',
    '};',
  ].join('\n');
}
