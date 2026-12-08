export type Rating = 1 | 2 | 3 | 4 | 5;

export interface Topic {
  id: string;
  name: string;
  weightage: Rating;
  difficulty: Rating;
  confidence: Rating;
  completed: boolean;
  completedAt: string | null; // YYYY-MM-DD
  loggedHours: number;
}

export interface Subject {
  id: string;
  name: string;
  examDate: string; // YYYY-MM-DD
  color: string;
  topics: Topic[];
}

export interface StudyLog {
  id: string;
  date: string; // YYYY-MM-DD
  subjectId: string;
  topicId: string;
  hours: number;
}

export interface ConfidenceSnapshot {
  date: string; // YYYY-MM-DD
  averageConfidence: number;
}

export type SlotType = 'study' | 'revision';

export interface ScheduleSlot {
  id: string;
  date: string; // YYYY-MM-DD
  subjectId: string;
  subjectName: string;
  subjectColor: string;
  topicId: string;
  topicName: string;
  examDate: string;
  hours: number;
  priority: number;
  type: SlotType;
  revisionDayOffset?: 1 | 3 | 7;
}

export interface DailyPlan {
  date: string; // YYYY-MM-DD
  totalHours: number;
  slots: ScheduleSlot[];
}

export interface StudyPlanResult {
  days: DailyPlan[];
  totalStudyHours: number;
  totalRevisionHours: number;
  unscheduledTopicCount: number;
}

export type RiskLevel = 'Safe' | 'At Risk' | 'Critical';

export interface SubjectRisk {
  subjectId: string;
  subjectName: string;
  examDate: string;
  level: RiskLevel;
  hoursNeeded: number;
  hoursAvailable: number;
  daysLeft: number;
  completionPercent: number;
  reason: string;
}

export interface MCQItem {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface StudyGuideResult {
  summary: string;
  keyPoints: string[];
  mcqs: MCQItem[];
  source: 'gemini' | 'offline';
  notice?: string;
}

export interface AppState {
  subjects: Subject[];
  dailyHours: number;
  studyLogs: StudyLog[];
  confidenceHistory: ConfidenceSnapshot[];
}
