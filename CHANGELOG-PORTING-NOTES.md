# Onylogy Font Checker — change log for porting to the color extension

Comprehensive list of every change made to the Font Checker. Each entry is
self-contained so it can be evaluated against the Color Picker extension
and **skipped if it doesn't apply** (e.g. the entry is color-specific or
fixes a bug that doesn't exist in the color codebase).

For each item:
- **Why** — the user-facing problem it solves
- **Where** — files touched
- **Skip if** — when this fix doesn't apply

---

## 1. Rebrand — package name, author, version

- **Why:** Identity / authorship.
- **Where:** `package.json`, `wxt.config.ts` (manifest `name`, `description`,
  `version`, `action.default_title`), `entrypoints/popup/index.html` `<title>`.
- **Color-side equivalent:** rename to whatever the color extension is being
  branded as (e.g. "Onylogy Color Picker" by Ehasanul Haque, github link
  `https://github.com/ehasan28`).
- **Skip if:** branding is already set.

## 2. Brand color #004BD1 (not amber)

- **Why:** Brand consistency. Original used `#f5b651` (amber) which the
  user disliked.
- **Where:** `entrypoints/popup/styles.css` (CSS vars), Tailwind config
  reads vars so no change there. Toolbar icon SVG in
  `scripts/gen-icons.mjs` uses the brand color.
- **Skip if:** the color extension already uses `#004BD1` everywhere.

## 3. Light/dark theme toggle with light as DEFAULT

- **Why:** User explicitly said "Light mode will be the default UI".
- **Where:**
  - `src/shared/types.ts` — `ThemeName = 'light' | 'dark'`, `Prefs.theme`.
  - `src/shared/storage.ts` — `DEFAULT_PREFS.theme = 'light'`.
  - `entrypoints/popup/hooks/useTheme.ts` — new hook that writes
    `data-theme="…"` on `<html>` and persists to `chrome.storage.local`.
  - `entrypoints/popup/index.html` — `<html lang="en" data-theme="light">`.
  - `entrypoints/popup/styles.css` — two scopes:
    `:root, :root[data-theme="light"] { ... }` and
    `:root[data-theme="dark"] { ... }`. No `prefers-color-scheme`
    fallback so default behavior is predictable.
  - `tailwind.config.ts` — `darkMode: ['class', '[data-theme="dark"]']`.
  - `App.tsx` — Sun/Moon toggle button in the header, `T` keyboard shortcut.
- **Skip if:** color extension already has light/dark with light default.

## 4. AA-compliant token contrast in both themes

- **Why:** User reported "the contrast is not good, some section / text is
  not readable at all" and the same complaint twice more.
- **Where:** `entrypoints/popup/styles.css`. Final values verified for AA:
  ```
  LIGHT  --fg #0d1424  --fg-muted #4b5468 (7.5:1)  --fg-dim #6e7585 (4.7:1)
  DARK   --fg #ffffff  --fg-muted #d8dde8 (13:1)   --fg-dim #aab1c0 (7:1)
  ```
  Semantic colors also tuned per theme (ok / warn / bad).
- **Skip if:** the color extension already passes AA in both themes.

## 5. `--accent-contrast` token (text on brand surfaces)

- **Why:** Primary buttons / active chips put text on the brand color.
  Hardcoding `text-bg` (background color) flipped to invisible in some
  themes. A dedicated contrast token resolves cleanly per theme.
- **Where:**
  - `styles.css` — `--accent-contrast: #ffffff` in light, `#0c0e14` in
    dark (where the accent is a lighter blue and dark text reads better).
  - `tailwind.config.ts` — `accent.contrast` color entry.
  - `components/ui/Button.tsx` — `primary` variant uses
    `text-accent-contrast`.
  - `components/ui/ToggleGroup.tsx` — active item uses
    `text-accent-contrast`.
  - `tabs/AccessibilityTab.tsx` — filter chip active state uses
    `text-accent-contrast`.
- **Skip if:** already handled.

## 6. Global button reset (Tailwind preflight is disabled)

- **Why:** Without preflight, browser default `<button>` styling (gray
  background, border, system font) leaked through. The 80x28 outlined
  rectangles around copy icons in the user's screenshot were browser
  defaults, not my variants.
- **Where:** `entrypoints/popup/styles.css`, add:
  ```css
  button {
    background: transparent;
    border: 0;
    padding: 0;
    margin: 0;
    font: inherit;
    color: inherit;
    cursor: pointer;
    appearance: none;
    -webkit-appearance: none;
  }
  a { color: inherit; text-decoration: none; }
  ```
- **Skip if:** color extension uses Tailwind preflight on, or already
  has a similar reset.

## 7. Drop `min-w-20` on icon-only CopyButton

- **Why:** Icon-only buttons (no label) were 80px wide rectangles instead
  of compact squares.
- **Where:** `components/CopyButton.tsx` — `min-w-20` is now conditional
  on `label` being present.
- **Skip if:** color extension doesn't use CopyButton or already handles
  this correctly.

## 8. Lift `ghost` variant text color

- **Why:** `text-fg-muted` faded into the background for small icon
  buttons. `text-fg` reads as a proper affordance and the hover state
  still differentiates.
- **Where:** `components/ui/Button.tsx`:
  ```
  ghost: 'text-fg hover:bg-bg-elev hover:text-accent'
  ```
- **Skip if:** no ghost variant or already lifted.

## 9. Bricolage Grotesque (display) + Montserrat (body) + JetBrains Mono (values)

- **Why:** User asked specifically for these.
- **Where:**
  - `entrypoints/popup/index.html` — Google Fonts `<link>` with all three
    families + preconnect.
  - `entrypoints/popup/styles.css` — `--display-font`, `--sans-font`,
    `--mono-font` CSS vars.
  - `tailwind.config.ts` — `fontFamily: { display, sans, mono }`.
  - `src/content/overlay/mount.tsx` — same `<link>` injected into the
    Shadow DOM root so the overlay also uses the right faces.
- **Skip if:** color extension doesn't need typography updates.

## 10. Toolbar icon — transparent background + brand-blue "Aa" wordmark

- **Why:** User said "styled text icon with our blue color, background
  should be transparent".
- **Where:** `scripts/gen-icons.mjs` — emits transparent PNGs with capital
  "A" in display serif + lowercase "a" in sans, both at `#004BD1`. Sharp
  preserves alpha; verified `RGBA` format on output.
- **Skip if:** color extension wants a different mark.

## 11. Popup header — simple logo + author link to GitHub

- **Why:** User asked for the name "Onylogy Font Checker" by Ehasanul
  Haque linked to `https://github.com/ehasan28`.
- **Where:** `entrypoints/popup/App.tsx` `Header` — solid brand-color
  rounded square with white "Aa" in Bricolage Grotesque; author name is
  an `<a target="_blank" rel="noreferrer noopener">`.
- **Skip if:** branding already correct.

## 12. Compact "Recent Fonts" chip — own typeface preview

- **Why:** Chips were `CopyButton`s with icon + label, which crowded the
  family name and truncated longer ones.
- **Where:** New file `components/FontChip.tsx`. Renders the family name
  in **its own typeface** so each chip doubles as a preview, with a
  hover-revealed copy icon that morphs Copy → Check on click.
- **Skip if:** N/A — color-side equivalent would be "Recent Colors", which
  is a different visual model (color swatches, not type previews).

## 13. Connection bug: "Connecting…" forever

- **Why:** Tabs opened *before* the extension was installed / reloaded
  have no content script. `chrome.tabs.connect()` returned a port that
  immediately disconnected.
- **Where:** `entrypoints/popup/hooks/useInspectPort.ts`. Added a
  `ensureContentScript(tabId)` step that:
  1. `chrome.tabs.sendMessage({ type: 'PING' })` to probe.
  2. If it throws, call `chrome.scripting.executeScript({ target: { tabId }, files: ['/content-scripts/content.js'] })` to inject.
  3. Brief 60-80 ms settle.
  4. Then `chrome.tabs.connect(...)`.
- **Skip if:** color extension already has injection fallback (it might —
  the original color extension we copied from didn't have this bug
  documented, so worth checking).

## 14. Surfaced error banner instead of infinite spinner

- **Why:** Don't leave the user staring at "Connecting…" when something
  failed. Auto-disarm + show what went wrong.
- **Where:** `useInspectPort.ts` exposes `error: string | null`;
  `App.tsx` renders a red banner under the header on error.
- **Skip if:** color extension already handles error states.

## 15. Decouple inspect mode from the popup port lifetime

- **Why:** Original architecture tied the inspector to the live port —
  the moment the user clicked anywhere on the page, the popup closed,
  the port disconnected, and the inspector died. Unusable.
- **Where:**
  - `src/shared/messaging.ts` — new message types: `INSPECT_START`,
    `INSPECT_STOP`, `INSPECT_STATUS_QUERY`, `INSPECT_STATUS`,
    `CLEAR_PINS`, `CLEAR_PINS_ACK`.
  - `entrypoints/content.ts` — content script holds `inspectActive`
    boolean. `enableInspect()` / `disableInspect()` are independent of
    the port. The port is opened only to MIRROR hover data into the
    popup; disconnect no longer stops the inspector.
  - `useInspectMode` (renamed from `useInspectPort`) — on mount, sends
    `INSPECT_STATUS_QUERY` to learn current state, opens the live port
    only if inspect is already active.
  - When the page-side state changes (Escape, etc.) the content script
    broadcasts `INSPECT_STATUS` over the port so the popup button stays
    in sync.
- **Skip if:** color extension's eyedropper is fundamentally a one-shot
  operation (likely true) and doesn't need persistent mode. The same
  pattern still applies to "sampler" / "inspector" modes though.

## 16. Pin-on-click (multi-card persistence)

- **Why:** WhatFont-style. Click any text to pin a snapshot card; the
  cursor-follow tooltip continues.
- **Where:**
  - `typography-inspector.ts` — captures clicks in inspect mode, calls
    `onClick(data, position)`.
  - `src/content/overlay/mount.tsx` — `pin(data, position)` adds to
    `pinnedCards: PinnedCard[]`.
  - `src/content/overlay/Overlay.tsx` — separate `<PinnedCardView>` per
    card with its own × close button.
- **Color-side equivalent:** "Pinned color samples" — same pattern but
  with color swatches. Probably worth porting once color inspect mode
  exists.
- **Skip if:** color extension doesn't have a hover-inspect feature.

## 17. Pinned cards anchored to **document**, not viewport

- **Why:** Pinned cards stuck to the screen during scroll instead of
  scrolling with the page content where they were pinned.
- **Where:** `src/content/overlay/mount.tsx`:
  - Capture document coords at pin time:
    `documentX = clientX + window.scrollX; documentY = clientY + window.scrollY`.
  - `scrollX = motionValue(window.scrollX)`,
    `scrollY = motionValue(window.scrollY)` updated on
    `window.scroll` + `resize`.
  - `Overlay.tsx` uses
    `useTransform(scrollX, sx => documentX - sx)` on each pinned card so
    its viewport position is `documentX - currentScroll`. **No React
    re-renders on scroll**; transforms update natively.
- **Skip if:** N/A for popup-only features. Applies if color extension
  pins cards on the page.

## 18. Floating-card position bound DIRECTLY to mousemove

- **Why:** The floating tooltip lagged. Two causes:
  (a) `useSpring` smoothing added a visible tail;
  (b) position only updated when the inspector found a *new* target —
      dragging across a single paragraph froze the card.
- **Where:** `src/content/overlay/mount.tsx`:
  - `pointerX = motionValue(0); pointerY = motionValue(0)` created
    OUTSIDE React.
  - Global `document.addEventListener('mousemove', ...)` updates the
    motion values directly: `pointerX.set(x); pointerY.set(y)`.
  - `Overlay.tsx` passes these as `style={{ x: pointerX, y: pointerY }}`
    on the `<motion.div>`. **No React render per frame; 1:1 cursor follow.**
- **Skip if:** color extension's hover tooltip already feels snappy.

## 19. Placement algorithm — clamp instead of flip

- **Why:** When the cursor was near the bottom of the viewport, the
  tooltip flipped ABOVE the cursor, which felt inconsistent.
- **Where:** `mount.tsx`, `placeAt(clientX, clientY, w, h)`:
  - Horizontal: prefer right of cursor; only flip to LEFT if there's no
    room right; clamp as last resort.
  - Vertical: prefer below; **clamp** to viewport bottom — never flip
    above the cursor.
  - Separate dimensions for the small hover card (`220×60`) vs the full
    pinned card (`320×260`) for accurate edge math.
- **Skip if:** color extension's tooltip placement is already consistent.

## 20. Frosted-glass card background (subtle transparency)

- **Why:** User asked for "background can be little transparent if
  possible".
- **Where:** `src/content/overlay/overlay.css` `.card`:
  ```css
  background: rgba(255, 255, 255, 0.86);  /* light */
  background: rgba(12, 14, 20, 0.78);     /* dark, via [data-theme="dark"] */
  backdrop-filter: blur(14px) saturate(180%);
  -webkit-backdrop-filter: blur(14px) saturate(180%);
  ```
  Borders also semi-transparent (rgba) to feel integrated with the blur.
- **Skip if:** color extension doesn't have overlay cards on the page.

## 21. Compact floating card — family name only

- **Why:** User wants the hover tooltip lightweight; the pinned card
  carries the full detail.
- **Where:** `Overlay.tsx` — `.card.hover` renders just a `<accent-dot>`
  + family name + `[Click] to pin · [Esc] to exit` hint.
  `.card.pinned` renders the full Family / Weight / Size / Line /
  Tracking / Color / Transform rows.
- **Skip if:** color extension uses a different inspect UX.

## 22. Inline copy icons next to every value

- **Why:** Each row should be copyable without an extra click target far
  away.
- **Where:** `Overlay.tsx` — `<Row>` component renders a small
  transparent `<CopyIcon>` button on the right of every row; icon morphs
  Copy → Check for 1.2s on success.
  Same pattern in popup-side `TypographyCard.tsx` (uses the existing
  `CopyButton` with `label=""` now-compact mode).
- **Skip if:** color extension already has per-row copy.

## 23. Refined close button on pinned cards

- **Why:** First pass was too heavy (solid background, border, 20px) and
  sat awkwardly at the card edge.
- **Where:** `overlay.css`:
  - `.close-btn` — 18px, transparent at rest, accent-tinted background
    on hover, `top: 10px; right: 10px`, no border.
  - `.card.pinned` — padding back to a balanced `14px 16px`.
  - `.card.pinned .card-body > .row:first-child { padding-right: 22px; }`
    so the first row's value column doesn't run under the × button.
- **Skip if:** color extension doesn't have pinned cards.

## 24. Escape key exits inspect mode + clears pins

- **Why:** Quick exit from anywhere; user also asked for full reset
  (pins clear) in the second pass.
- **Where:**
  - `typography-inspector.ts` — third `escapeCb` parameter to
    `startInspector`. Document `keydown` listener (capture phase) fires
    `onEscape()` and `preventDefault/stopPropagation` on Escape.
  - `entrypoints/content.ts` — wires `() => disableInspect()` (no
    `keepPins` flag), so the overlay destroys including its cards.
  - `App.tsx` — popup-side Escape also calls `stopInspect()` for users
    who hit Esc in the popup.
- **Skip if:** color extension already has an escape handler.

## 25. Persistent inspect mode + status mirror

- **Why:** Inspect mode needs to survive popup-close.
- **Where:** Covered in #15. The content script also writes status back
  through the port (`INSPECT_STATUS` messages with `active`, `pinCount`)
  so the popup re-syncs when reopened.
- **Skip if:** color extension already manages persistent state.

## 26. Browser-wide keyboard shortcut

- **Why:** "I want browser shortcut to start inspecting and close
  inspecting."
- **Where:**
  - `wxt.config.ts` — `manifest.commands['toggle-inspect']` with
    suggested key `Alt+Shift+F`. User-remappable at
    `chrome://extensions/shortcuts`.
  - `entrypoints/background.ts` — `chrome.commands.onCommand` listener.
    PING → inject if missing → INSPECT_STATUS_QUERY → dispatch START or
    STOP. Same injection fallback as the popup hook.
- **Skip if:** color extension's primary action (pick color) is already
  bound to a browser shortcut or doesn't need one.

## 27. Auto-arm inspect on popup open

- **Why:** "When I click the extension logo, it should start inspecting
  right away and show the extension controls."
- **Where:** `useInspectPort.ts` — `autoStart?: boolean` option. After
  the mount-time `INSPECT_STATUS_QUERY` resolves, if inspect is OFF and
  `opts.autoStart`, automatically send `INSPECT_START` and open the live
  port. `App.tsx` passes `{ autoStart: true }`.
- **Skip if:** color extension's eyedropper should require an explicit
  user action.

## 28. Status bar in popup (live indicator, pin count, clear-all)

- **Why:** User feedback on inspect state needs to be visible without
  hunting for it.
- **Where:** `App.tsx` `<StatusBar>` — renders a thin bar under the
  header when `inspectActive || pinCount > 0 || error`. Shows the live
  pulse dot, "Inspecting · hover or click to pin", pin count, and a
  Trash icon button that calls `clearPins`.
- **Skip if:** the color extension has its own status pattern.

## 29. Build / verify pipeline

- **Why:** Every change ran through these gates before being marked done.
- **Where:** package.json scripts.
  ```
  npm run compile   # tsc --noEmit
  npm test          # vitest run (32 tests across parse/scale/readability/exporters)
  npm run build     # wxt build
  npm run test:e2e  # playwright load packed extension, assert computed styles
  ```
- **Skip if:** the color extension already has equivalent gates.

---

## Recurring problems & rules of thumb (apply broadly)

These showed up multiple times during the Font Checker work. Worth
checking against the color extension proactively:

1. **Button contrast fails after disabling Tailwind preflight.** Fix
   with a global `<button>` reset (see #6).
2. **Text on brand surfaces** — always use `--accent-contrast`, never
   `text-bg` or hardcoded white/black (see #5).
3. **"Connecting…" forever** — `chrome.tabs.connect()` doesn't throw
   when there's no listener; the port just instantly disconnects. Always
   PING first and inject if needed (see #13).
4. **Popup-tied state dies on click** — popup closes on focus loss.
   Anything that should survive that needs to live in the content script
   or background, not the popup (see #15).
5. **Cursor-follow lag** comes from spring smoothing AND from gating the
   position update on "did the target change". Bind to mousemove
   directly via motion values, not React state (see #18).
6. **Cards anchored to viewport** look broken on scroll. Convert click
   coords to document coords and reproject via scroll motion values (see
   #17).
7. **Flipping a tooltip above the cursor at the bottom of the viewport**
   feels worse than clamping it. Prefer clamping (see #19).
8. **Pinned UI must always have a way out.** Escape clears it, the
   popup status bar offers a Trash button, and each card has a × of its
   own. (#23, #24, #28).
9. **Auto-injection of the content script via `chrome.scripting.executeScript`
   solves a whole class of "extension was just installed and existing
   tabs don't work" bugs.** Apply both in the popup hook and in the
   background command handler (#13, #26).
10. **Toolbar icon** uses transparent PNG + brand color glyphs at sizes
    16/32/48/96/128 (#10).

---

End of list.
