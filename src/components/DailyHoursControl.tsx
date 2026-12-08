import { useState } from 'react';
import { DAILY_HOURS_STEP, MAX_DAILY_HOURS, MIN_DAILY_HOURS } from '../constants';

interface DailyHoursControlProps {
  readonly dailyHours: number;
  readonly dailyHoursError?: string;
  readonly onDailyHoursChange: (hours: number) => void;
}

/** Sidebar numeric control for configuring daily available study hours. */
export function DailyHoursControl({
  dailyHours,
  dailyHoursError,
  onDailyHoursChange,
}: DailyHoursControlProps) {
  const [draft, setDraft] = useState(String(dailyHours));
  const [syncedHours, setSyncedHours] = useState(dailyHours);

  if (
    syncedHours !== dailyHours ||
    (!dailyHoursError && (draft.trim() === '' || Number(draft) !== dailyHours))
  ) {
    setSyncedHours(dailyHours);
    if (draft.trim() === '' || Number(draft) !== dailyHours) {
      setDraft(String(dailyHours));
    }
  }

  const handleChange = (raw: string): void => {
    setDraft(raw);
    onDailyHoursChange(raw.trim() === '' ? Number.NaN : Number(raw));
  };

  return (
    <div className="border-t border-slate-200 pt-4">
      <label htmlFor="daily-hours-input" className="block text-xs font-semibold text-slate-700">
        Daily Available Hours
      </label>
      <div className="mt-2 flex items-center gap-2">
        <input
          id="daily-hours-input"
          type="number"
          min={MIN_DAILY_HOURS}
          max={MAX_DAILY_HOURS}
          step={DAILY_HOURS_STEP}
          value={draft}
          onChange={(e) => handleChange(e.target.value)}
          aria-invalid={Boolean(dailyHoursError)}
          aria-describedby={dailyHoursError ? 'daily-hours-error' : undefined}
          className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm font-semibold text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
        />
        <span className="text-xs text-slate-600">hrs / day</span>
      </div>
      {dailyHoursError && (
        <p id="daily-hours-error" className="mt-1.5 text-xs font-medium text-rose-700" role="alert">
          {dailyHoursError}
        </p>
      )}
      <p className="mt-2 text-xs leading-relaxed text-slate-600">
        Schedule and risk alerts recalculate automatically when hours or confidence change.
      </p>
    </div>
  );
}
