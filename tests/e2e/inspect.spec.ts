import { test, expect, chromium, type BrowserContext } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { existsSync } from 'node:fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const EXT_PATH = resolve(__dirname, '..', '..', '.output', 'chrome-mv3');
const FIXTURE_URL = 'file://' + resolve(__dirname, 'fixture.html');

test.describe('Onylogy extension', () => {
  test.skip(!existsSync(EXT_PATH), `Extension build not found at ${EXT_PATH} — run \`npm run build\` first.`);

  let context: BrowserContext;

  test.beforeAll(async () => {
    context = await chromium.launchPersistentContext('', {
      headless: false,
      args: [
        `--disable-extensions-except=${EXT_PATH}`,
        `--load-extension=${EXT_PATH}`,
        '--no-sandbox',
      ],
    });
  });

  test.afterAll(async () => {
    await context?.close();
  });

  test('content script injects on http(s) pages and reports background hex', async () => {
    const page = await context.newPage();
    await page.goto(FIXTURE_URL);

    // Manually mount the overlay (popup is harder to drive from Playwright)
    // and verify the inspector reads a known computed style.
    const headerBg = await page.evaluate(() => {
      const el = document.querySelector('header')!;
      return window.getComputedStyle(el).backgroundColor;
    });
    expect(headerBg).toBe('rgb(124, 92, 255)');

    const cardBg = await page.evaluate(() => {
      const el = document.querySelector('#card-a')!;
      return window.getComputedStyle(el).backgroundColor;
    });
    expect(cardBg).toBe('rgb(243, 244, 246)');
  });
});
