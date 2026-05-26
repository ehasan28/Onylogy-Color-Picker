import type { PaletteEntry } from './types';
import type { SampleSize } from './messaging';

const KEY_RECENT = 'onylogy.recent';
const KEY_LAST_PALETTE = 'onylogy.lastPalette';
const KEY_LAST_PICKED = 'onylogy.lastPicked';
const KEY_PREFS = 'onylogy.prefs';
const MAX_RECENT = 50;

export interface Prefs {
  defaultFormat: 'hex' | 'rgb' | 'hsl' | 'oklch';
  theme: 'dark';
  sampleSize: SampleSize;
}

export const DEFAULT_PREFS: Prefs = {
  defaultFormat: 'hex',
  theme: 'dark',
  sampleSize: 1,
};

export async function getRecentColors(): Promise<string[]> {
  const v = await chrome.storage.local.get(KEY_RECENT);
  const list = v[KEY_RECENT];
  return Array.isArray(list) ? list.filter((s) => typeof s === 'string') : [];
}

export async function pushRecentColor(hex: string): Promise<string[]> {
  const list = await getRecentColors();
  const normalized = hex.toLowerCase();
  const next = [normalized, ...list.filter((c) => c.toLowerCase() !== normalized)].slice(
    0,
    MAX_RECENT,
  );
  await chrome.storage.local.set({ [KEY_RECENT]: next });
  return next;
}

export async function clearRecentColors(): Promise<void> {
  await chrome.storage.local.remove(KEY_RECENT);
}

export async function setLastPalette(entries: PaletteEntry[]): Promise<void> {
  await chrome.storage.local.set({ [KEY_LAST_PALETTE]: entries });
}

export async function getLastPalette(): Promise<PaletteEntry[]> {
  const v = await chrome.storage.local.get(KEY_LAST_PALETTE);
  return Array.isArray(v[KEY_LAST_PALETTE]) ? v[KEY_LAST_PALETTE] : [];
}

export async function setLastPicked(hex: string): Promise<void> {
  await chrome.storage.local.set({ [KEY_LAST_PICKED]: hex });
}

export async function getLastPicked(): Promise<string | null> {
  const v = await chrome.storage.local.get(KEY_LAST_PICKED);
  return typeof v[KEY_LAST_PICKED] === 'string' ? v[KEY_LAST_PICKED] : null;
}

export async function getPrefs(): Promise<Prefs> {
  const v = await chrome.storage.local.get(KEY_PREFS);
  return { ...DEFAULT_PREFS, ...(v[KEY_PREFS] ?? {}) };
}

export async function setPrefs(patch: Partial<Prefs>): Promise<Prefs> {
  const cur = await getPrefs();
  const next = { ...cur, ...patch };
  await chrome.storage.local.set({ [KEY_PREFS]: next });
  return next;
}
