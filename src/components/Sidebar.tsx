import { useRef, type KeyboardEvent } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  Compass,
  Database,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { ActiveTab } from '../types';
import { DailyHoursControl } from './DailyHoursControl';

interface SidebarProps {
  readonly activeTab: ActiveTab;
  readonly onSelectTab: (tab: ActiveTab) => void;
  readonly dailyHours: number;
  readonly onDailyHoursChange: (hours: number) => void;
  readonly dailyHoursError?: string;
  readonly onLoadDemo: () => void;
  readonly onResetAll: () => void;
  readonly criticalCount: number;
}

const NAV_ITEMS: ReadonlyArray<{
  readonly id: ActiveTab;
  readonly label: string;
  readonly icon: typeof CalendarDays;
}> = [
  { id: 'planner', label: 'Study Plan & Risk', icon: CalendarDays },
  { id: 'subjects', label: 'Subjects & Progress', icon: BookOpen },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'assistant', label: 'AI Study Assistant', icon: Sparkles },
];

/** Responsive sidebar with keyboard-accessible ARIA tablist and study hours controls. */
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
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number): void => {
    let nextIndex: number;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      nextIndex = (index + 1) % NAV_ITEMS.length;
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      nextIndex = (index - 1 + NAV_ITEMS.length) % NAV_ITEMS.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = NAV_ITEMS.length - 1;
    } else {
      return;
    }
    e.preventDefault();
    onSelectTab(NAV_ITEMS[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  };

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

        <nav aria-label="Primary Navigation">
          <div
            role="tablist"
            aria-orientation="vertical"
            className="grid grid-cols-2 gap-1 lg:grid-cols-1"
          >
            {NAV_ITEMS.map(({ id, label, icon: Icon }, index) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  id={`tab-${id}`}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  aria-controls={`panel-${id}`}
                  tabIndex={active ? 0 : -1}
                  onClick={() => onSelectTab(id)}
                  onKeyDown={(e) => handleTabKeyDown(e, index)}
                  className={`flex min-h-10 items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                    active
                      ? 'bg-blue-50 text-blue-800'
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
          </div>
        </nav>

        <DailyHoursControl
          dailyHours={dailyHours}
          dailyHoursError={dailyHoursError}
          onDailyHoursChange={onDailyHoursChange}
        />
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
