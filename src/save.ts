const BEST_KEY = 'hcd.bestDistance';
const MUTE_KEY = 'hcd.muted';
const LANGUAGE_KEY = 'hcd.lang';

export type LanguageCode = 'en' | 'zh';

function readNumber(key: string, fallback: number): number {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const value = Number(raw);
    return Number.isFinite(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

function readBool(key: string, fallback: boolean): boolean {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : raw === '1';
  } catch {
    return fallback;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage may be unavailable (private mode); persistence is best-effort */
  }
}

export function loadBestDistance(): number {
  return Math.max(0, readNumber(BEST_KEY, 0));
}

export function saveBestDistance(meters: number): void {
  write(BEST_KEY, String(Math.max(0, Math.floor(meters))));
}

export function loadMuted(): boolean {
  return readBool(MUTE_KEY, false);
}

export function saveMuted(muted: boolean): void {
  write(MUTE_KEY, muted ? '1' : '0');
}

export function loadLanguage(): LanguageCode {
  try {
    return localStorage.getItem(LANGUAGE_KEY) === 'zh' ? 'zh' : 'en';
  } catch {
    return 'en';
  }
}

export function saveLanguage(language: LanguageCode): void {
  write(LANGUAGE_KEY, language);
}
