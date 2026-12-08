import { describe, expect, it, vi } from 'vitest';
import { STORAGE_KEY } from '../constants';
import {
  buildSubjectMetrics,
  buildWeeklyHeatmap,
  calculateAverageConfidence,
  normalizeConfidenceTrend,
} from './analytics';
import { createDemoState } from './demoData';
import { loadAppState, saveAppState } from './storage';
import { isRating, validateLogHours, validateRating, validateTopicInput } from './validation';

describe('analytics, demo data, storage write, and validation helpers', () => {
  it('computes subject metrics, average confidence, and normalized confidence trend', () => {
    const demo = createDemoState('2026-12-08');
    const metrics = buildSubjectMetrics(demo.subjects);
    expect(metrics).toHaveLength(3);
    expect(metrics[0].completionPct).toBe(33);

    const avg = calculateAverageConfidence(demo.subjects);
    expect(avg).toBeGreaterThan(2.5);

    const trend = normalizeConfidenceTrend(demo.confidenceHistory, demo.subjects, '2026-12-08');
    expect(trend[trend.length - 1].date).toBe('2026-12-08');
    expect(trend[trend.length - 1].averageConfidence).toBe(avg);
  });

  it('builds a 28-day study heatmap with correct intensity buckets', () => {
    const demo = createDemoState('2026-12-08');
    const cells = buildWeeklyHeatmap(demo.studyLogs, '2026-12-08', 28);
    expect(cells).toHaveLength(28);
    expect(cells[27].date).toBe('2026-12-08');
    expect(cells.some((c) => c.hours > 0 && c.intensity >= 1)).toBe(true);
  });

  it('persists and reloads valid AppState via localStorage', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
    });

    const demo = createDemoState('2026-12-08');
    saveAppState(demo);
    expect(store.has(STORAGE_KEY)).toBe(true);
    expect(loadAppState()).toEqual(demo);
    vi.unstubAllGlobals();
  });

  it('validates topic inputs, ratings, and logged session hours', () => {
    expect(isRating(3)).toBe(true);
    expect(isRating(6)).toBe(false);
    expect(validateRating(0, 'Weightage').valid).toBe(false);
    expect(validateTopicInput('X', 3, 3, 3).valid).toBe(false);
    expect(validateTopicInput('Dynamic Programming', 5, 4, 2).valid).toBe(true);
    expect(validateLogHours(0).valid).toBe(false);
    expect(validateLogHours(2.5).valid).toBe(true);
  });
});
