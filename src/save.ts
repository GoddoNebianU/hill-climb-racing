import { createDefaultProgress, normalizeProgress, type ProgressData } from './progression';

const PROGRESS_KEY = 'hcd.progress.v1';
const LEGACY_BEST_KEY = 'hcd.bestDistance';
const MUTE_KEY = 'hcd.muted';
const LANGUAGE_KEY = 'hcd.lang';

export type LanguageCode = 'en' | 'zh';

function readRaw(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function readNumber(key: string, fallback: number): number {
  const raw = readRaw(key);
  if (raw === null) return fallback;
  const value = Number(raw);
  return Number.isFinite(value) ? value : fallback;
}

function readBool(key: string, fallback: boolean): boolean {
  const raw = readRaw(key);
  return raw === null ? fallback : raw === '1';
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage may be unavailable (private mode); persistence is best-effort */
  }
}

/**
 * Loads the garage/economy save. Saves created before the garage only have
 * `hcd.bestDistance`; that best is folded into the jeep record and the legacy
 * key is deliberately left untouched.
 */
export function loadProgress(): ProgressData {
  const legacyBest = Math.max(0, readNumber(LEGACY_BEST_KEY, 0));
  const raw = readRaw(PROGRESS_KEY);
  if (raw === null) {
    return normalizeProgress(createDefaultProgress(), legacyBest);
  }

  try {
    return normalizeProgress(JSON.parse(raw), legacyBest);
  } catch {
    return normalizeProgress(createDefaultProgress(), legacyBest);
  }
}

export function saveProgress(progress: ProgressData): ProgressData {
  const normalized = normalizeProgress(progress, 0);
  write(PROGRESS_KEY, JSON.stringify(normalized));
  return normalized;
}


export function loadMuted(): boolean {
  return readBool(MUTE_KEY, false);
}

export function saveMuted(muted: boolean): void {
  write(MUTE_KEY, muted ? '1' : '0');
}

export function loadLanguage(): LanguageCode {
  return readRaw(LANGUAGE_KEY) === 'zh' ? 'zh' : 'en';
}

export function saveLanguage(language: LanguageCode): void {
  write(LANGUAGE_KEY, language);
}
