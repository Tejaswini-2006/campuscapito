import type { AppState } from './types';

const STORAGE_KEY = 'campuspilot_state_v1';

export const DEFAULT_APP_STATE: AppState = {
  subjects: [],
  dailyHours: 4,
  studyLogs: [],
  confidenceHistory: [],
};

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APP_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!Array.isArray(parsed.subjects) || typeof parsed.dailyHours !== 'number') {
      return DEFAULT_APP_STATE;
    }
    return {
      subjects: parsed.subjects,
      dailyHours: parsed.dailyHours,
      studyLogs: Array.isArray(parsed.studyLogs) ? parsed.studyLogs : [],
      confidenceHistory: Array.isArray(parsed.confidenceHistory) ? parsed.confidenceHistory : [],
    };
  } catch {
    return DEFAULT_APP_STATE;
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}
