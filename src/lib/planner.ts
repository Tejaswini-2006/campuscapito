import { addDaysISO, diffDaysISO } from './dateUtils';
import type { DailyPlan, ScheduleSlot, StudyPlanResult, Subject, Topic } from './types';

export const REVISION_OFFSETS: readonly (1 | 3 | 7)[] = [1, 3, 7];
const REVISION_SLOT_HOURS = 0.5;
const MAX_HORIZON_DAYS = 120;

/**
 * Exact priority formula:
 * priority = (weightage * difficulty * (6 - confidence)) / max(daysLeft, 1)
 */
export function calculateTopicPriority(
  topic: Pick<Topic, 'weightage' | 'difficulty' | 'confidence'>,
  daysLeft: number
): number {
  const safeDays = Math.max(daysLeft, 1);
  return (topic.weightage * topic.difficulty * (6 - topic.confidence)) / safeDays;
}

/**
 * Estimates remaining study hours required to master a topic.
 * Completed topics require 0 additional primary study hours.
 */
export function estimateTopicHoursRemaining(topic: Topic): number {
  if (topic.completed) return 0;
  const baseEffort = Math.max(0.5, topic.difficulty * (6 - topic.confidence) * 0.35);
  const remaining = baseEffort - Math.max(0, topic.loggedHours);
  return Number(Math.max(0.5, remaining).toFixed(2));
}

function roundQuarter(hours: number): number {
  return Math.round(hours * 4) / 4;
}

interface ActiveTopicState {
  subject: Subject;
  topic: Topic;
  remainingHours: number;
}

export function generateStudyPlan(
  subjects: Subject[],
  dailyHours: number,
  startDate: string
): StudyPlanResult {
  if (subjects.length === 0 || dailyHours <= 0) {
    return {
      days: [],
      totalStudyHours: 0,
      totalRevisionHours: 0,
      unscheduledTopicCount: 0,
    };
  }

  const revisionMap = new Map<string, ScheduleSlot[]>();

  const queueRevisionSlots = (subject: Subject, topic: Topic, completionDate: string) => {
    for (const offset of REVISION_OFFSETS) {
      const revDate = addDaysISO(completionDate, offset);
      if (diffDaysISO(startDate, revDate) < 0) continue;
      if (diffDaysISO(revDate, subject.examDate) < 0) continue;

      const list = revisionMap.get(revDate) ?? [];
      const alreadyExists = list.some(
        (s) => s.topicId === topic.id && s.revisionDayOffset === offset
      );
      if (alreadyExists) continue;

      list.push({
        id: `rev-${topic.id}-${offset}-${revDate}`,
        date: revDate,
        subjectId: subject.id,
        subjectName: subject.name,
        subjectColor: subject.color,
        topicId: topic.id,
        topicName: topic.name,
        examDate: subject.examDate,
        hours: REVISION_SLOT_HOURS,
        priority: Number(
          calculateTopicPriority(topic, Math.max(diffDaysISO(revDate, subject.examDate), 1)).toFixed(2)
        ),
        type: 'revision',
        revisionDayOffset: offset,
      });
      revisionMap.set(revDate, list);
    }
  };

  const activeTopics: ActiveTopicState[] = [];
  let unscheduledTopicCount = 0;

  for (const subject of subjects) {
    for (const topic of subject.topics) {
      if (topic.completed) {
        if (topic.completedAt) {
          queueRevisionSlots(subject, topic, topic.completedAt);
        }
        continue;
      }

      if (diffDaysISO(startDate, subject.examDate) < 0) {
        unscheduledTopicCount += 1;
        continue;
      }

      activeTopics.push({
        subject,
        topic,
        remainingHours: estimateTopicHoursRemaining(topic),
      });
    }
  }

  let maxExamOffset = 0;
  for (const subject of subjects) {
    const diff = diffDaysISO(startDate, subject.examDate);
    if (diff > maxExamOffset) maxExamOffset = diff;
  }

  const horizon = Math.min(Math.max(maxExamOffset, 0), MAX_HORIZON_DAYS);
  const days: DailyPlan[] = [];
  let totalStudyHours = 0;
  let totalRevisionHours = 0;

  for (let dayIdx = 0; dayIdx <= horizon; dayIdx += 1) {
    const currentDate = addDaysISO(startDate, dayIdx);
    const daySlots: ScheduleSlot[] = [];

    const revisionsToday = revisionMap.get(currentDate) ?? [];
    let usedRevisionHours = 0;
    for (const rev of revisionsToday) {
      if (usedRevisionHours + rev.hours <= dailyHours + 0.001) {
        daySlots.push(rev);
        usedRevisionHours += rev.hours;
        totalRevisionHours += rev.hours;
      }
    }

    const availableForStudy = roundQuarter(Math.max(0, dailyHours - usedRevisionHours));

    const eligible = activeTopics
      .filter((item) => item.remainingHours > 0 && diffDaysISO(currentDate, item.subject.examDate) >= 0)
      .map((item) => {
        const daysLeft = Math.max(diffDaysISO(currentDate, item.subject.examDate), 1);
        return {
          item,
          priority: calculateTopicPriority(item.topic, daysLeft),
        };
      })
      .sort((a, b) => b.priority - a.priority);

    if (eligible.length > 0 && availableForStudy >= 0.25) {
      const totalPriority = eligible.reduce((sum, entry) => sum + entry.priority, 0);

      const allocations = eligible.map((entry) => {
        const rawShare =
          totalPriority > 0
            ? (availableForStudy * entry.priority) / totalPriority
            : availableForStudy / eligible.length;
        const capped = Math.min(entry.item.remainingHours, roundQuarter(rawShare));
        return { entry, allocated: capped };
      });

      const usedToday = allocations.reduce((sum, a) => sum + a.allocated, 0);
      let leftover = roundQuarter(availableForStudy - usedToday);

      for (const alloc of allocations) {
        if (leftover < 0.25) break;
        const canTake = roundQuarter(alloc.entry.item.remainingHours - alloc.allocated);
        if (canTake >= 0.25) {
          const extra = Math.min(canTake, leftover);
          alloc.allocated = roundQuarter(alloc.allocated + extra);
          leftover = roundQuarter(leftover - extra);
        }
      }

      if (
        allocations.every((a) => a.allocated === 0) &&
        availableForStudy >= 0.25 &&
        allocations[0].entry.item.remainingHours > 0
      ) {
        allocations[0].allocated = Math.min(
          availableForStudy,
          roundQuarter(Math.max(0.25, allocations[0].entry.item.remainingHours))
        );
      }

      for (const { entry, allocated } of allocations) {
        if (allocated <= 0) continue;

        entry.item.remainingHours = Math.max(
          0,
          Number((entry.item.remainingHours - allocated).toFixed(2))
        );

        daySlots.push({
          id: `study-${entry.item.topic.id}-${currentDate}`,
          date: currentDate,
          subjectId: entry.item.subject.id,
          subjectName: entry.item.subject.name,
          subjectColor: entry.item.subject.color,
          topicId: entry.item.topic.id,
          topicName: entry.item.topic.name,
          examDate: entry.item.subject.examDate,
          hours: allocated,
          priority: Number(entry.priority.toFixed(2)),
          type: 'study',
        });
        totalStudyHours += allocated;

        if (entry.item.remainingHours <= 0) {
          queueRevisionSlots(entry.item.subject, entry.item.topic, currentDate);
        }
      }
    }

    if (daySlots.length > 0) {
      const totalDayHours = Number(
        daySlots.reduce((sum, slot) => sum + slot.hours, 0).toFixed(2)
      );
      days.push({
        date: currentDate,
        totalHours: totalDayHours,
        slots: daySlots,
      });
    }
  }

  for (const item of activeTopics) {
    if (item.remainingHours > 0.25) {
      unscheduledTopicCount += 1;
    }
  }

  return {
    days,
    totalStudyHours: Number(totalStudyHours.toFixed(2)),
    totalRevisionHours: Number(totalRevisionHours.toFixed(2)),
    unscheduledTopicCount,
  };
}
