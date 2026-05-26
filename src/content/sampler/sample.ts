// Owns the captured viewport bitmap and offers `sampleAt(x, y, size)`.
// Coordinates are in CSS pixels (clientX / clientY). We scale to device
// pixels internally because captureVisibleTab returns at devicePixelRatio.

import type { SampleSize } from '../../shared/messaging';

export interface PixelSample {
  r: number;
  g: number;
  b: number;
  a: number;
}

export class SampleBuffer {
  private canvas: OffscreenCanvas | HTMLCanvasElement | null = null;
  private ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D | null =
    null;
  private dpr = 1;

  setBitmap(bitmap: ImageBitmap): void {
    this.dpr = window.devicePixelRatio || 1;
    if (typeof OffscreenCanvas !== 'undefined') {
      this.canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    } else {
      const c = document.createElement('canvas');
      c.width = bitmap.width;
      c.height = bitmap.height;
      this.canvas = c;
    }
    this.ctx = this.canvas.getContext('2d', {
      willReadFrequently: true,
    }) as OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D | null;
    if (this.ctx) {
      this.ctx.imageSmoothingEnabled = false;
      this.ctx.drawImage(bitmap, 0, 0);
    }
    bitmap.close?.();
  }

  hasData(): boolean {
    return !!this.ctx;
  }

  width(): number {
    return this.canvas?.width ?? 0;
  }

  height(): number {
    return this.canvas?.height ?? 0;
  }

  dprValue(): number {
    return this.dpr;
  }

  /** Sample a single CSS-pixel coordinate, optionally averaged over a window. */
  sampleAt(cssX: number, cssY: number, size: SampleSize = 1): PixelSample | null {
    if (!this.ctx) return null;
    const px = Math.round(cssX * this.dpr);
    const py = Math.round(cssY * this.dpr);
    const w = this.width();
    const h = this.height();
    if (px < 0 || py < 0 || px >= w || py >= h) return null;

    if (size <= 1) {
      const data = this.ctx.getImageData(px, py, 1, 1).data;
      return { r: data[0], g: data[1], b: data[2], a: data[3] };
    }

    // Average a (size × size) box in device pixels.
    const half = Math.floor(size / 2);
    const x0 = Math.max(0, px - half);
    const y0 = Math.max(0, py - half);
    const x1 = Math.min(w, px + half + 1);
    const y1 = Math.min(h, py + half + 1);
    const region = this.ctx.getImageData(x0, y0, x1 - x0, y1 - y0).data;
    let r = 0,
      g = 0,
      b = 0,
      a = 0,
      n = 0;
    for (let i = 0; i < region.length; i += 4) {
      r += region[i];
      g += region[i + 1];
      b += region[i + 2];
      a += region[i + 3];
      n++;
    }
    if (n === 0) return null;
    return {
      r: Math.round(r / n),
      g: Math.round(g / n),
      b: Math.round(b / n),
      a: Math.round(a / n),
    };
  }

  /**
   * Draw a magnified region centered on (cssX, cssY) into `dest`.
   * Renders a `gridSize × gridSize` device-pixel area scaled to fill the
   * destination canvas with nearest-neighbor (crisp blocky pixels).
   */
  drawLens(
    dest: HTMLCanvasElement,
    cssX: number,
    cssY: number,
    gridSize = 11,
  ): void {
    if (!this.canvas) return;
    const dCtx = dest.getContext('2d');
    if (!dCtx) return;
    dCtx.imageSmoothingEnabled = false;
    const px = Math.round(cssX * this.dpr);
    const py = Math.round(cssY * this.dpr);
    const half = Math.floor(gridSize / 2);
    const sx = px - half;
    const sy = py - half;
    dCtx.clearRect(0, 0, dest.width, dest.height);
    // drawImage tolerates negative source coords (renders transparent fill),
    // so we don't need to clamp manually.
    dCtx.drawImage(
      this.canvas as CanvasImageSource,
      sx,
      sy,
      gridSize,
      gridSize,
      0,
      0,
      dest.width,
      dest.height,
    );
  }
}

export function rgbToHex(p: PixelSample): string {
  const h = (n: number) => n.toString(16).padStart(2, '0');
  return `#${h(p.r)}${h(p.g)}${h(p.b)}`;
}
