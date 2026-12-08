import { useEffect, useMemo, useState } from 'react';
import { AIAssistantView } from './components/AIAssistantView';
import { AnalyticsView } from './components/AnalyticsView';
import { PlannerView } from './components/PlannerView';
import { Sidebar, type ActiveTab } from './components/Sidebar';
import { SubjectsView } from './components/SubjectsView';
import { calculateAverageConfidence } from './lib/analytics';
import { getTodayISO } from './lib/dateUtils';
import { createDemoState, SUBJECT_COLORS } from './lib/demoData';
import { generateStudyPlan } from './lib/planner';
import { assessAllSubjectRisks } from './lib/risk';
import { DEFAULT_APP_STATE, loadAppState, saveAppState } from './lib/storage';
import type { AppState, Rating } from './lib/types';
import { validateDailyHours } from './lib/validation';

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const TAB_TITLES: Record<ActiveTab, string> = {
  planner: 'Study Plan & Risk',
  subjects: 'Subjects & Progress',
  analytics: 'Analytics',
  assistant: 'AI Study Assistant',
};

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('planner');
  const [dailyHoursError, setDailyHoursError] = useState<string | undefined>();

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  const today = getTodayISO();

  const plan = useMemo(
    () => generateStudyPlan(state.subjects, state.dailyHours, today),
    [state.subjects, state.dailyHours, today]
  );

  const risks = useMemo(
    () => assessAllSubjectRisks(state.subjects, state.dailyHours, today),
    [state.subjects, state.dailyHours, today]
  );

  const criticalCount = risks.filter((r) => r.level === 'Critical').length;

  const appendConfidenceSnapshot = (
    nextSubjects: AppState['subjects'],
    prevHistory: AppState['confidenceHistory']
  ) => {
    const avg = calculateAverageConfidence(nextSubjects);
    if (avg === 0) return prevHistory;
    const filtered = prevHistory.filter((item) => item.date !== today);
    return [...filtered, { date: today, averageConfidence: avg }];
  };

  const handleDailyHoursChange = (hours: number) => {
    const check = validateDailyHours(hours);
    if (!check.valid) {
      setDailyHoursError(check.error);
      return;
    }
    setDailyHoursError(undefined);
    setState((prev) => ({ ...prev, dailyHours: hours }));
  };

  const handleLoadDemo = () => {
    setDailyHoursError(undefined);
    setState(createDemoState(today));
  };

  const handleResetAll = () => {
    setDailyHoursError(undefined);
    setState(DEFAULT_APP_STATE);
  };

  const handleAddSubject = (name: string, examDate: string) => {
    setState((prev) => {
      const color = SUBJECT_COLORS[prev.subjects.length % SUBJECT_COLORS.length];
      return {
        ...prev,
        subjects: [
          ...prev.subjects,
          { id: makeId('subj'), name, examDate, color, topics: [] },
        ],
      };
    });
  };

  const handleDeleteSubject = (subjectId: string) => {
    setState((prev) => {
      const nextSubjects = prev.subjects.filter((s) => s.id !== subjectId);
      return {
        ...prev,
        subjects: nextSubjects,
        studyLogs: prev.studyLogs.filter((l) => l.subjectId !== subjectId),
        confidenceHistory: appendConfidenceSnapshot(nextSubjects, prev.confidenceHistory),
      };
    });
  };

  const handleAddTopic = (
    subjectId: string,
    name: string,
    weightage: Rating,
    difficulty: Rating,
    confidence: Rating
  ) => {
    setState((prev) => {
      const nextSubjects = prev.subjects.map((s) =>
        s.id === subjectId
          ? {
              ...s,
              topics: [
                ...s.topics,
                {
                  id: makeId('topic'),
                  name,
                  weightage,
                  difficulty,
                  confidence,
                  completed: false,
                  completedAt: null,
                  loggedHours: 0,
                },
              ],
            }
          : s
      );
      return {
        ...prev,
        subjects: nextSubjects,
        confidenceHistory: appendConfidenceSnapshot(nextSubjects, prev.confidenceHistory),
      };
    });
  };

  const handleDeleteTopic = (subjectId: string, topicId: string) => {
    setState((prev) => {
      const nextSubjects = prev.subjects.map((s) =>
        s.id === subjectId
          ? { ...s, topics: s.topics.filter((t) => t.id !== topicId) }
          : s
      );
      return {
        ...prev,
        subjects: nextSubjects,
        studyLogs: prev.studyLogs.filter((l) => l.topicId !== topicId),
        confidenceHistory: appendConfidenceSnapshot(nextSubjects, prev.confidenceHistory),
      };
    });
  };

  const handleToggleTopicDone = (subjectId: string, topicId: string) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subjectId
          ? {
              ...s,
              topics: s.topics.map((t) =>
                t.id === topicId
                  ? {
                      ...t,
                      completed: !t.completed,
                      completedAt: !t.completed ? today : null,
                    }
                  : t
              ),
            }
          : s
      ),
    }));
  };

  const handleUpdateConfidence = (subjectId: string, topicId: string, confidence: Rating) => {
    setState((prev) => {
      const nextSubjects = prev.subjects.map((s) =>
        s.id === subjectId
          ? {
              ...s,
              topics: s.topics.map((t) => (t.id === topicId ? { ...t, confidence } : t)),
            }
          : s
      );
      return {
        ...prev,
        subjects: nextSubjects,
        confidenceHistory: appendConfidenceSnapshot(nextSubjects, prev.confidenceHistory),
      };
    });
  };

  const handleLogHours = (subjectId: string, topicId: string, hours: number) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subjectId
          ? {
              ...s,
              topics: s.topics.map((t) =>
                t.id === topicId
                  ? { ...t, loggedHours: Number((t.loggedHours + hours).toFixed(2)) }
                  : t
              ),
            }
          : s
      ),
      studyLogs: [
        ...prev.studyLogs,
        { id: makeId('log'), date: today, subjectId, topicId, hours },
      ],
    }));
  };

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        dailyHours={state.dailyHours}
        onDailyHoursChange={handleDailyHoursChange}
        dailyHoursError={dailyHoursError}
        onLoadDemo={handleLoadDemo}
        onResetAll={handleResetAll}
        criticalCount={criticalCount}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-8 border-b border-slate-200 bg-white px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-sm text-slate-500 truncate">
            <span className="font-semibold text-slate-900 whitespace-nowrap shrink-0">
              CampusPilot
            </span>
            <span aria-hidden="true">/</span>
            <span className="truncate">{TAB_TITLES[activeTab]}</span>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600 shrink-0">
            <span className="font-mono tabular-nums whitespace-nowrap">
              {state.subjects.length} Subject(s)
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">
            {activeTab === 'planner' && (
              <PlannerView
                plan={plan}
                risks={risks}
                onGoToSubjects={() => setActiveTab('subjects')}
                onLoadDemo={handleLoadDemo}
              />
            )}

            {activeTab === 'subjects' && (
              <SubjectsView
                subjects={state.subjects}
                onAddSubject={handleAddSubject}
                onDeleteSubject={handleDeleteSubject}
                onAddTopic={handleAddTopic}
                onDeleteTopic={handleDeleteTopic}
                onToggleTopicDone={handleToggleTopicDone}
                onUpdateConfidence={handleUpdateConfidence}
                onLogHours={handleLogHours}
              />
            )}

            {activeTab === 'analytics' && (
              <AnalyticsView
                subjects={state.subjects}
                studyLogs={state.studyLogs}
                confidenceHistory={state.confidenceHistory}
              />
            )}

            {activeTab === 'assistant' && <AIAssistantView />}
          </div>
        </main>
      </div>
    </div>
  );
}
