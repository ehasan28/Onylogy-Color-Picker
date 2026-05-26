import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'Onylogy Color Picker',
    description:
      'Onylogy Color Picker by Ehasanul Haque — eyedropper, palette extraction, accessibility checks, and developer exports.',
    version: '0.1.0',
    permissions: ['activeTab', 'scripting', 'storage'],
    action: {
      default_title: 'Onylogy Color Picker',
    },
    commands: {
      'pick-color': {
        suggested_key: {
          default: 'Alt+Shift+P',
          mac: 'Alt+Shift+P',
        },
        description: 'Open the Color Picker sampler on the current page',
      },
    },
  },
  // Vivaldi is Chromium-based and runs MV3 extensions natively.
  // wxt looks up the binary by browser key when `npm run dev` starts.
  webExt: {
    chromiumArgs: ['--user-data-dir=./.wxt/vivaldi-profile'],
    binaries: {
      chrome: '/Applications/Vivaldi.app/Contents/MacOS/Vivaldi',
    },
  },
  vite: () => ({
    css: {
      postcss: './postcss.config.cjs',
    },
  }),
});
