import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  buildSubjectMetrics,
  buildWeeklyHeatmap,
  normalizeConfidenceTrend,
} from '../lib/analytics';
import { getTodayISO } from '../lib/dateUtils';
import type { ConfidenceSnapshot, StudyLog, Subject } from '../lib/types';

interface AnalyticsViewProps {
  subjects: Subject[];
  studyLogs: StudyLog[];
  confidenceHistory: ConfidenceSnapshot[];
}

const HEATMAP_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-slate-100 text-slate-500',
  1: 'bg-blue-100 text-blue-900',
  2: 'bg-blue-300 text-blue-950',
  3: 'bg-blue-500 text-white',
  4: 'bg-blue-700 text-white',
};

export function AnalyticsView({
  subjects,
  studyLogs,
  confidenceHistory,
}: AnalyticsViewProps) {
  const today = getTodayISO();
  const subjectMetrics = buildSubjectMetrics(subjects);
  const confidenceTrend = normalizeConfidenceTrend(confidenceHistory, subjects, today);
  const heatmap = buildWeeklyHeatmap(studyLogs, today, 28);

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
        {/* Hours per Subject */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-base font-bold text-slate-900">Hours per Subject</h3>
          <p className="text-xs text-slate-500">Logged effort vs. estimated remaining hours</p>
          <div className="mt-4 h-72 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectMetrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="loggedHours" name="Logged (h)" fill="#2563eb" radius={[4, 4, 0, 0]} />
                <Bar
                  dataKey="remainingHours"
                  name="Remaining (h)"
                  fill="#94a3b8"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Completion % */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-base font-bold text-slate-900">Completion % by Subject</h3>
          <p className="text-xs text-slate-500">Percentage of syllabus topics marked complete</p>
          <div className="mt-4 h-72 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectMetrics} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                <YAxis dataKey="subject" type="category" width={140} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar
                  dataKey="completionPct"
                  name="Completion %"
                  fill="#059669"
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Confidence Trend */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-base font-bold text-slate-900">Confidence Trend (1–5)</h3>
          <p className="text-xs text-slate-500">Average topic confidence over time</p>
          <div className="mt-4 h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={confidenceTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis domain={[1, 5]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="averageConfidence"
                  name="Avg Confidence"
                  stroke="#0d9488"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Weekly Study Heatmap */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">4-Week Study Heatmap</h3>
              <p className="text-xs text-slate-500">Daily logged study hours (last 28 days)</p>
            </div>
            <div className="flex items-center gap-1 text-xs text-slate-500">
              <span>Less</span>
              {([0, 1, 2, 3, 4] as const).map((lvl) => (
                <span
                  key={lvl}
                  className={`inline-block h-3 w-3 rounded-xs ${HEATMAP_COLORS[lvl]}`}
                />
              ))}
              <span>More</span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-7 gap-2">
            {heatmap.map((cell) => (
              <div
                key={cell.date}
                title={`${cell.date}: ${cell.hours}h studied`}
                className={`flex flex-col items-center justify-center rounded-lg p-2 text-center ${
                  HEATMAP_COLORS[cell.intensity]
                }`}
              >
                <span className="font-mono text-[10px] font-medium tabular-nums">{cell.label}</span>
                <span className="mt-0.5 font-mono text-xs font-bold tabular-nums">{cell.hours}h</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
