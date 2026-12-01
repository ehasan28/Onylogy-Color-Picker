<h1 align="center">Onylogy Color Picker</h1>

<p align="center">
  <strong>The fastest, cleanest free color picker, palette extractor and accessibility checker for Chrome, Vivaldi, Brave, Edge and Arc.</strong>
</p>

<p align="center">
  Built for WordPress, Kadence, Gutenberg, Tailwind CSS and frontend designers — by <a href="https://github.com/ehasan28">Ehasanul Haque</a> under <a href="https://onylogy.com">Onylogy Studio</a>.
</p>

<p align="center">
  <a href="#installation"><img alt="Install" src="https://img.shields.io/badge/install-Chrome%20Web%20Store-004BD0?style=flat-square" /></a>
  <a href="#license"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-22c55e?style=flat-square" /></a>
  <img alt="Manifest V3" src="https://img.shields.io/badge/manifest-V3-004BD0?style=flat-square" />
  <img alt="No tracking" src="https://img.shields.io/badge/privacy-no%20tracking-22c55e?style=flat-square" />
</p>

<!-- TODO: drop a 1200×630 cover image at docs/og.png for richer GitHub social previews -->
<!-- <p align="center"><img src="docs/og.png" alt="Onylogy Color Picker — Chrome extension for color picking, palette extraction and accessibility checking" /></p> -->

---

## What is Onylogy Color Picker?

**Onylogy Color Picker** is a free, open-source Chromium extension that turns any website into a complete color reference for your workflow. Pick a single pixel with a pixel-accurate **zoom lens**, extract a full **website palette** in seconds, inspect any element's computed colors, check **WCAG 2.1 contrast ratios**, and export production-ready snippets to **CSS variables**, **Tailwind config**, **SCSS**, **JSON** or the **Kadence Global Palette**.

It's lightweight, runs entirely in your browser (no servers, no tracking), and ships with a polished UI designed for designers and developers who want a tool that feels faster and clearer than DevTools.

## Features at a glance

- 🎯 **Pixel-accurate eyedropper** with a cursor-following zoom lens and 1×1 / 3×3 / 5×5 / 9×9 sample modes
- 🎨 **Palette extraction** — clusters in OKLCH space, area-weighted, with semantic role hints (primary / secondary / accent / neutral)
- 🔍 **Element inspector** — hover any element to see its background, text, border, shadow, gradient and opacity
- ♿ **WCAG 2.1 contrast checker** — automatic AA / AAA badges for every text/background pair on the page
- 📤 **One-click exports** — CSS Variables, Tailwind config, SCSS, JSON, Kadence Global Palette
- ⌨️ **Keyboard-first** — `Alt+Shift+P` to pick from anywhere, `1` `2` `3` `4` to switch tabs, `C` to copy
- 🔒 **Privacy-first** — `activeTab` permission only, no analytics, no external requests
- 🎨 **Polished UI** with light theme, brand-blue accent, and a dark page-side toast that follows your eye to the bottom-left of the screen

## Table of contents

- [Installation](#installation)
- [Features in detail](#features-in-detail)
  - [Color picker with zoom lens](#color-picker-with-zoom-lens)
  - [Palette extraction](#palette-extraction)
  - [Element inspector](#element-inspector)
  - [Accessibility & contrast checker](#accessibility--contrast-checker)
  - [Developer exports](#developer-exports)
- [Supported browsers](#supported-browsers)
- [Who it's for](#who-its-for)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Color formats supported](#color-formats-supported)
- [Privacy & permissions](#privacy--permissions)
- [Tech stack](#tech-stack)
- [Development](#development)
- [FAQ](#faq)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)
- [About Onylogy Studio](#about-onylogy-studio)

---

## Installation

### Install in Chrome, Vivaldi, Brave, Edge or Arc

1. (Coming soon) Open the **Chrome Web Store** listing and click **Add to Chrome**.
2. Pin the toolbar icon: click the puzzle-piece menu → **Pin "Onylogy Color Picker"**.

> The same `.crx` works in every Chromium-based browser — Chrome, Vivaldi, Brave, Edge, Arc, Opera, Yandex.

### Manual install (development build)

While the Web Store listing is in review, you can side-load the unpacked extension:

```bash
git clone https://github.com/ehasan28/onylogy-color-picker.git
cd onylogy-color-picker
npm install
npm run build
```

Then in your browser:

| Browser | Extensions page |
|---|---|
| **Chrome / Brave / Edge** | `chrome://extensions` |
| **Vivaldi** | `vivaldi://extensions` |
| **Arc** | `arc://extensions` |

1. Toggle **Developer mode** on (top-right).
2. Click **Load unpacked**.
3. Select `.output/chrome-mv3/`.
4. Pin the toolbar icon.

---

## Features in detail

### Color picker with zoom lens

Click **Pick a color** (or press `Alt+Shift+P` from anywhere) and the page becomes a sampler:

- A **top control bar** shows the live RGB, HEX, dimensions and selector of whatever's under your cursor
- A **circular zoom lens** follows the cursor with blocky, nearest-neighbor pixels so you can target individual pixels precisely
- **Sample size dropdown** — switch between `1×1` (single pixel), `3×3` averaged, `5×5` averaged, `9×9` averaged. Great for sampling logos and gradients without snagging a stray pixel.
- **Element outline** — a dashed brand-blue rectangle traces whatever element the cursor is over, so you know exactly what you're looking at
- **One click captures** the color, auto-copies the HEX (or whatever format you chose), pushes it to your recent colors list, and shows a confirmation toast on the bottom-left of the page

The sampler uses `chrome.tabs.captureVisibleTab` for pixel-accurate sampling, runs entirely client-side, and works on `https://`, `http://` and `file://` pages.

### Palette extraction

Open the **Palette** tab and click **Extract palette**. The extension walks the visible DOM, samples computed background and text colors, weighs each by rendered area, and clusters perceptually similar colors in **OKLCH ΔE space** — the same color science used by modern design systems like [Tailwind CSS v4](https://tailwindcss.com/docs/colors).

**Screenshot-only fallback:** on image-only pages, PDFs, local files, or any rendered page where a content script can't be injected, palette extraction automatically falls back to **`chrome.tabs.captureVisibleTab` + raw-pixel clustering** — no DOM needed.

You get back 6–12 colors per page, each labelled with a **semantic role hint**:

- **Likely primary** — highest-area non-neutral color appearing on interactive elements (`button`, `a`, `[role="button"]`)
- **Likely accent** — high-chroma, low-area; the call-to-action color
- **Likely secondary** — next-most-frequent non-neutral hue family
- **Likely neutral** — low-chroma grays, whites, blacks

Each entry shows its hex, the format you're currently using, and what percentage of the visible area it occupies.

### Element inspector

Switch to inspect mode and hover any element on the page. A floating tooltip shows:

- **Background color** — with alpha compositing through parent layers so you see the *effective* visible color, not the literal `rgba(0,0,0,0)` of a transparent overlay
- **Text color**
- **All four border colors** (top, right, bottom, left)
- **Box-shadow color**
- **Gradient string** (linear / radial / conic)
- **Opacity**
- **CSS custom properties** — any `var(--name)` usage is resolved and shown

The inspector lives in a Shadow DOM so it never conflicts with the host page's CSS, and it **survives popup-close** — start it, hit Escape to exit, no friction.

### Accessibility & contrast checker

Once you've extracted a palette, the **A11y** tab shows every real text-on-background pair found on the page, with **WCAG 2.1 contrast ratios** computed against the *effective* background (alpha composited through ancestors).

For each pair you get:

- The actual sample text rendered in its real colors
- The numerical contrast ratio
- AA badge for **normal text** (≥ 4.5:1)
- AA-large badge for **large text** (≥ 3:1)
- AAA badge for **normal text** (≥ 7:1)
- AAA-large badge for **large text** (≥ 4.5:1)

When the background is a gradient or background image, the result is honestly marked **indeterminate** rather than guessed.

A summary card at the top tallies how many pairs pass AAA, AA-only, or fail AA — so you can see at a glance whether the site is accessible.

### Developer exports

Switch to the **Export** tab and choose a format. Every export is copy-ready:

#### CSS Variables

```css
:root {
  --primary-1: #004bd0;
  --primary-1-rgb: 0, 75, 208;
  --accent-2: #16a34a;
  /* … */
}

@supports (color: oklch(0 0 0)) {
  :root {
    --primary-1: oklch(0.4795 0.211 264.93);
    --accent-2: oklch(0.6296 0.157 144.7);
  }
}
```

#### Tailwind CSS config

```js
// tailwind.config.{js,ts} — extend.theme.colors
module.exports = {
  theme: {
    extend: {
      colors: {
        primary1: '#004bd0',
        accent2: '#16a34a',
      },
    },
  },
};
```

#### SCSS variables

```scss
$primary-1: #004bd0;
$accent-2: #16a34a;
```

#### JSON

```json
{
  "palette": [
    {
      "name": "primary-1",
      "role": "primary",
      "hex": "#004bd0",
      "rgb": "rgb(0, 75, 208)",
      "hsl": "hsl(218, 100%, 41%)",
      "oklch": "oklch(0.4795 0.211 264.93)"
    }
  ]
}
```

#### Kadence Global Palette (experimental)

A best-effort export targeting the `kadence_global_palette` shape used by the [Kadence theme](https://kadencewp.com/kadence-theme/) and Kadence Blocks. Mark as experimental — schema varies by Kadence version, so verify before importing.

---

## Supported browsers

| Browser | Minimum version | EyeDropper API | Sampler & lens |
|---|---|---|---|
| Google Chrome | 95+ | ✅ | ✅ |
| Microsoft Edge | 95+ | ✅ | ✅ |
| Vivaldi | 4.0+ | ✅ | ✅ |
| Brave | 1.32+ | ✅ | ✅ |
| Arc | All | ✅ | ✅ |
| Opera | 81+ | ✅ | ✅ |
| Firefox | — | ❌ | — |
| Safari | — | ❌ | — |

Firefox and Safari don't ship the EyeDropper API. The popup uses an **in-page canvas sampler + `chrome.tabs.captureVisibleTab`** (not the native EyeDropper API), so a Firefox build (`npm run build:firefox`) is *possible*; it is not yet officially supported. A `build:firefox` script exists but Firefox runtime is untested.

---

## Who it's for

### WordPress designers

If you build with **Kadence**, **GeneratePress**, **Blocksy** or any other Gutenberg-friendly theme, Onylogy Color Picker speeds up color discovery: extract a client's existing palette, find the exact brand color from their old marketing site, or audit a page's accessibility before launch. The Kadence Global Palette export gets your colors into the theme's customizer faster than copying them by hand.

### Tailwind CSS developers

Land a polished `tailwind.config.ts` color extension in one click. The OKLCH-based extraction gives perceptually accurate clusters — closer to how Tailwind v4 thinks about color than HSL-based pickers.

### Frontend engineers

Inspect computed styles 10× faster than DevTools. Get the *effective* background color through transparent layers — something `getComputedStyle()` alone can't tell you. Copy any value in HEX, RGB, HSL or OKLCH with a single click.

### UI/UX designers

Capture inspiration as you browse. Build moodboards from real production sites. Audit contrast before handing off mockups. No need to switch to a separate eyedropper app — it lives in your browser toolbar.

### Accessibility auditors

The A11y tab gives you a real-world WCAG 2.1 audit of every text/background pair on a page in seconds. Indeterminate results for gradient/image backgrounds keep you honest about edge cases.

---

## Keyboard shortcuts

| Action | Shortcut |
|---|---|
| **Open the sampler from anywhere** | `Alt + Shift + P` (browser-wide; remappable at `chrome://extensions/shortcuts`) |
| Switch popup tab | `1` Picker · `2` Palette · `3` A11y · `4` Export |
| Pick a color (from inside popup) | `P` |
| Copy the current color | `C` |
| Exit sampler / inspect mode | `Esc` |

---

## Color formats supported

Onylogy Color Picker speaks every modern color language:

- **HEX** — `#004bd0`, `#7c5cffaa` (with alpha)
- **RGB / RGBA** — `rgb(0, 75, 208)`, `rgba(0, 75, 208, 0.5)`
- **HSL / HSLA** — `hsl(218, 100%, 41%)`, `hsla(218, 100%, 41%, 0.5)`
- **OKLCH** — `oklch(0.4795 0.211 264.93)`, with an automatic `@supports` fallback to HEX for older browsers

Color science is powered by [**culori**](https://culorijs.org/), the same library used by D3, Lightning CSS and many design tools.

---

## Privacy & permissions

Onylogy Color Picker is engineered to be invisible:

**Permissions requested:**

| Permission | Why |
|---|---|
| `activeTab` | Run the sampler / inspector / palette extractor on the tab you're currently on. Only granted when *you* click the toolbar icon or trigger the shortcut. |
| `scripting` | Auto-inject the content script into tabs that were already open before the extension was installed, so you don't have to refresh every tab. |
| `storage` | Persist your recent colors (up to 50) and your last extracted palette across browser restarts. Stored locally via `chrome.storage.local` — never leaves your machine. |

**Permissions explicitly NOT requested:**

- ❌ No `<all_urls>` host permission (no scary install warning)
- ❌ No `tabs` (we never read your tab list)
- ❌ No `cookies`, `history`, `webRequest`, or anything else

**No network calls. Ever.** Onylogy Color Picker makes zero outbound requests. No telemetry, no analytics, no version checks, no remote configuration. Everything runs client-side in your browser.

---

## Tech stack

Built lean and modern:

- [**WXT**](https://wxt.dev) — Manifest V3 extension framework, the 2026 standard
- **React 19** + **TypeScript** for the popup UI
- **Tailwind CSS v3** for styling (preflight disabled, scoped reset for Shadow DOM)
- [**culori**](https://culorijs.org) — perceptually accurate color math (HEX / RGB / HSL / OKLCH conversion, OKLCH ΔE clustering, WCAG 2.1 contrast)
- [**gradient-parser**](https://www.npmjs.com/package/gradient-parser) for gradient strings
- [**lucide-react**](https://lucide.dev) for icons
- [**Vitest**](https://vitest.dev) for unit tests, [**Playwright**](https://playwright.dev) for e2e

Bundle size: ~570 kB total. Loads instantly.

---

## Development

```bash
# Clone & install
git clone https://github.com/ehasan28/onylogy-color-picker.git
cd onylogy-color-picker
npm install

# Run in dev (HMR for popup + content scripts)
npm run dev

# Production build
npm run build           # outputs to .output/chrome-mv3/
npm run zip             # packaged .zip ready for the Web Store

# Quality gates
npm run compile         # tsc --noEmit
npm test                # vitest (color math, exporters)
npm run test:e2e        # playwright (loads built extension on a fixture page)

# Regenerate the toolbar icon (after editing scripts/gen-icons.mjs)
npm run gen:icons
```

### Project structure

```
onylogy-color-picker/
├── entrypoints/
│   ├── background.ts            # Service worker — capture broker + shortcut handler
│   ├── content.ts               # Content script entry — message routing + inspector lifecycle
│   └── popup/                   # React popup (Picker / Palette / A11y / Export tabs)
├── src/
│   ├── content/
│   │   ├── sampler/             # The cursor-tracking sampler (top bar + zoom lens)
│   │   ├── overlay/             # Element inspector overlay (Shadow DOM + adoptedStyleSheets)
│   │   ├── inspector.ts         # rAF-throttled hover stream
│   │   ├── extractor.ts         # DOM walk + OKLCH clustering
│   │   ├── eyedropper.ts        # Legacy native EyeDropper path
│   │   ├── toast.ts             # Page-side bottom-left toast renderer
│   │   └── dom-walk.ts          # Visibility filters + Shadow DOM recursion
│   └── shared/
│       ├── color/               # convert, contrast, cluster, compose, roles
│       ├── exporters/           # css-vars, tailwind, scss, json, kadence
│       ├── clipboard.ts         # Robust copyText with execCommand fallback
│       ├── messaging.ts         # Typed runtime + port contract + ensureContentScript
│       ├── storage.ts           # chrome.storage.local wrapper (recents, lastPicked, prefs)
│       └── types.ts
└── tests/                       # Vitest + Playwright e2e
```

---

## FAQ

### Is Onylogy Color Picker free?

Yes, completely free and open-source under the MIT license. No paid tier, no ads.

### Does it work on Vivaldi / Brave / Edge / Arc?

Yes — any Chromium-based browser runs it. See the [supported browsers table](#supported-browsers) for version requirements.

### Why isn't there a Firefox or Safari version?

The EyeDropper API isn't available in Firefox or Safari yet. A future release will add a canvas-based fallback for those browsers.

### How accurate is the color picker?

Pixel-perfect. The sampler captures the actual rendered viewport via `chrome.tabs.captureVisibleTab` and reads pixel data directly — no estimation, no interpolation. Sample size modes (3×3, 5×5, 9×9) average a small region around the cursor, which is more useful than single-pixel sampling on logos and gradients.

### Does it work on local files?

Yes, `file://` URLs work. Open `chrome://extensions`, click **Details** on Onylogy Color Picker, and enable **Allow access to file URLs**. The extension detects whether file access is enabled and shows a guided notice + link if not. (No API can auto-enable it.)

### Does it work on images or non-webpages?

- **Image-only pages** (`http(s)://…/x.png`, `file:///…/x.png`, direct image URLs): **pixel picking + screenshot palette** work; DOM font/accessibility inspection does not (no text/DOM).
- **Screenshot-only mode:** any rendered tab Chromium can `captureVisibleTab` — including images, PDFs, and local files — can have **palette extracted from raw pixels** and **pixels picked**, even when a content script can't be injected.
- **Hard limits (browser-enforced):** `chrome://`, `edge://`, `about:`, `chrome-extension://`, the Chrome Web Store, `view-source:`, and **non-rendered file types** (downloads, archives, executables) cannot be sampled. `data:`/`blob:` top-level pages can't get an injected content script, but screenshot capture may still work.
- **Local `file://`** still requires the **“Allow access to file URLs”** toggle for both injection and `captureVisibleTab`.

### How is OKLCH conversion done?

Through [culori](https://culorijs.org), the most rigorous color library in the JavaScript ecosystem. OKLCH values are accurate to four decimal places and round-trip cleanly through HEX / RGB / HSL.

### Will it slow down my browser?

No. The content script is dormant until you trigger an action. Palette extraction processes the DOM in `requestIdleCallback` chunks so the page stays responsive even on heavy sites.

### Does it send my data anywhere?

No. Zero network requests. All processing happens locally. Recent colors and palettes are stored in `chrome.storage.local`, which stays on your device.

### Can I export directly to my Tailwind config?

Yes. The **Tailwind** export emits a ready-to-paste `theme.extend.colors` object you can drop into `tailwind.config.js` or `tailwind.config.ts`.

### Can I use it commercially?

Yes — MIT license, use it however you want, including commercial projects.

### How is this different from ColorZilla, Eye Dropper, or Color Picker?

| Feature | Onylogy Color Picker | Most alternatives |
|---|---|---|
| Native EyeDropper API support | ✅ | Partial |
| Custom zoom lens with sample modes | ✅ | Partial |
| Full-page palette extraction | ✅ | Limited |
| OKLCH support | ✅ | ❌ |
| WCAG 2.1 contrast checker | ✅ | ❌ |
| Tailwind / SCSS / Kadence exports | ✅ | ❌ |
| Manifest V3 | ✅ | Some still V2 |
| No tracking / analytics | ✅ | Often not |
| Free / open source | ✅ | Often not |

### Can I contribute?

Yes — pull requests welcome. See [Contributing](#contributing) below.

### Where can I report a bug?

Open an issue at <https://github.com/ehasan28/onylogy-color-picker/issues>.

---

## Roadmap

Planned for future releases:

- 🦊 **Firefox & Safari ports** with a canvas-based EyeDropper fallback
- 🌗 **Dark theme** for the popup UI
- 🧪 **Live override mode** — temporarily replace colors on a page to test branding, dark mode, or accessibility
- 🌈 **Gradient editor** — visual gradient editing with live preview
- 🗺️ **Multi-page palette analysis** — crawl a sitemap and detect color inconsistencies across pages
- 🎨 **CSS variable / design token detection** — surface real `--token-name` references from stylesheets
- 📦 **Figma / Adobe Swatch Exchange (ASE) export**

Want to vote on what comes next? [Open a discussion](https://github.com/ehasan28/onylogy-color-picker/discussions).

---

## Contributing

Pull requests are welcome. For substantial changes, please open an issue first to discuss the approach.

```bash
git clone https://github.com/ehasan28/onylogy-color-picker.git
cd onylogy-color-picker
npm install
npm run dev
```

Before opening a PR, run:

```bash
npm run compile       # type check
npm test              # unit tests
npm run build         # production build
```

---

## License

MIT © [Ehasanul Haque](https://github.com/ehasan28).

See [LICENSE](LICENSE) for full terms.

---

## About Onylogy Studio

**Onylogy Color Picker** is published by **[Onylogy Studio](https://onylogy.com)** — an independent studio building open-source tools, WordPress integrations, and design-focused browser extensions for designers and developers.

Created and maintained by **[Ehasanul Haque](https://github.com/ehasan28)**.

If Onylogy Color Picker saved you time, a ⭐ on [GitHub](https://github.com/ehasan28/onylogy-color-picker) helps more designers and developers discover it.

---

<p align="center">
  <sub>
    Made with care under <a href="https://onylogy.com">Onylogy Studio</a> · Designed and built by <a href="https://github.com/ehasan28">Ehasanul Haque</a>
  </sub>
</p>
