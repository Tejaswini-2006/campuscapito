import { describe, expect, it } from 'vitest';
import type { Subject, Topic } from '../types';
import { calculateTopicPriority, estimateTopicHoursRemaining, generateStudyPlan } from './planner';

function makeTopic(overrides: Partial<Topic> = {}): Topic {
  return {
    id: 't1',
    name: 'Topic 1',
    weightage: 3,
    difficulty: 3,
    confidence: 3,
    completed: false,
    completedAt: null,
    loggedHours: 0,
    ...overrides,
  };
}

function makeSubject(overrides: Partial<Subject> = {}): Subject {
  return {
    id: 's1',
    name: 'Algorithms',
    examDate: '2026-12-15',
    color: '#2563eb',
    topics: [makeTopic()],
    ...overrides,
  };
}

describe('planner logic', () => {
  it('computes priority with exact formula (weightage * difficulty * (6 - confidence)) / max(daysLeft, 1)', () => {
    const topic = makeTopic({ weightage: 5, difficulty: 4, confidence: 2 });
    expect(calculateTopicPriority(topic, 4)).toBe(20);
  });

  it('clamps daysLeft to at least 1 so division by zero never occurs', () => {
    const topic = makeTopic({ weightage: 4, difficulty: 3, confidence: 1 });
    expect(calculateTopicPriority(topic, 0)).toBe(60);
    expect(calculateTopicPriority(topic, -5)).toBe(60);
  });

  it('returns 0 remaining hours for completed topics', () => {
    const done = makeTopic({ completed: true, completedAt: '2026-12-08' });
    expect(estimateTopicHoursRemaining(done)).toBe(0);
  });

  it('allocates more hours on day 1 to higher-priority topics', () => {
    const high = makeTopic({
      id: 'high',
      name: 'High',
      weightage: 5,
      difficulty: 5,
      confidence: 1,
    });
    const low = makeTopic({ id: 'low', name: 'Low', weightage: 1, difficulty: 2, confidence: 5 });
    const subject = makeSubject({ examDate: '2026-12-15', topics: [high, low] });

    const plan = generateStudyPlan([subject], 4, '2026-12-08');
    expect(plan.days.length).toBeGreaterThan(0);

    const day1 = plan.days[0];
    const highSlot = day1.slots.find((s) => s.topicId === 'high');
    const lowSlot = day1.slots.find((s) => s.topicId === 'low');

    expect(highSlot).toBeDefined();
    expect(highSlot!.hours).toBeGreaterThan(lowSlot?.hours ?? 0);
  });

  it('generates spaced-repetition revision slots at +1, +3, and +7 days after completion', () => {
    const completedTopic = makeTopic({
      id: 'done-1',
      name: 'Trees',
      completed: true,
      completedAt: '2026-12-08',
    });
    const subject = makeSubject({ examDate: '2026-12-20', topics: [completedTopic] });

    const plan = generateStudyPlan([subject], 4, '2026-12-08');
    const revSlots = plan.days.flatMap((d) => d.slots).filter((s) => s.type === 'revision');

    expect(revSlots.map((s) => s.date)).toEqual(['2026-12-09', '2026-12-11', '2026-12-15']);
    expect(revSlots.map((s) => (s.type === 'revision' ? s.revisionDayOffset : 0))).toEqual([
      1, 3, 7,
    ]);
  });

  it('omits revision slots that would fall after the exam date', () => {
    const completedTopic = makeTopic({
      id: 'done-2',
      completed: true,
      completedAt: '2026-12-08',
    });
    const subject = makeSubject({ examDate: '2026-12-11', topics: [completedTopic] });

    const plan = generateStudyPlan([subject], 4, '2026-12-08');
    const revDates = plan.days
      .flatMap((d) => d.slots)
      .filter((s) => s.type === 'revision')
      .map((s) => s.date);

    expect(revDates).toEqual(['2026-12-09', '2026-12-11']);
  });

  it('never schedules study slots beyond a subject exam date', () => {
    const heavyTopic = makeTopic({ weightage: 5, difficulty: 5, confidence: 1 });
    const subject = makeSubject({ examDate: '2026-12-09', topics: [heavyTopic] });

    const plan = generateStudyPlan([subject], 2, '2026-12-08');
    for (const day of plan.days) {
      expect(day.date <= '2026-12-09').toBe(true);
    }
    expect(plan.unscheduledTopicCount).toBe(1);
  });

  it('returns an empty plan when there are no subjects or daily hours <= 0', () => {
    expect(generateStudyPlan([], 4, '2026-12-08').days).toEqual([]);
    expect(generateStudyPlan([makeSubject()], 0, '2026-12-08').days).toEqual([]);
    expect(generateStudyPlan([makeSubject()], -2, '2026-12-08').days).toEqual([]);
  });

  it('schedules only on today when exam date is today', () => {
    const topic = makeTopic({ difficulty: 2, confidence: 4 });
    const subject = makeSubject({ examDate: '2026-12-08', topics: [topic] });
    const plan = generateStudyPlan([subject], 3, '2026-12-08');

    expect(plan.days).toHaveLength(1);
    expect(plan.days[0].date).toBe('2026-12-08');
    expect(plan.totalRevisionHours).toBe(0);
  });

  it('marks incomplete topics from past exam dates as unscheduled without creating slots', () => {
    const pastSubject = makeSubject({
      examDate: '2026-12-05',
      topics: [makeTopic({ completed: false })],
    });
    const plan = generateStudyPlan([pastSubject], 4, '2026-12-08');

    expect(plan.days).toEqual([]);
    expect(plan.unscheduledTopicCount).toBe(1);
  });

  it('schedules zero primary study hours when all topics are already done', () => {
    const done = makeTopic({ completed: true, completedAt: '2026-12-08' });
    const subject = makeSubject({ examDate: '2026-12-20', topics: [done] });
    const plan = generateStudyPlan([subject], 4, '2026-12-08');

    expect(plan.totalStudyHours).toBe(0);
    expect(plan.totalRevisionHours).toBe(1.5);
  });
});
