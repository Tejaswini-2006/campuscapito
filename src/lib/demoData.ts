import { SUBJECT_COLORS } from '../constants';
import type { AppState } from '../types';
import { addDaysISO } from './dateUtils';

/** Creates deterministic campus demo data anchored to the supplied `referenceDate` (YYYY-MM-DD). */
export function createDemoState(referenceDate: string): AppState {
  const dMinus3 = addDaysISO(referenceDate, -3);
  const dMinus2 = addDaysISO(referenceDate, -2);
  const dMinus1 = addDaysISO(referenceDate, -1);

  return {
    dailyHours: 5,
    subjects: [
      {
        id: 'subj-dsa',
        name: 'Data Structures & Algorithms',
        examDate: addDaysISO(referenceDate, 6),
        color: SUBJECT_COLORS[0],
        topics: [
          {
            id: 't-dp',
            name: 'Dynamic Programming & Memoization',
            weightage: 5,
            difficulty: 5,
            confidence: 2,
            completed: false,
            completedAt: null,
            loggedHours: 1.5,
          },
          {
            id: 't-graphs',
            name: 'Shortest Paths & MST (Dijkstra / Kruskal)',
            weightage: 5,
            difficulty: 4,
            confidence: 3,
            completed: false,
            completedAt: null,
            loggedHours: 1.0,
          },
          {
            id: 't-trees',
            name: 'Balanced Trees & Heaps',
            weightage: 4,
            difficulty: 3,
            confidence: 4,
            completed: true,
            completedAt: dMinus2,
            loggedHours: 2.5,
          },
        ],
      },
      {
        id: 'subj-os',
        name: 'Operating Systems',
        examDate: addDaysISO(referenceDate, 10),
        color: SUBJECT_COLORS[1],
        topics: [
          {
            id: 't-deadlocks',
            name: 'Deadlocks & Banker Algorithm',
            weightage: 4,
            difficulty: 4,
            confidence: 2,
            completed: false,
            completedAt: null,
            loggedHours: 0.5,
          },
          {
            id: 't-vmem',
            name: 'Virtual Memory & Page Replacement',
            weightage: 5,
            difficulty: 4,
            confidence: 3,
            completed: false,
            completedAt: null,
            loggedHours: 1.0,
          },
          {
            id: 't-sched',
            name: 'CPU Scheduling Policies',
            weightage: 3,
            difficulty: 2,
            confidence: 5,
            completed: true,
            completedAt: dMinus1,
            loggedHours: 1.5,
          },
        ],
      },
      {
        id: 'subj-linalg',
        name: 'Linear Algebra',
        examDate: addDaysISO(referenceDate, 14),
        color: SUBJECT_COLORS[3],
        topics: [
          {
            id: 't-eigen',
            name: 'Eigenvalues, Diagonalization & SVD',
            weightage: 5,
            difficulty: 5,
            confidence: 2,
            completed: false,
            completedAt: null,
            loggedHours: 0.5,
          },
          {
            id: 't-spaces',
            name: 'Vector Spaces & Orthogonality',
            weightage: 4,
            difficulty: 3,
            confidence: 4,
            completed: false,
            completedAt: null,
            loggedHours: 1.5,
          },
        ],
      },
    ],
    studyLogs: [
      {
        id: 'log-1',
        date: addDaysISO(referenceDate, -6),
        subjectId: 'subj-dsa',
        topicId: 't-trees',
        hours: 2.0,
      },
      {
        id: 'log-2',
        date: addDaysISO(referenceDate, -5),
        subjectId: 'subj-os',
        topicId: 't-sched',
        hours: 1.5,
      },
      {
        id: 'log-3',
        date: addDaysISO(referenceDate, -4),
        subjectId: 'subj-linalg',
        topicId: 't-spaces',
        hours: 1.5,
      },
      { id: 'log-4', date: dMinus3, subjectId: 'subj-dsa', topicId: 't-dp', hours: 1.5 },
      { id: 'log-5', date: dMinus2, subjectId: 'subj-dsa', topicId: 't-trees', hours: 0.5 },
      { id: 'log-6', date: dMinus2, subjectId: 'subj-dsa', topicId: 't-graphs', hours: 1.0 },
      { id: 'log-7', date: dMinus1, subjectId: 'subj-os', topicId: 't-vmem', hours: 1.0 },
      { id: 'log-8', date: dMinus1, subjectId: 'subj-os', topicId: 't-deadlocks', hours: 0.5 },
      {
        id: 'log-9',
        date: referenceDate,
        subjectId: 'subj-linalg',
        topicId: 't-eigen',
        hours: 0.5,
      },
    ],
    confidenceHistory: [
      { date: addDaysISO(referenceDate, -6), averageConfidence: 2.3 },
      { date: dMinus3, averageConfidence: 2.6 },
      { date: dMinus1, averageConfidence: 2.9 },
      { date: referenceDate, averageConfidence: 3.13 },
    ],
  };
}
