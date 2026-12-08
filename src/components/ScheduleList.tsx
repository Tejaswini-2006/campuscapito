import { Clock, Repeat } from 'lucide-react';
import { formatDisplayDate } from '../lib/dateUtils';
import type { DailyPlan } from '../types';

interface ScheduleListProps {
  readonly days: readonly DailyPlan[];
}

/** Renders the day-by-day study and spaced-repetition revision schedule. */
export function ScheduleList({ days }: ScheduleListProps) {
  return (
    <section aria-labelledby="schedule-heading" className="space-y-4">
      <h3 id="schedule-heading" className="text-base font-bold text-slate-900">
        Day-by-Day Schedule
      </h3>
      {days.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          All topics are marked completed and no upcoming revisions fall before exam dates.
        </div>
      ) : (
        <div className="space-y-4">
          {days.map((day) => (
            <div key={day.date} className="rounded-xl border border-slate-200 bg-white">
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
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                        <span>{slot.subjectName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          Exam {formatDisplayDate(slot.examDate)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-xs shrink-0">
                      <span className="font-mono text-slate-600 tabular-nums">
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
  );
}
