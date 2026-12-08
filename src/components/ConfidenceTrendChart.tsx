import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ConfidenceSnapshot } from '../types';

interface ConfidenceTrendChartProps {
  readonly trend: readonly ConfidenceSnapshot[];
}

/** Average confidence line chart with an accessible tabular data alternative. */
export function ConfidenceTrendChart({ trend }: ConfidenceTrendChartProps) {
  const chartData = [...trend];

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <h3 className="text-base font-bold text-slate-900">Confidence Trend (1–5)</h3>
      <p className="text-xs text-slate-600">Average topic confidence over time</p>
      <div
        role="img"
        aria-label="Line chart of average topic confidence over time on a 1 to 5 scale"
        aria-describedby="confidence-trend-table-details"
        className="mt-4 h-64 w-full min-w-0"
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} />
            <YAxis domain={[1, 5]} tick={{ fontSize: 11 }} />
            <Tooltip />
            <Line
              type="monotone"
              dataKey="averageConfidence"
              name="Avg Confidence"
              stroke="#0f766e"
              strokeWidth={2.5}
              dot={{ r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <details id="confidence-trend-table-details" className="mt-3 text-xs text-slate-700">
        <summary className="cursor-pointer font-medium hover:text-slate-900">
          View accessible confidence trend table
        </summary>
        <table className="mt-2 w-full border-collapse text-left font-mono text-xs tabular-nums">
          <thead>
            <tr className="border-b border-slate-200 text-slate-600">
              <th className="py-1.5 pr-3">Date</th>
              <th className="py-1.5 text-right">Average Confidence</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {trend.map((pt) => (
              <tr key={pt.date}>
                <td className="py-1.5 pr-3">{pt.date}</td>
                <td className="py-1.5 text-right">{pt.averageConfidence}/5</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
