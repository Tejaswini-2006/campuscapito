import { useMemo } from 'react';
import { HEATMAP_DAYS_COUNT } from '../constants';
import {
  buildSubjectMetrics,
  buildWeeklyHeatmap,
  normalizeConfidenceTrend,
} from '../lib/analytics';
import type { ConfidenceSnapshot, StudyLog, Subject } from '../types';
import { ConfidenceTrendChart } from './ConfidenceTrendChart';
import { StudyHeatmapCard } from './StudyHeatmapCard';
import { SubjectMetricsCharts } from './SubjectMetricsCharts';

interface AnalyticsViewProps {
  readonly subjects: readonly Subject[];
  readonly studyLogs: readonly StudyLog[];
  readonly confidenceHistory: readonly ConfidenceSnapshot[];
  readonly today: string;
}

/** Study analytics dashboard showing hours, completion %, confidence trend, and heatmap. */
export function AnalyticsView({
  subjects,
  studyLogs,
  confidenceHistory,
  today,
}: AnalyticsViewProps) {
  const subjectMetrics = useMemo(() => buildSubjectMetrics(subjects), [subjects]);
  const confidenceTrend = useMemo(
    () => normalizeConfidenceTrend(confidenceHistory, subjects, today),
    [confidenceHistory, subjects, today]
  );
  const heatmap = useMemo(
    () => buildWeeklyHeatmap(studyLogs, today, HEATMAP_DAYS_COUNT),
    [studyLogs, today]
  );

  if (subjects.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-600">
        Add subjects or load demo data to view study hours, completion percentages, confidence
        trends, and your 4-week study heatmap.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Study Analytics</h2>
        <p className="mt-1 text-sm text-slate-600">
          Track logged versus remaining study hours, syllabus completion rates, confidence growth,
          and daily study consistency.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <SubjectMetricsCharts metrics={subjectMetrics} />
        <ConfidenceTrendChart trend={confidenceTrend} />
        <StudyHeatmapCard cells={heatmap} />
      </div>
    </div>
  );
}
