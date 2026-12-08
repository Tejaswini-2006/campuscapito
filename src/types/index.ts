import type { REVISION_INTERVALS } from '../constants';

export type Rating = 1 | 2 | 3 | 4 | 5;

export type RevisionDayOffset = (typeof REVISION_INTERVALS)[number];

export interface Topic {
  readonly id: string;
  readonly name: string;
  readonly weightage: Rating;
  readonly difficulty: Rating;
  readonly confidence: Rating;
  readonly completed: boolean;
  readonly completedAt: string | null;
  readonly loggedHours: number;
}

export interface Subject {
  readonly id: string;
  readonly name: string;
  readonly examDate: string;
  readonly color: string;
  readonly topics: readonly Topic[];
}

export interface StudyLog {
  readonly id: string;
  readonly date: string;
  readonly subjectId: string;
  readonly topicId: string;
  readonly hours: number;
}

export interface ConfidenceSnapshot {
  readonly date: string;
  readonly averageConfidence: number;
}

interface BaseScheduleSlot {
  readonly id: string;
  readonly date: string;
  readonly subjectId: string;
  readonly subjectName: string;
  readonly subjectColor: string;
  readonly topicId: string;
  readonly topicName: string;
  readonly examDate: string;
  readonly hours: number;
  readonly priority: number;
}

export interface StudyScheduleSlot extends BaseScheduleSlot {
  readonly type: 'study';
}

export interface RevisionScheduleSlot extends BaseScheduleSlot {
  readonly type: 'revision';
  readonly revisionDayOffset: RevisionDayOffset;
}

export type ScheduleSlot = StudyScheduleSlot | RevisionScheduleSlot;

export interface DailyPlan {
  readonly date: string;
  readonly totalHours: number;
  readonly slots: readonly ScheduleSlot[];
}

export interface StudyPlanResult {
  readonly days: readonly DailyPlan[];
  readonly totalStudyHours: number;
  readonly totalRevisionHours: number;
  readonly unscheduledTopicCount: number;
}

export type RiskLevel = 'Safe' | 'At Risk' | 'Critical';

export interface SubjectRisk {
  readonly subjectId: string;
  readonly subjectName: string;
  readonly examDate: string;
  readonly level: RiskLevel;
  readonly hoursNeeded: number;
  readonly hoursAvailable: number;
  readonly daysLeft: number;
  readonly completionPercent: number;
  readonly reason: string;
}

export interface MCQItem {
  readonly question: string;
  readonly options: readonly string[];
  readonly correctIndex: number;
  readonly explanation: string;
}

export interface StudyGuideResult {
  readonly summary: string;
  readonly keyPoints: readonly string[];
  readonly mcqs: readonly MCQItem[];
  readonly source: 'gemini' | 'offline';
  readonly notice?: string;
}

export interface AppState {
  readonly subjects: readonly Subject[];
  readonly dailyHours: number;
  readonly studyLogs: readonly StudyLog[];
  readonly confidenceHistory: readonly ConfidenceSnapshot[];
}

export type ValidationResult =
  { readonly valid: true } | { readonly valid: false; readonly error: string };

export type ActiveTab = 'planner' | 'subjects' | 'analytics' | 'assistant';
