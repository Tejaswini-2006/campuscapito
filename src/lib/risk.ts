import { MAX_HORIZON_DAYS, RISK_AT_RISK_RATIO, RISK_CRITICAL_RATIO } from '../constants';
import type { RiskLevel, Subject, SubjectRisk } from '../types';
import { addDaysISO, diffDaysISO } from './dateUtils';
import { calculateTopicPriority, estimateTopicHoursRemaining } from './planner';

function subjectIncompleteHours(subject: Subject): number {
  return Number(
    subject.topics.reduce((sum, topic) => sum + estimateTopicHoursRemaining(topic), 0).toFixed(2)
  );
}

function subjectPriorityDemand(subject: Subject, currentDate: string): number {
  const daysLeft = Math.max(diffDaysISO(currentDate, subject.examDate), 1);
  return subject.topics
    .filter((t) => !t.completed)
    .reduce((sum, t) => sum + calculateTopicPriority(t, daysLeft), 0);
}

/**
 * Evaluates exam readiness risk (`Safe`, `At Risk`, or `Critical`) for a single subject
 * by comparing remaining effort hours against contention-adjusted available study hours.
 */
export function assessSubjectRisk(
  subject: Subject,
  allSubjects: readonly Subject[],
  dailyHours: number,
  referenceDate: string
): SubjectRisk {
  const totalTopics = subject.topics.length;
  const completedTopics = subject.topics.filter((t) => t.completed).length;
  const completionPercent =
    totalTopics === 0 ? 100 : Math.round((completedTopics / totalTopics) * 100);

  const daysLeft = diffDaysISO(referenceDate, subject.examDate);
  const hoursNeeded = subjectIncompleteHours(subject);

  if (totalTopics === 0) {
    return {
      subjectId: subject.id,
      subjectName: subject.name,
      examDate: subject.examDate,
      level: 'Safe',
      hoursNeeded: 0,
      hoursAvailable: Number((Math.max(daysLeft, 1) * dailyHours).toFixed(2)),
      daysLeft,
      completionPercent: 100,
      reason: 'No topics added yet. Add topics to compute workload risk.',
    };
  }

  if (hoursNeeded === 0) {
    return {
      subjectId: subject.id,
      subjectName: subject.name,
      examDate: subject.examDate,
      level: 'Safe',
      hoursNeeded: 0,
      hoursAvailable: Number((Math.max(daysLeft, 0) * dailyHours).toFixed(2)),
      daysLeft,
      completionPercent: 100,
      reason: 'All topics completed. Focus on scheduled 1/3/7-day revisions.',
    };
  }

  if (daysLeft < 0) {
    return {
      subjectId: subject.id,
      subjectName: subject.name,
      examDate: subject.examDate,
      level: 'Critical',
      hoursNeeded,
      hoursAvailable: 0,
      daysLeft,
      completionPercent,
      reason: `Exam date passed with ${totalTopics - completedTopics} incomplete topic(s) (${hoursNeeded}h remaining).`,
    };
  }

  const windowDays = Math.min(Math.max(daysLeft, 1), MAX_HORIZON_DAYS);
  let hoursAvailable = 0;

  for (let d = 0; d < windowDays; d += 1) {
    const dayISO = addDaysISO(referenceDate, d);
    const activeSubjects = allSubjects.filter(
      (s) => diffDaysISO(dayISO, s.examDate) >= 0 && s.topics.some((t) => !t.completed)
    );

    if (activeSubjects.length === 0) continue;

    const myDemand = subjectPriorityDemand(subject, dayISO);
    const totalDemand = activeSubjects.reduce(
      (sum, s) => sum + subjectPriorityDemand(s, dayISO),
      0
    );

    const share =
      totalDemand > 0 ? dailyHours * (myDemand / totalDemand) : dailyHours / activeSubjects.length;

    hoursAvailable += share;
  }

  hoursAvailable = Number(hoursAvailable.toFixed(2));

  let level: RiskLevel;
  let reason: string;

  if (hoursAvailable <= 0 || hoursNeeded > hoursAvailable * RISK_CRITICAL_RATIO) {
    level = 'Critical';
    const deficit = Number(Math.max(0, hoursNeeded - hoursAvailable).toFixed(1));
    reason = `Needs ${hoursNeeded}h, but only ${hoursAvailable}h is realistically available before exam (${deficit}h deficit).`;
  } else if (hoursNeeded > hoursAvailable * RISK_AT_RISK_RATIO) {
    level = 'At Risk';
    const buffer = Number(Math.max(0, hoursAvailable - hoursNeeded).toFixed(1));
    reason = `Tight schedule: needs ${hoursNeeded}h out of ${hoursAvailable}h available (${buffer}h buffer).`;
  } else {
    level = 'Safe';
    const surplus = Number((hoursAvailable - hoursNeeded).toFixed(1));
    reason = `On track: needs ${hoursNeeded}h with ${hoursAvailable}h available (+${surplus}h buffer).`;
  }

  return {
    subjectId: subject.id,
    subjectName: subject.name,
    examDate: subject.examDate,
    level,
    hoursNeeded,
    hoursAvailable,
    daysLeft,
    completionPercent,
    reason,
  };
}

/**
 * Assesses all subjects and returns risk summaries sorted by severity (`Critical` first)
 * then by nearest exam date.
 */
export function assessAllSubjectRisks(
  subjects: readonly Subject[],
  dailyHours: number,
  referenceDate: string
): SubjectRisk[] {
  const rank: Record<RiskLevel, number> = { Critical: 0, 'At Risk': 1, Safe: 2 };
  return subjects
    .map((s) => assessSubjectRisk(s, subjects, dailyHours, referenceDate))
    .sort((a, b) => rank[a.level] - rank[b.level] || a.daysLeft - b.daysLeft);
}
