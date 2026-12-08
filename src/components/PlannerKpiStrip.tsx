import type { StudyPlanResult } from '../types';

interface PlannerKpiStripProps {
  readonly plan: StudyPlanResult;
}

/** Summary metrics strip showing planned study hours, revisions, and unscheduled topics. */
export function PlannerKpiStrip({ plan }: PlannerKpiStripProps) {
  return (
    <div className="grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
      <div className="p-4">
        <p className="text-xs font-semibold text-slate-600">Planned Study Hours</p>
        <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
          {plan.totalStudyHours}h
        </p>
        <p className="mt-1 text-xs text-slate-600 tabular-nums">
          Across {plan.days.length} scheduled days
        </p>
      </div>
      <div className="p-4">
        <p className="text-xs font-semibold text-slate-600">Spaced Revisions</p>
        <p className="mt-1 font-mono text-2xl font-bold text-blue-700 tabular-nums">
          {plan.totalRevisionHours}h
        </p>
        <p className="mt-1 text-xs text-slate-600">1, 3, and 7 days after completion</p>
      </div>
      <div className="p-4">
        <p className="text-xs font-semibold text-slate-600">Unfinished Before Exam</p>
        <p
          className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
            plan.unscheduledTopicCount > 0 ? 'text-rose-700' : 'text-emerald-700'
          }`}
        >
          {plan.unscheduledTopicCount} topic(s)
        </p>
        <p className="mt-1 text-xs text-slate-600">
          {plan.unscheduledTopicCount > 0
            ? 'Increase daily hours or review critical subjects'
            : 'All topics fit within exam deadlines'}
        </p>
      </div>
    </div>
  );
}
