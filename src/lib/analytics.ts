import { HEATMAP_DAYS_COUNT } from '../constants';
import type { ConfidenceSnapshot, StudyLog, Subject } from '../types';
import { addDaysISO } from './dateUtils';
import { estimateTopicHoursRemaining } from './planner';

export interface SubjectHoursMetric {
  readonly subject: string;
  readonly loggedHours: number;
  readonly remainingHours: number;
  readonly completionPct: number;
  readonly color: string;
}

export interface HeatmapCell {
  readonly date: string;
  readonly label: string;
  readonly hours: number;
  readonly intensity: 0 | 1 | 2 | 3 | 4;
}

/** Aggregates logged hours, estimated remaining hours, and completion % per subject. */
export function buildSubjectMetrics(subjects: readonly Subject[]): SubjectHoursMetric[] {
  return subjects.map((subject) => {
    const totalTopics = subject.topics.length;
    const doneTopics = subject.topics.filter((t) => t.completed).length;
    const loggedHours = Number(
      subject.topics.reduce((sum, t) => sum + t.loggedHours, 0).toFixed(2)
    );
    const remainingHours = Number(
      subject.topics.reduce((sum, t) => sum + estimateTopicHoursRemaining(t), 0).toFixed(2)
    );

    return {
      subject: subject.name,
      loggedHours,
      remainingHours,
      completionPct: totalTopics === 0 ? 0 : Math.round((doneTopics / totalTopics) * 100),
      color: subject.color,
    };
  });
}

/** Computes the mean confidence score (1-5) across all topics in all subjects. */
export function calculateAverageConfidence(subjects: readonly Subject[]): number {
  const allTopics = subjects.flatMap((s) => s.topics);
  if (allTopics.length === 0) return 0;
  const total = allTopics.reduce((sum, t) => sum + t.confidence, 0);
  return Number((total / allTopics.length).toFixed(2));
}

/** Builds a fixed-length daily study hours heatmap ending at `endDate`. */
export function buildWeeklyHeatmap(
  logs: readonly StudyLog[],
  endDate: string,
  daysCount = HEATMAP_DAYS_COUNT
): HeatmapCell[] {
  const totalsByDate = new Map<string, number>();
  for (const log of logs) {
    totalsByDate.set(log.date, (totalsByDate.get(log.date) ?? 0) + log.hours);
  }

  const startDate = addDaysISO(endDate, -(daysCount - 1));
  const cells: HeatmapCell[] = [];

  for (let i = 0; i < daysCount; i += 1) {
    const date = addDaysISO(startDate, i);
    const hours = Number((totalsByDate.get(date) ?? 0).toFixed(2));
    let intensity: 0 | 1 | 2 | 3 | 4 = 0;
    if (hours > 0 && hours < 1.5) intensity = 1;
    else if (hours >= 1.5 && hours < 3) intensity = 2;
    else if (hours >= 3 && hours < 5) intensity = 3;
    else if (hours >= 5) intensity = 4;

    cells.push({
      date,
      label: date.slice(5),
      hours,
      intensity,
    });
  }

  return cells;
}

/** Merges stored confidence snapshots with today's live average confidence. */
export function normalizeConfidenceTrend(
  history: readonly ConfidenceSnapshot[],
  subjects: readonly Subject[],
  today: string
): ConfidenceSnapshot[] {
  const currentAvg = calculateAverageConfidence(subjects);
  const map = new Map<string, number>();
  for (const item of history) {
    map.set(item.date, item.averageConfidence);
  }
  if (subjects.some((s) => s.topics.length > 0)) {
    map.set(today, currentAvg);
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, averageConfidence]) => ({ date, averageConfidence }));
}
