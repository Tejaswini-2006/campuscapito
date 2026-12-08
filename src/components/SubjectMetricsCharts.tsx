import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { SubjectHoursMetric } from '../lib/analytics';

interface SubjectMetricsChartsProps {
  readonly metrics: readonly SubjectHoursMetric[];
}

/** Hours-per-subject and syllabus completion % charts with accessible data table fallback. */
export function SubjectMetricsCharts({ metrics }: SubjectMetricsChartsProps) {
  const chartData = [...metrics];

  return (
    <>
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h3 className="text-base font-bold text-slate-900">Hours per Subject</h3>
        <p className="text-xs text-slate-600">Logged effort vs. estimated remaining hours</p>
        <div
          role="img"
          aria-label="Bar chart comparing logged hours and remaining hours per subject"
          aria-describedby="hours-subject-table-details"
          className="mt-4 h-72 w-full min-w-0"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="loggedHours" name="Logged (h)" fill="#2563eb" radius={[4, 4, 0, 0]} />
              <Bar
                dataKey="remainingHours"
                name="Remaining (h)"
                fill="#64748b"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <details id="hours-subject-table-details" className="mt-3 text-xs text-slate-700">
          <summary className="cursor-pointer font-medium hover:text-slate-900">
            View accessible hours table
          </summary>
          <table className="mt-2 w-full border-collapse text-left font-mono text-xs tabular-nums">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600">
                <th className="py-1.5 pr-3">Subject</th>
                <th className="py-1.5 pr-3 text-right">Logged</th>
                <th className="py-1.5 text-right">Remaining</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {metrics.map((row) => (
                <tr key={row.subject}>
                  <td className="py-1.5 pr-3 font-sans">{row.subject}</td>
                  <td className="py-1.5 pr-3 text-right">{row.loggedHours}h</td>
                  <td className="py-1.5 text-right">{row.remainingHours}h</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h3 className="text-base font-bold text-slate-900">Completion % by Subject</h3>
        <p className="text-xs text-slate-600">Percentage of syllabus topics marked complete</p>
        <div
          role="img"
          aria-label="Horizontal bar chart showing topic completion percentage per subject"
          aria-describedby="completion-subject-table-details"
          className="mt-4 h-72 w-full min-w-0"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
              <YAxis dataKey="subject" type="category" width={140} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar
                dataKey="completionPct"
                name="Completion %"
                fill="#047857"
                radius={[0, 4, 4, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <details id="completion-subject-table-details" className="mt-3 text-xs text-slate-700">
          <summary className="cursor-pointer font-medium hover:text-slate-900">
            View accessible completion table
          </summary>
          <table className="mt-2 w-full border-collapse text-left font-mono text-xs tabular-nums">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600">
                <th className="py-1.5 pr-3">Subject</th>
                <th className="py-1.5 pr-3 text-right">Logged</th>
                <th className="py-1.5 pr-3 text-right">Remaining</th>
                <th className="py-1.5 text-right">Done</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {metrics.map((row) => (
                <tr key={row.subject}>
                  <td className="py-1.5 pr-3 font-sans">{row.subject}</td>
                  <td className="py-1.5 pr-3 text-right">{row.loggedHours}h</td>
                  <td className="py-1.5 pr-3 text-right">{row.remainingHours}h</td>
                  <td className="py-1.5 text-right">{row.completionPct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </section>
    </>
  );
}
