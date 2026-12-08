import { lazy, Suspense, useState } from 'react';
import { AIAssistantView } from './components/AIAssistantView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PlannerView } from './components/PlannerView';
import { Sidebar } from './components/Sidebar';
import { SubjectsView } from './components/SubjectsView';
import { useStudyPlanner } from './hooks/useStudyPlanner';
import type { ActiveTab } from './types';

const AnalyticsView = lazy(() =>
  import('./components/AnalyticsView').then((mod) => ({ default: mod.AnalyticsView }))
);

const TAB_TITLES: Record<ActiveTab, string> = {
  planner: 'Study Plan & Risk',
  subjects: 'Subjects & Progress',
  analytics: 'Analytics',
  assistant: 'AI Study Assistant',
};

/** Root CampusPilot dashboard shell with skip link, landmarks, and ErrorBoundary. */
export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('planner');
  const planner = useStudyPlanner();

  return (
    <ErrorBoundary>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-blue-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:outline-2 focus:outline-offset-2 focus:outline-blue-900"
      >
        Skip to main content
      </a>

      <div className="min-h-screen bg-slate-50 lg:flex">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          dailyHours={planner.state.dailyHours}
          onDailyHoursChange={planner.handleDailyHoursChange}
          dailyHoursError={planner.dailyHoursError}
          onLoadDemo={planner.handleLoadDemo}
          onResetAll={planner.handleResetAll}
          criticalCount={planner.criticalCount}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between gap-8 border-b border-slate-200 bg-white px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2 text-sm text-slate-600 truncate">
              <span className="font-semibold text-slate-900 whitespace-nowrap shrink-0">
                CampusPilot
              </span>
              <span aria-hidden="true">/</span>
              <span className="truncate">{TAB_TITLES[activeTab]}</span>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600 shrink-0">
              <span className="font-mono tabular-nums whitespace-nowrap">
                {planner.state.subjects.length} Subject(s)
              </span>
            </div>
          </header>

          <main
            id="main-content"
            tabIndex={-1}
            className="flex-1 p-4 sm:p-6 lg:p-8 focus:outline-none"
          >
            <div
              id={`panel-${activeTab}`}
              role="tabpanel"
              aria-labelledby={`tab-${activeTab}`}
              className="mx-auto max-w-6xl"
            >
              {activeTab === 'planner' && (
                <PlannerView
                  plan={planner.plan}
                  risks={planner.risks}
                  onGoToSubjects={() => setActiveTab('subjects')}
                  onLoadDemo={planner.handleLoadDemo}
                />
              )}

              {activeTab === 'subjects' && (
                <SubjectsView
                  subjects={planner.state.subjects}
                  today={planner.today}
                  onAddSubject={planner.handleAddSubject}
                  onDeleteSubject={planner.handleDeleteSubject}
                  onAddTopic={planner.handleAddTopic}
                  onDeleteTopic={planner.handleDeleteTopic}
                  onToggleTopicDone={planner.handleToggleTopicDone}
                  onUpdateConfidence={planner.handleUpdateConfidence}
                  onLogHours={planner.handleLogHours}
                />
              )}

              {activeTab === 'analytics' && (
                <Suspense
                  fallback={
                    <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-600">
                      Loading analytics charts...
                    </div>
                  }
                >
                  <AnalyticsView
                    subjects={planner.state.subjects}
                    studyLogs={planner.state.studyLogs}
                    confidenceHistory={planner.state.confidenceHistory}
                    today={planner.today}
                  />
                </Suspense>
              )}

              {activeTab === 'assistant' && <AIAssistantView />}
            </div>
          </main>
        </div>
      </div>
    </ErrorBoundary>
  );
}
