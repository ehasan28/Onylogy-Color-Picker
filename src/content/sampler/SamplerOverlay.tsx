import { useCallback, useEffect, useReducer } from 'react';
import { X, RefreshCw } from 'lucide-react';
import type { SampleSize } from '../../shared/messaging';
import type { ColorFormat } from '../../shared/types';

export interface SamplerState {
  hex: string;
  rgb: string;
  hsl: string;
  oklch: string;
  swatchColor: string;
  cursor: { x: number; y: number } | null;
  element: {
    tag: string;
    selector: string;
    rect: { x: number; y: number; width: number; height: number };
  } | null;
  size: SampleSize;
  format: ColorFormat;
  hasCapture: boolean;
}

export interface SamplerCallbacks {
  onSizeChange(size: SampleSize): void;
  onFormatChange(format: ColorFormat): void;
  onClose(): void;
  onRefresh(): void;
  /** Called once per frame after mount so the host can attach to the lens canvas. */
  onLensCanvas(canvas: HTMLCanvasElement | null): void;
}

const LENS_OFFSET = 24;
const LENS_SIZE = 132;

export function SamplerOverlay({
  getState,
  subscribe,
  callbacks,
}: {
  getState: () => SamplerState;
  subscribe: (cb: () => void) => () => void;
  callbacks: SamplerCallbacks;
}) {
  // The sampler mutates a single shared `state` object and calls notify() on
  // each tick. React's setState would compare references with Object.is and
  // bail out — so we force a render and read fresh state on each pass instead.
  const [, forceRender] = useReducer((c: number) => c + 1, 0);

  useEffect(() => {
    return subscribe(forceRender);
  }, [subscribe]);

  const state = getState();

  // Callback ref for the lens canvas. The lens is conditionally rendered, so a
  // useRef + useEffect would only see lensRef.current = null at the one time
  // the effect runs (on mount, before the cursor has moved). A callback ref
  // fires immediately whenever React attaches or detaches the canvas.
  const setLensCanvas = useCallback(
    (c: HTMLCanvasElement | null) => {
      callbacks.onLensCanvas(c);
    },
    [callbacks],
  );

  const lensPos = computeLensPosition(state.cursor);
  const outlineRect = state.element?.rect ?? null;

  return (
    <div className="root">
      {/* dashed outline of the element under cursor */}
      {outlineRect && (
        <div
          className="element-outline"
          style={{
            left: outlineRect.x,
            top: outlineRect.y,
            width: outlineRect.width,
            height: outlineRect.height,
          }}
        />
      )}

      {/* full-viewport click capture */}
      <div className="surface" />

      {/* Top control bar */}
      <div className="bar" onMouseDown={(e) => e.stopPropagation()}>
        <select
          className="size-select"
          value={state.size}
          onChange={(e) =>
            callbacks.onSizeChange(Number(e.target.value) as SampleSize)
          }
          title="Sample size"
        >
          <option value={1}>Point sample</option>
          <option value={3}>3 × 3 average</option>
          <option value={5}>5 × 5 average</option>
          <option value={9}>9 × 9 average</option>
        </select>

        <div className="swatch" style={{ background: state.swatchColor }} />

        <div className="cell">
          <span className="cell-key">RGB</span>
          <span className="cell-thin">{state.rgb}</span>
        </div>
        <div className="cell">
          <span className="cell-value">{state.hex.toUpperCase()}</span>
        </div>

        {state.element && (
          <>
            <div className="sep" />
            <div className="cell">
              <span className="cell-thin">
                {Math.round(state.element.rect.width)}×
                {Math.round(state.element.rect.height)}
              </span>
            </div>
            <div
              className="cell"
              title={state.element.selector}
              style={{ maxWidth: 220, overflow: 'hidden' }}
            >
              <span
                className="cell-thin"
                style={{
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {state.element.selector}
              </span>
            </div>
          </>
        )}

        <div className="sep" />

        <FormatToggle
          value={state.format}
          onChange={callbacks.onFormatChange}
        />

        <button
          type="button"
          className="iconbtn"
          title="Refresh capture"
          onClick={callbacks.onRefresh}
        >
          <RefreshCw size={14} strokeWidth={2.2} />
        </button>
        <button
          type="button"
          className="iconbtn"
          title="Close sampler (Esc)"
          onClick={callbacks.onClose}
        >
          <X size={14} strokeWidth={2.4} />
        </button>
      </div>

      {!state.hasCapture && (
        <div className="hint">
          <span>Loading viewport…</span>
        </div>
      )}
      {state.hasCapture && !state.cursor && (
        <div className="hint">
          <span>Move your cursor to sample · click to capture ·</span>
          <kbd>Esc</kbd>
          <span>to cancel</span>
        </div>
      )}

      {/* Zoom lens */}
      {lensPos && state.hasCapture && (
        <div
          className="lens"
          style={{
            left: lensPos.x,
            top: lensPos.y,
            width: LENS_SIZE,
            height: LENS_SIZE,
          }}
        >
          <canvas ref={setLensCanvas} width={LENS_SIZE} height={LENS_SIZE} />
          <div
            className="lens-crosshair"
            style={{ borderColor: pickedReadableBorder(state.hex) }}
          />
        </div>
      )}
    </div>
  );
}

function FormatToggle({
  value,
  onChange,
}: {
  value: ColorFormat;
  onChange(f: ColorFormat): void;
}) {
  const FORMATS: ColorFormat[] = ['hex', 'rgb', 'hsl', 'oklch'];
  return (
    <div className="format-toggle">
      {FORMATS.map((f) => (
        <button
          key={f}
          type="button"
          className={value === f ? 'active' : ''}
          onClick={() => onChange(f)}
        >
          {f}
        </button>
      ))}
    </div>
  );
}

function computeLensPosition(
  cursor: SamplerState['cursor'],
): { x: number; y: number } | null {
  if (!cursor) return null;
  let x = cursor.x + LENS_OFFSET;
  let y = cursor.y + LENS_OFFSET;
  if (x + LENS_SIZE + 8 > window.innerWidth) x = cursor.x - LENS_OFFSET - LENS_SIZE;
  if (y + LENS_SIZE + 8 > window.innerHeight) y = cursor.y - LENS_OFFSET - LENS_SIZE;
  if (x < 8) x = 8;
  if (y < 8) y = 8;
  return { x, y };
}

// Pick a crosshair border color (black or white) that stays visible
// against the currently-hovered pixel.
function pickedReadableBorder(hex: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return '#000';
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luma = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return luma > 0.55 ? '#000' : '#fff';
}
