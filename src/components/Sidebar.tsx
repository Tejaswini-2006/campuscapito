import {
  BarChart3,
  BookOpen,
  CalendarDays,
  Compass,
  Database,
  Sparkles,
  Trash2,
} from 'lucide-react';

export type ActiveTab = 'planner' | 'subjects' | 'analytics' | 'assistant';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  dailyHours: number;
  onDailyHoursChange: (hours: number) => void;
  dailyHoursError?: string;
  onLoadDemo: () => void;
  onResetAll: () => void;
  criticalCount: number;
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string; icon: typeof CalendarDays }> = [
  { id: 'planner', label: 'Study Plan & Risk', icon: CalendarDays },
  { id: 'subjects', label: 'Subjects & Progress', icon: BookOpen },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'assistant', label: 'AI Study Assistant', icon: Sparkles },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  dailyHours,
  onDailyHoursChange,
  dailyHoursError,
  onLoadDemo,
  onResetAll,
  criticalCount,
}: SidebarProps) {
  return (
    <aside className="flex w-full shrink-0 flex-col justify-between border-b border-slate-200 bg-white p-4 lg:min-h-screen lg:w-64 lg:border-r lg:border-b-0">
      <div className="space-y-6">
        <div className="flex items-center gap-2.5 px-1">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </div>
          <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            CampusPilot
          </span>
        </div>

        <nav aria-label="Primary Navigation" className="grid grid-cols-2 gap-1 lg:grid-cols-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                className={`flex min-h-10 items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  active
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{label}</span>
                </span>
                {id === 'planner' && criticalCount > 0 && (
                  <span
                    className="ml-2 font-mono text-xs font-semibold text-rose-700 tabular-nums"
                    aria-label={`${criticalCount} critical subjects`}
                  >
                    {criticalCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 pt-4">
          <label
            htmlFor="daily-hours-input"
            className="block text-xs font-semibold text-slate-700"
          >
            Daily Available Hours
          </label>
          <div className="mt-2 flex items-center gap-2">
            <input
              id="daily-hours-input"
              type="number"
              min={0.5}
              max={16}
              step={0.5}
              value={dailyHours}
              onChange={(e) => onDailyHoursChange(Number(e.target.value))}
              className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm font-semibold text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            <span className="text-xs text-slate-600">hrs / day</span>
          </div>
          {dailyHoursError && (
            <p className="mt-1.5 text-xs font-medium text-rose-700" role="alert">
              {dailyHoursError}
            </p>
          )}
          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            Schedule and risk alerts recalculate automatically when hours or confidence change.
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-2 border-t border-slate-200 pt-4">
        <button
          type="button"
          onClick={onLoadDemo}
          className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <Database className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Load Demo Data</span>
        </button>
        <button
          type="button"
          onClick={onResetAll}
          className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Clear All Data</span>
        </button>
      </div>
    </aside>
  );
}
