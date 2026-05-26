import type { Config } from 'tailwindcss';

export default {
  content: [
    './entrypoints/**/*.{ts,tsx,html}',
    './src/**/*.{ts,tsx}',
  ],
  corePlugins: {
    preflight: false,
  },
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#004bd0',
          hover: '#003db0',
          pressed: '#002f8a',
          soft: '#e6efff',
          ring: 'rgba(0, 75, 208, 0.25)',
          tint: 'rgba(0, 75, 208, 0.06)',
        },
        bg: {
          DEFAULT: '#ffffff',
          panel: '#ffffff',
          subtle: '#f6f8fb',
          sunken: '#eef2f7',
        },
        line: {
          DEFAULT: '#e4e8ef',
          soft: '#eef1f6',
          strong: '#c8cfdb',
        },
        ink: {
          DEFAULT: '#0d1424',
          muted: '#4b5468',
          dim: '#7b8497',
        },
        ok: '#16a34a',
        warn: '#d97706',
        bad: '#dc2626',
      },
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
        mono: [
          'JetBrains Mono',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'monospace',
        ],
      },
      borderRadius: {
        lg: '10px',
        xl: '14px',
        '2xl': '18px',
      },
      boxShadow: {
        soft: '0 1px 2px rgba(15, 23, 42, 0.04), 0 1px 3px rgba(15, 23, 42, 0.05)',
        pop: '0 8px 24px -8px rgba(15, 23, 42, 0.18)',
        ring: '0 0 0 3px rgba(0, 75, 208, 0.18)',
      },
    },
  },
  plugins: [],
} satisfies Config;
