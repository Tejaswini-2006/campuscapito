import { useState } from 'react';
import { formatDisplayDate } from '../lib/dateUtils';
import type { RiskLevel, SubjectRisk } from '../types';
import { RiskBadge } from './RiskBadge';

interface RiskAlertsPanelProps {
  readonly risks: readonly SubjectRisk[];
}

const FILTER_OPTIONS: ReadonlyArray<'all' | RiskLevel> = ['all', 'Critical', 'At Risk', 'Safe'];

/** Filterable list of exam readiness risk alerts across all subjects. */
export function RiskAlertsPanel({ risks }: RiskAlertsPanelProps) {
  const [riskFilter, setRiskFilter] = useState<'all' | RiskLevel>('all');
  const filteredRisks = riskFilter === 'all' ? risks : risks.filter((r) => r.level === riskFilter);

  return (
    <section aria-labelledby="risk-heading" className="rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-col justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center">
        <h3 id="risk-heading" className="text-base font-bold text-slate-900">
          Exam Readiness &amp; Risk Alerts
        </h3>
        <div
          role="group"
          aria-label="Filter subjects by risk status"
          className="flex items-center gap-1 rounded-lg bg-slate-100 p-1"
        >
          {FILTER_OPTIONS.map((status) => (
            <button
              key={status}
              type="button"
              aria-pressed={riskFilter === status}
              onClick={() => setRiskFilter(status)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
                riskFilter === status
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              {status === 'all' ? 'All Subjects' : status}
            </button>
          ))}
        </div>
      </div>

      <div aria-live="polite">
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
      </div>
    </section>
  );
}
