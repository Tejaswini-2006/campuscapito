import { DEFAULT_DAILY_HOURS, STORAGE_KEY } from '../constants';
import type { AppState } from '../types';
import { AppStateSchema } from './schemas';

/** Default empty application state used when storage is empty or corrupted. */
export const DEFAULT_APP_STATE: AppState = {
  subjects: [],
  dailyHours: DEFAULT_DAILY_HOURS,
  studyLogs: [],
  confidenceHistory: [],
};

/**
 * Loads persisted study data from `localStorage` and validates it against `AppStateSchema`.
 * Resets to `DEFAULT_APP_STATE` if JSON parsing or Zod validation fails.
 */
export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APP_STATE;
    const parsed: unknown = JSON.parse(raw);
    const result = AppStateSchema.safeParse(parsed);
    if (!result.success) {
      return DEFAULT_APP_STATE;
    }
    return result.data;
  } catch {
    return DEFAULT_APP_STATE;
  }
}

/**
 * Validates and persists study data (never secrets) to `localStorage`.
 */
export function saveAppState(state: AppState): void {
  try {
    const result = AppStateSchema.safeParse(state);
    if (!result.success) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(result.data));
  } catch {
    // Ignore storage quota or private-mode errors cleanly
  }
}
