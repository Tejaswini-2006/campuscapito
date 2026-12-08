import type { HeatmapCell } from '../lib/analytics';

interface StudyHeatmapCardProps {
  readonly cells: readonly HeatmapCell[];
}

const HEATMAP_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-slate-100 text-slate-700',
  1: 'bg-blue-100 text-blue-900',
  2: 'bg-blue-200 text-blue-950',
  3: 'bg-blue-600 text-white',
  4: 'bg-blue-800 text-white',
};

/** Renders a 28-day study consistency heatmap with WCAG AA contrast and accessible labels. */
export function StudyHeatmapCard({ cells }: StudyHeatmapCardProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-slate-900">4-Week Study Heatmap</h3>
          <p className="text-xs text-slate-600">Daily logged study hours (last 28 days)</p>
        </div>
        <div className="flex items-center gap-1 text-xs text-slate-600" aria-hidden="true">
          <span>Less</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span key={lvl} className={`inline-block h-3 w-3 rounded-xs ${HEATMAP_COLORS[lvl]}`} />
          ))}
          <span>More</span>
        </div>
      </div>

      <ul
        aria-label="Daily study hours for the past 28 days"
        className="mt-5 grid grid-cols-7 gap-2"
      >
        {cells.map((cell) => (
          <li
            key={cell.date}
            title={`${cell.date}: ${cell.hours}h studied`}
            aria-label={`${cell.date}: ${cell.hours} hours studied`}
            className={`flex flex-col items-center justify-center rounded-lg p-2 text-center ${
              HEATMAP_COLORS[cell.intensity]
            }`}
          >
            <span className="font-mono text-[10px] font-medium tabular-nums">{cell.label}</span>
            <span className="mt-0.5 font-mono text-xs font-bold tabular-nums">{cell.hours}h</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
