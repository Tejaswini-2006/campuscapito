import { useState } from 'react';
import { Calendar, Clock, Download, Repeat } from 'lucide-react';
import { formatDisplayDate } from '../lib/dateUtils';
import { buildPlanCSV, buildPlanICS, triggerFileDownload } from '../lib/export';
import type { RiskLevel, StudyPlanResult, SubjectRisk } from '../lib/types';
import { RiskBadge } from './RiskBadge';

interface PlannerViewProps {
  plan: StudyPlanResult;
  risks: SubjectRisk[];
  onGoToSubjects: () => void;
  onLoadDemo: () => void;
}

export function PlannerView({
  plan,
  risks,
  onGoToSubjects,
  onLoadDemo,
}: PlannerViewProps) {
  const [riskFilter, setRiskFilter] = useState<'all' | RiskLevel>('all');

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
            className="min-h-10 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            Load Demo Data
          </button>
          <button
            type="button"
            onClick={onGoToSubjects}
            className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            Add First Subject
          </button>
        </div>
      </section>
    );
  }

  const handleExportCSV = () => {
    triggerFileDownload('campuspilot-study-plan.csv', buildPlanCSV(plan), 'text/csv;charset=utf-8');
  };

  const handleExportICS = () => {
    triggerFileDownload(
      'campuspilot-study-plan.ics',
      buildPlanICS(plan),
      'text/calendar;charset=utf-8'
    );
  };

  const filteredRisks =
    riskFilter === 'all' ? risks : risks.filter((r) => r.level === riskFilter);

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
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportICS}
            disabled={plan.days.length === 0}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Export .ICS</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="p-4">
          <p className="text-xs font-semibold text-slate-500">Planned Study Hours</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {plan.totalStudyHours}h
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Across {plan.days.length} scheduled days
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs font-semibold text-slate-500">Spaced Revisions</p>
          <p className="mt-1 font-mono text-2xl font-bold text-blue-700 tabular-nums">
            {plan.totalRevisionHours}h
          </p>
          <p className="mt-1 text-xs text-slate-500">1, 3, and 7 days after completion</p>
        </div>
        <div className="p-4">
          <p className="text-xs font-semibold text-slate-500">Unfinished Before Exam</p>
          <p
            className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
              plan.unscheduledTopicCount > 0 ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {plan.unscheduledTopicCount} topic(s)
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {plan.unscheduledTopicCount > 0
              ? 'Increase daily hours or review critical subjects'
              : 'All topics fit within exam deadlines'}
          </p>
        </div>
      </div>

      {/* Risk Alerts Table */}
      <section aria-labelledby="risk-heading" className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center">
          <h3 id="risk-heading" className="text-base font-bold text-slate-900">
            Exam Readiness &amp; Risk Alerts
          </h3>
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(['all', 'Critical', 'At Risk', 'Safe'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setRiskFilter(status)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  riskFilter === status
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status === 'all' ? 'All Subjects' : status}
              </button>
            ))}
          </div>
        </div>

        {filteredRisks.length === 0 ? (
          <div className="p-6 text-sm text-slate-600">
            No subjects match the &ldquo;{riskFilter}&rdquo; filter.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredRisks.map((risk) => (
              <div
                key={risk.subjectId}
                className="flex flex-col justify-between gap-2 px-5 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-semibold text-slate-900">{risk.subjectName}</span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="font-mono text-xs text-slate-600 tabular-nums">
                      Exam {formatDisplayDate(risk.examDate)} ({risk.daysLeft}d left)
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="font-mono text-xs text-slate-600 tabular-nums">
                      {risk.completionPercent}% complete
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{risk.reason}</p>
                </div>
                <div className="shrink-0">
                  <RiskBadge level={risk.level} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Day-by-Day Schedule */}
      <section aria-labelledby="schedule-heading" className="space-y-4">
        <h3 id="schedule-heading" className="text-base font-bold text-slate-900">
          Day-by-Day Schedule
        </h3>
        {plan.days.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
            All topics are marked completed and no upcoming revisions fall before exam dates.
          </div>
        ) : (
          <div className="space-y-4">
            {plan.days.map((day) => (
              <div
                key={day.date}
                className="rounded-xl border border-slate-200 bg-white"
              >
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
                  <span className="text-sm font-bold text-slate-900">
                    {formatDisplayDate(day.date)}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-600 tabular-nums">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{day.totalHours}h planned</span>
                  </span>
                </div>
                <ul className="divide-y divide-slate-100">
                  {day.slots.map((slot) => (
                    <li
                      key={slot.id}
                      className="flex flex-col justify-between gap-2 px-5 py-3 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900">
                            {slot.topicName}
                          </span>
                          {slot.type === 'revision' && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700">
                              <Repeat className="h-3 w-3" aria-hidden="true" />
                              <span>Revision +{slot.revisionDayOffset}d</span>
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span>{slot.subjectName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            Exam {formatDisplayDate(slot.examDate)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-xs shrink-0">
                        <span className="font-mono text-slate-500 tabular-nums">
                          Priority {slot.priority}
                        </span>
                        <span className="min-w-12 text-right font-mono text-sm font-bold text-slate-900 tabular-nums">
                          {slot.hours}h
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
