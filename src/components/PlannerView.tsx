import { Calendar, Download } from 'lucide-react';
import { buildPlanCSV, buildPlanICS, triggerFileDownload } from '../lib/export';
import type { StudyPlanResult, SubjectRisk } from '../types';
import { PlannerKpiStrip } from './PlannerKpiStrip';
import { RiskAlertsPanel } from './RiskAlertsPanel';
import { ScheduleList } from './ScheduleList';

interface PlannerViewProps {
  readonly plan: StudyPlanResult;
  readonly risks: readonly SubjectRisk[];
  readonly onGoToSubjects: () => void;
  readonly onLoadDemo: () => void;
}

/** Primary study schedule and risk radar view with CSV and .ics export actions. */
export function PlannerView({ plan, risks, onGoToSubjects, onLoadDemo }: PlannerViewProps) {
  if (risks.length === 0) {
    return (
      <section className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <Calendar className="mx-auto h-9 w-9 text-blue-600" aria-hidden="true" />
        <h2 className="mt-3 text-xl font-bold text-slate-900">No subjects planned yet</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
          Add your exam subjects and rate each topic by weightage, difficulty, and confidence—or
          load sample campus coursework in one click.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onLoadDemo}
            className="min-h-10 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Load Demo Data
          </button>
          <button
            type="button"
            onClick={onGoToSubjects}
            className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Add First Subject
          </button>
        </div>
      </section>
    );
  }

  const handleExportCSV = (): void => {
    triggerFileDownload('campuspilot-study-plan.csv', buildPlanCSV(plan), 'text/csv;charset=utf-8');
  };

  const handleExportICS = (): void => {
    triggerFileDownload(
      'campuspilot-study-plan.ics',
      buildPlanICS(plan),
      'text/calendar;charset=utf-8'
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Adaptive Study Plan &amp; Risk Radar
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Topics prioritized by weightage, difficulty, confidence gap, and exam proximity, with
            +1, +3, and +7 day spaced revisions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={plan.days.length === 0}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportICS}
            disabled={plan.days.length === 0}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Export .ICS</span>
          </button>
        </div>
      </div>

      <PlannerKpiStrip plan={plan} />
      <RiskAlertsPanel risks={risks} />
      <ScheduleList days={plan.days} />
    </div>
  );
}
