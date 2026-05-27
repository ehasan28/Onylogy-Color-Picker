import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'Onylogy Color Picker',
    description:
      'Onylogy Color Picker by Ehasanul Haque — eyedropper, palette extraction, accessibility checks, and developer exports.',
    version: '0.1.1',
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
  // WXT auto-derives `host_permissions` from the runtime content script's
  // `matches` field, which Chrome Web Store review flags as a "broad host
  // permission" and delays the listing. We strip it here because we rely on
  // `activeTab` + user gesture (popup click / Alt+Shift+P) for programmatic
  // injection via chrome.scripting.executeScript — no host permissions
  // needed.
  hooks: {
    'build:manifestGenerated': (_wxt, manifest) => {
      delete (manifest as { host_permissions?: unknown }).host_permissions;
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
