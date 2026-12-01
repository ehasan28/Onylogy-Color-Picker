# Onylogy Color Picker — Findings Report

**Date:** 2026-12-01 (Tue Dec 01 2026)
**Scope:** Full review + empirical testing of `onylogy-color-picker`
**Project:** WXT 0.20.26 · React 19 · TypeScript · Tailwind · Manifest V3 · vitest + Playwright
**Method:** read the source; ran `npm run compile`, `npm test`, `npm run build`, `npm run test:e2e`; **and** loaded the *built* extension in real Chromium with a temporary Playwright probe (temp copy of `.output/chrome-mv3` + test-only `host_permissions`, local test pages over http). All temp files removed; **no project source files were changed**; `package-lock.json` restored; `test-results/` removed; `git status` clean.

---

## 1. Verdict

**Mostly working — solid engineering — but with several real bugs and doc drift.**

Core is verified working end-to-end. The weak spots are the **Accessibility / WCAG checker** and the **Element Inspector**, which have concrete correctness bugs that contradict the README, plus **dead code**, **version drift**, **missing LICENSE**, and a **weak e2e test**.

---

## 2. What I ran (evidence)

| Check | Result |
|---|---|
| `npm run compile` (`tsc --noEmit`) | ✅ clean |
| `npm test` (vitest) | ✅ **23/23 passed** (`tests/color.test.ts`: conversion, WCAG contrast, alpha compose, OKLCH clustering, role inference, all 5 exporters) |
| `npm run build` (`wxt build`) | ✅ `.output/chrome-mv3`, **557.06 kB**; warning `caniuse-lite` 7 months old |
| `npm run test:e2e` (Playwright, `headless:false`, loads built ext) | ✅ 1 passed — but see **B18 (weak e2e)** |
| **Live Chromium probe** | results below |

### Verified live in Chromium
- Service worker starts; content-script injection `PING → chrome.scripting.executeScript('/content-scripts/content.js') → PONG` (the `ensureContentScript` pattern in `src/shared/messaging.ts`).
- **Sampler:** pure `#ff0000` block → bar shows `#FF0000`; click → **clipboard `#ff0000`**, **`Copied #ff0000`** toast (`.toast.success.visible`), `onylogy.recent=['#ff0000']`, `onylogy.lastPicked='#ff0000'`, sampler unmounted; `captureVisibleTab` pipeline works.
- **Inspector:** `INSPECT_START`/`INSPECT_STOP`, `active`, `onylogy-root` overlay host, Escape handling, status after stop.
- **WCAG math verified:** white-on-`#12b886`=2.55, white-on-`#7c5cff`=4.35 (AA-large only), `#111`-on-`#f3f4f6`=17.16, black-on-white=21; correct thresholds 4.5/3/7/4.5.
- **Palette** on a normal page: scanned 7, 3 a11y pairs, percentages sum ~100.
- **Popup** renders, no JS errors; `UnsupportedNotice` on non-injectable pages; `pageErrors=[]`.
- **Shipped manifest correct:** `activeTab`/`scripting`/`storage`, **no host permissions**, `commands.pick-color` `Alt+Shift+P`, `content_scripts:[]`, runtime injection, MV3 worker, icons, `version 0.1.1`, name "Onylogy Color Picker".

---

## 3. Bugs found (most important first)

### A. Functional bugs (contradict documented behavior)

1. **A11y checker produces nothing on pages with no explicit background.**
   `computeEffectiveBackground` (`src/content/extractor.ts:107-128`) only composites `background-color` layers and never flattens over a base; a page where nothing sets `background-color` yields `a=0`, and `effectiveBg.a > 0.5` (`extractor.ts:63`) **drops every pair**. Browsers render such pages on **white canvas**. Existing `flattenStack(..., WHITE)` (`src/shared/color/compose.ts:14-22`) is unused.
   **Empirical:** bare `<h1>`/`<p>` page (real contrast 21:1) → `a11y: []`.
   *Fix:* flatten over **WHITE**; use canvas/body bg; don't require `a>0.5`.

2. **Dark *text* color reported as `background`; page background missed.**
   `inferRoles` (`src/shared/color/roles.ts:29-41`) mixes `textSamples` + `bgSamples` into one pool; any low-chroma dark cluster → `background`. `ColorRole` declares `'text'|'border'` (`src/shared/types.ts:18-25`) but never emits them.
   **Empirical:** bare page → `[#000000 "background" 100%]`; `#111111` "background"; `#f3f4f6` page bg shown as `#fafbfc`.
   Also **OKLCH clustering area-averages near-duplicates** (`cluster.ts:34-52`): pure `#ffffff` → `#fafbfc`. README promises exact hex + roles + "% of visible area."

3. **`indeterminate` never emitted; gradient/image-background text silently dropped.**
   README (`README.md:153`) says indeterminate is honestly marked; `A11yPair.indeterminate` exists; comment `extractor.ts:123` says "flag indeterminate"; but `indeterminate:false` always (`extractor.ts:76`), `hasImage → return null`, `if (effectiveBg …)` skips; `AccessibilityTab` never renders it.
   **Empirical:** text over `linear-gradient` → `a11yCount=0`, `indeterminateCount=0`.

4. **Element Inspector background is wrong.**
   `collectColors` (`src/content/inspector.ts:107-134`) uses `rgbaToHex`, which **drops alpha** (`src/shared/color/convert.ts:28-36`):
   - transparent background → **`#000000`** (Overlay always shows Background since `'#000000'` truthy, `Overlay.tsx:20`); README explicitly says **not** the literal `rgba(0,0,0,0)`.
   - semi-transparent `rgba(255,0,0,0.5)` → `#ff0000`.
   - **no ancestor alpha-compositing**, contradicting README "alpha compositing through parent layers so you see the *effective* visible color."
   - `backgroundEffective` (`inspector.ts:124`) set (only = own opaque hex, not composited) but **never rendered**.
   **Empirical.**

5. **Border shown when there is no border.**
   `border-*-color` checks `a > 0` but not `border-*-style !== 'none'` / non-zero `border-*-width`; computed `border-*-color` returns `currentColor`.
   **Empirical:** borderless `<div>` → `Border #333333` / `#000000`. README says "All four border colors."

6. **CSS custom properties feature is dead.**
   `cssVariables` collected (`inspector.ts:151-169`) but **never rendered** (`Overlay.tsx` ignores it); collector scans **only the inline `style` attribute** for `var(--x)`, not stylesheets (`document.styleSheets` fetched then `void sheets`, `inspector.ts:167`); `var()` in CSS files isn't found. README promises "CSS custom properties — any `var(--name)` usage is resolved and shown."
   (Note `background: var(--brand)` in a stylesheet *is* shown as resolved Background because the browser resolves it; only the CSS-vars section is missing.) **Empirical.**

7. **Palette/A11y scanner can skip whole subtrees.**
   `walkVisibleElements` (`src/content/dom-walk.ts:10-38`) `continue`s on an invisible/small parent **before recursing**, so children are never visited. A parent with rect area `< minArea`(64), `visibility:hidden` (child `visibility:visible` **renders**!), `opacity:0`, or **zero-height `<body>` with absolutely-positioned children** kills everything. **Empirical:** zero-height-body page → `scanned:0`, empty palette.
   `elementVisible` also ignores **viewport intersection** — off-screen content counts in "visible area %"; CSS `opacity`/`visibility` inheritance not composed for scoring. ("visible DOM" / "% of visible area.")

8. **A11y contrast ignores CSS `opacity` and text alpha.**
   `relativeLuminance` (`contrast.ts:8-14`) ignores `a`; contrast uses raw `text`; `elementVisible` filters `opacity==0` elements but `opacity:0.5` text/bg isn't composited; gradient/image → see #3. Semi-transparent text can score wrongly-PASSING. Accuracy gap vs "effective background (alpha composited through ancestors)."

9. **Role inference `appearsOnInteractive` can miss.**
   `interactiveColorAreas` keyed by `quantHex(raw bg)` vs `quantHex(cluster.averaged rgba)` (`extractor.ts:49-52,91-94`); README "primary = highest-area non-neutral on interactive." Worked in my test; fragile. Palette `percentage` includes off-screen area (#7).

### B. Dead code / doc & packaging inconsistencies

10. **Version drift (4 sources):** `package.json` `0.1.1`; `wxt.config` `0.1.1`; built manifest `0.1.1`; **popup header hardcoded `v0.1.0`** (`entrypoints/popup/App.tsx:280`); **committed `package-lock.json` says `name:"onylogy-studio", version:"0.1.0"`** while `package.json` says `onylogy-color-picker@0.1.1`.
11. **`package-lock.json` out of sync** with `package.json` in git; simply running `npm` re-syncs it. `package.json` name `onylogy-color-picker` vs lock name `onylogy-studio`.
12. **Missing `LICENSE` + no `license` field** in `package.json`, though README says "MIT … See LICENSE", `PRIVACY.md` says MIT, npm convention. (Sibling `Onylogy-Font-Checker` has a LICENSE.)
13. **`STORE_RECENT` background handler is dead** (`entrypoints/background.ts:9-12`): nothing sends it; not in `RuntimeMsg`; content script writes `chrome.storage.local` directly (`src/content/sampler/mount.tsx`).
14. **Legacy `PICK_COLOR` native-EyeDropper path dead** (`content.ts:97-105`, `src/content/eyedropper.ts`): popup uses `START_SAMPLER`; "kept for back-compat" but no sender; `reason:'unsupported'` on Firefox.
15. **`Prefs.theme` unused** (`storage.ts:12,18`, `'dark'`, never read); README says **light** theme (`README.md:38`, line 453 says dark theme *planned*).
16. **`UnsupportedNotice` wording:** claims pages with **strict CSP** unsupported + "Open any https page", but `isInjectablePage` (`messaging.ts:108-115`) only checks scheme (`http/https/file`), injection works on CSP pages; `reason` prop never passed; `file://` additionally needs Chrome "Allow access to file URLs" (README says so; notice doesn't); `UnsupportedNotice` says no `<all_urls>`… fine.
17. **Firefox contradiction:** `dev:firefox`/`build:firefox` scripts + `wxt build -b firefox`, but README says Firefox unsupported (no `EyeDropper`). Runtime untested here. `wxt.config` `webExt.binaries.chrome` points at `/Applications/Vivaldi.app/…` for `npm run dev`.
18. **Weak e2e:** `tests/e2e/inspect.spec.ts` loads the extension then asserts `getComputedStyle` on fixture elements (not extension behavior); title says "content script injects… and reports background hex" but no injection/overlay/sampler check; `file://` + injection untested; `headless:false`; `test.skip` if no build; `baseURL` unused; no popup/clipboard/storage coverage. `computeEffectiveBackground`, `walkVisibleElements`, sampler, messaging untested.
19. **CSS-vars export vs README (minor):** emits extra `-hsl`, `@supports` oklch; fine. `oklch` hue `0` when achromatic; `formatRgb` commas; `rgbaToHex` drops alpha (see #4).
20. **Cleanup nits:** stale `caniuse-lite`; `console.warn` in clipboard fallback; `PRIVACY.md` lists prefs = format + sampling size but `theme`, `lastPicked`, `lastPalette` are stored; `UnsupportedNotice` …; `ColorRole 'text'/'border'` unused; `A11yPair.indeterminate` unused (see #3); `backgroundEffective` unused (see #4); `elementSelector` duplicates `shortSelector`; `STORE_RECENT` (#13).

---

## 4. What's solid (no issue found)

- **Color math via culori:** hex/rgb/hsl/oklch round-trips; **WCAG 2.1 contrast** (0.03928, correct coefficients 0.2126/0.7152/0.0722, +0.05, 2-dp); **AA/AAA** 4.5/3/7/4.5; **alpha `compose`** (`compose.ts`); `flattenStack(WHITE)` exists (unused); **OKLCH clustering** + `oklchDeltaE`; `CSS.escape`.
- **Sampler:** `captureVisibleTab`→`ImageBitmap`; CSS→device-pixel `dpr`; 1/3/5/9 averaging (`SampleBuffer`); 13px lens; edge handling; element outline/selector; Esc; scroll-refresh; format/size persistence; `stopSampler` cleanup.
- **Clipboard `copyText`:** `navigator.clipboard` + `execCommand('copy')` fallback + focus restore; popup copy paths use it. (Inspector copy uses raw `navigator.clipboard`, no fallback — minor.)
- **Recents/persistence:** `onylogy.recent` (lowercase, dedupe, 50), `onylogy.lastPicked`, `onylogy.lastPalette`, `onylogy.prefs`; `chrome.storage.local` only.
- **Messaging:** typed `RuntimeMsg`/`RuntimeReply`; `ensureContentScript`; `isInjectablePage`; `PING/PONG`; safe `sendResponse` patterns; port lifecycle (inspector survives popup close; rebind on reconnect).
- **Permissions/privacy:** `activeTab`-only least privilege; `scripting`; `storage`; no `<all_urls>`; **no network requests** (`capture.ts` loads data-URL in-process; README/PRIVACY claims hold).
- **Exporters:** CSS-vars / Tailwind / SCSS / JSON / Kadence (pure, unit-tested; `@supports` oklch; Tailwind `theme.extend.colors`; Kadence experimental `palette`+`second`+`third`).
- **UI:** keyboard `1-4`/`P`/`C`/`Esc`; `Alt+Shift+P`; Shadow DOM isolation + `all:initial`; `adoptedStyleSheets`; format toggles; `UnsupportedNotice`; recents; persistence of `defaultFormat`/`sampleSize`.
- **Build:** valid MV3; ~557 kB (<560 kB claim); icons; no `content_scripts` (runtime injection); no host permissions; Chrome + Firefox outputs.

---

## 5. Recommended fixes (ordered)

1. `computeEffectiveBackground`: flatten over **WHITE** (reuse `flattenStack`); use canvas/body bg; marker for image/gradient; emit **`indeterminate:true`** pairs; don't drop; don't require `a>0.5`.
2. Honor `indeterminate` end-to-end; render in `AccessibilityTab`.
3. **Inspector:** `background:null` when `a===0`; raw `rgba(...)` or composited hex; **check `border-*-style/width`**; composite ancestors into `backgroundEffective` and **render it**; **render `cssVariables`**; scan **stylesheets**; reuse `copyText`.
4. `walkVisibleElements`: recurse children even when parent invisible/small; per-child `visibility` re-check (`display:none`/`opacity:0` parents can't have visible children; `visibility:hidden` can); handle zero-area `<html>/<body>`; optional **viewport clipping** for "visible area" + sampler parity.
5. **Contrast:** composite `opacity` (element + ancestors) + text alpha vs effective background.
6. **Roles:** separate text vs background samples; emit `text`/`border`; don't label dark text `background`; fix `appearsOnInteractive`.
7. Don't cluster-merge exact output colors (report exact top + merged cluster).
8. **Cleanup:** remove `STORE_RECENT`, legacy `PICK_COLOR`, `Prefs.theme`, `void sheets`; implement or drop `backgroundEffective`; pick one theme claim.
9. **Versioning:** single source (read `package.json`; drop hardcoded `v0.1.0`); sync `package-lock`; add `license:"MIT"` + `LICENSE`.
10. **`UnsupportedNotice`:** correct CSP/`file://`/scheme wording; use `reason`.
11. **E2E:** assert injection, `EXTRACT_PALETTE`, sampler + clipboard + toast, popup tabs, no console errors; allow headless; remove `baseURL`.
12. **Tests:** cover `computeEffectiveBackground`, `walkVisibleElements`, `collectColors`, contrast-with-opacity; refresh `caniuse-lite`; reconcile `build:firefox`.

---

## 6. What I could NOT verify here

- **Real toolbar click** granting `activeTab` + **`Alt+Shift+P` `chrome.commands`** in a real browser (verified injection + `START_SAMPLER` + manifest; per API contract `activeTab` is granted on action click/command). **Test manually once in Chrome.**
- **Pixel accuracy at `devicePixelRatio > 1` / sub-pixel** (probe ran dpr=1; code has `dpr` scaling + `Math.round`). Test on HiDPI.
- **Firefox build** output (scripts exist; runtime untested; no `EyeDropper`).
- **Popup rendering inside a real Chrome popup** (probe opens `popup.html` as a tab → correctly `UnsupportedNotice`; renders cleanly; no errors).
- **Clipboard** end-to-end depends on focus + transient activation; `execCommand` fallback exists; probe (dpr=1, granted read) succeeded.

---

*Generated by automated review on 2026-12-01. No project source files were modified.*
