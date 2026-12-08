import { useCallback, useEffect, useMemo, useState } from 'react';
import { MAX_SUBJECT_NAME_LENGTH, MAX_TOPIC_NAME_LENGTH, SUBJECT_COLORS } from '../constants';
import { calculateAverageConfidence } from '../lib/analytics';
import { getTodayISO } from '../lib/dateUtils';
import { createDemoState } from '../lib/demoData';
import { generateStudyPlan } from '../lib/planner';
import { assessAllSubjectRisks } from '../lib/risk';
import { DEFAULT_APP_STATE, loadAppState, saveAppState } from '../lib/storage';
import {
  sanitizePlainText,
  validateDailyHours,
  validateLogHours,
  validateSubjectInput,
  validateTopicInput,
} from '../lib/validation';
import type { AppState, Rating, StudyPlanResult, SubjectRisk } from '../types';

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface StudyPlannerController {
  readonly state: AppState;
  readonly today: string;
  readonly plan: StudyPlanResult;
  readonly risks: readonly SubjectRisk[];
  readonly criticalCount: number;
  readonly dailyHoursError?: string;
  readonly handleDailyHoursChange: (hours: number) => void;
  readonly handleLoadDemo: () => void;
  readonly handleResetAll: () => void;
  readonly handleAddSubject: (name: string, examDate: string) => void;
  readonly handleDeleteSubject: (subjectId: string) => void;
  readonly handleAddTopic: (
    subjectId: string,
    name: string,
    weightage: Rating,
    difficulty: Rating,
    confidence: Rating
  ) => void;
  readonly handleDeleteTopic: (subjectId: string, topicId: string) => void;
  readonly handleToggleTopicDone: (subjectId: string, topicId: string) => void;
  readonly handleUpdateConfidence: (subjectId: string, topicId: string, confidence: Rating) => void;
  readonly handleLogHours: (subjectId: string, topicId: string, hours: number) => void;
}

/**
 * Custom hook encapsulating study planner state, localStorage persistence,
 * sanitized mutations, and reactive schedule/risk computation.
 */
export function useStudyPlanner(todayOverride?: string): StudyPlannerController {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [dailyHoursError, setDailyHoursError] = useState<string | undefined>();

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  const today = todayOverride ?? getTodayISO();

  const plan = useMemo(
    () => generateStudyPlan(state.subjects, state.dailyHours, today),
    [state.subjects, state.dailyHours, today]
  );

  const risks = useMemo(
    () => assessAllSubjectRisks(state.subjects, state.dailyHours, today),
    [state.subjects, state.dailyHours, today]
  );

  const criticalCount = useMemo(() => risks.filter((r) => r.level === 'Critical').length, [risks]);

  const appendConfidenceSnapshot = useCallback(
    (
      nextSubjects: AppState['subjects'],
      prevHistory: AppState['confidenceHistory']
    ): AppState['confidenceHistory'] => {
      const avg = calculateAverageConfidence(nextSubjects);
      if (avg === 0) return prevHistory;
      const filtered = prevHistory.filter((item) => item.date !== today);
      return [...filtered, { date: today, averageConfidence: avg }];
    },
    [today]
  );

  const handleDailyHoursChange = useCallback((hours: number) => {
    const check = validateDailyHours(hours);
    if (!check.valid) {
      setDailyHoursError(check.error);
      return;
    }
    setDailyHoursError(undefined);
    setState((prev) => ({ ...prev, dailyHours: hours }));
  }, []);

  const handleLoadDemo = useCallback(() => {
    setDailyHoursError(undefined);
    setState(createDemoState(today));
  }, [today]);

  const handleResetAll = useCallback(() => {
    setDailyHoursError(undefined);
    setState(DEFAULT_APP_STATE);
  }, []);

  const handleAddSubject = useCallback(
    (rawName: string, examDate: string) => {
      if (!validateSubjectInput(rawName, examDate, today).valid) return;
      const name = sanitizePlainText(rawName, MAX_SUBJECT_NAME_LENGTH);
      setState((prev) => {
        const color = SUBJECT_COLORS[prev.subjects.length % SUBJECT_COLORS.length];
        return {
          ...prev,
          subjects: [...prev.subjects, { id: makeId('subj'), name, examDate, color, topics: [] }],
        };
      });
    },
    [today]
  );

  const handleDeleteSubject = useCallback(
    (subjectId: string) => {
      setState((prev) => {
        const nextSubjects = prev.subjects.filter((s) => s.id !== subjectId);
        return {
          ...prev,
          subjects: nextSubjects,
          studyLogs: prev.studyLogs.filter((l) => l.subjectId !== subjectId),
          confidenceHistory: appendConfidenceSnapshot(nextSubjects, prev.confidenceHistory),
        };
      });
    },
    [appendConfidenceSnapshot]
  );

  const handleAddTopic = useCallback(
    (
      subjectId: string,
      rawName: string,
      weightage: Rating,
      difficulty: Rating,
      confidence: Rating
    ) => {
      if (!validateTopicInput(rawName, weightage, difficulty, confidence).valid) return;
      const name = sanitizePlainText(rawName, MAX_TOPIC_NAME_LENGTH);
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
    },
    [appendConfidenceSnapshot]
  );

  const handleDeleteTopic = useCallback(
    (subjectId: string, topicId: string) => {
      setState((prev) => {
        const nextSubjects = prev.subjects.map((s) =>
          s.id === subjectId ? { ...s, topics: s.topics.filter((t) => t.id !== topicId) } : s
        );
        return {
          ...prev,
          subjects: nextSubjects,
          studyLogs: prev.studyLogs.filter((l) => l.topicId !== topicId),
          confidenceHistory: appendConfidenceSnapshot(nextSubjects, prev.confidenceHistory),
        };
      });
    },
    [appendConfidenceSnapshot]
  );

  const handleToggleTopicDone = useCallback(
    (subjectId: string, topicId: string) => {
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
    },
    [today]
  );

  const handleUpdateConfidence = useCallback(
    (subjectId: string, topicId: string, confidence: Rating) => {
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
    },
    [appendConfidenceSnapshot]
  );

  const handleLogHours = useCallback(
    (subjectId: string, topicId: string, hours: number) => {
      if (!validateLogHours(hours).valid) return;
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
    },
    [today]
  );

  return {
    state,
    today,
    plan,
    risks,
    criticalCount,
    dailyHoursError,
    handleDailyHoursChange,
    handleLoadDemo,
    handleResetAll,
    handleAddSubject,
    handleDeleteSubject,
    handleAddTopic,
    handleDeleteTopic,
    handleToggleTopicDone,
    handleUpdateConfidence,
    handleLogHours,
  };
}
