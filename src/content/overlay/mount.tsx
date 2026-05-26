import { createRoot, type Root } from 'react-dom/client';
import { Overlay } from './Overlay';
import overlayCss from './overlay.css?inline';
import type { ElementColors } from '../../shared/types';

export interface OverlayHandle {
  update(data: ElementColors | null): void;
  destroy(): void;
}

const HOST_ID = 'onylogy-root';

export function mountOverlay(): OverlayHandle {
  const existing = document.getElementById(HOST_ID);
  if (existing) existing.remove();

  const host = document.createElement('div');
  host.id = HOST_ID;
  host.style.cssText = 'all:initial; position:fixed; inset:0; z-index:2147483647; pointer-events:none;';
  document.documentElement.appendChild(host);

  const shadow = host.attachShadow({ mode: 'open' });

  const sheet = new CSSStyleSheet();
  sheet.replaceSync(overlayCss);
  shadow.adoptedStyleSheets = [sheet];

  const container = document.createElement('div');
  shadow.appendChild(container);

  const root: Root = createRoot(container);
  let lastData: ElementColors | null = null;

  const render = (data: ElementColors | null) => {
    lastData = data;
    root.render(<Overlay data={data} />);
  };

  render(null);

  return {
    update(data) {
      render(data);
    },
    destroy() {
      root.unmount();
      host.remove();
      void lastData;
    },
  };
}
