import { describe, expect, it } from 'vitest';
import type { Subject, Topic } from '../types';
import { assessAllSubjectRisks, assessSubjectRisk } from './risk';

function topic(overrides: Partial<Topic> = {}): Topic {
  return {
    id: 't1',
    name: 'Topic',
    weightage: 3,
    difficulty: 3,
    confidence: 3,
    completed: false,
    completedAt: null,
    loggedHours: 0,
    ...overrides,
  };
}

function subject(overrides: Partial<Subject> = {}): Subject {
  return {
    id: 's1',
    name: 'OS',
    examDate: '2026-12-15',
    color: '#0d9488',
    topics: [topic()],
    ...overrides,
  };
}

describe('risk assessment logic', () => {
  it('labels a subject Safe when all topics are completed', () => {
    const s = subject({
      topics: [topic({ completed: true, completedAt: '2026-12-08' })],
    });
    const risk = assessSubjectRisk(s, [s], 4, '2026-12-08');
    expect(risk.level).toBe('Safe');
    expect(risk.completionPercent).toBe(100);
    expect(risk.hoursNeeded).toBe(0);
  });

  it('labels a subject Safe when it has no topics yet', () => {
    const emptySubject = subject({ topics: [] });
    const risk = assessSubjectRisk(emptySubject, [emptySubject], 4, '2026-12-08');
    expect(risk.level).toBe('Safe');
    expect(risk.hoursNeeded).toBe(0);
  });

  it('labels a subject Safe when available hours comfortably exceed needed hours (<= 85%)', () => {
    const s = subject({
      examDate: '2026-12-18',
      topics: [topic({ difficulty: 2, confidence: 4 })],
    });
    const risk = assessSubjectRisk(s, [s], 4, '2026-12-08');
    expect(risk.level).toBe('Safe');
    expect(risk.reason).toContain('On track');
  });

  it('labels a subject Critical when hours needed exceed 115% of hours available', () => {
    const s = subject({
      examDate: '2026-12-09',
      topics: [
        topic({ id: 'a', difficulty: 5, confidence: 1 }),
        topic({ id: 'b', difficulty: 5, confidence: 1 }),
      ],
    });
    const risk = assessSubjectRisk(s, [s], 2, '2026-12-08');
    expect(risk.level).toBe('Critical');
    expect(risk.hoursNeeded).toBeGreaterThan(risk.hoursAvailable);
    expect(risk.reason).toContain('deficit');
  });

  it('labels a subject Critical if daily hours are 0 and topics remain incomplete', () => {
    const s = subject({
      examDate: '2026-12-15',
      topics: [topic({ completed: false })],
    });
    const risk = assessSubjectRisk(s, [s], 0, '2026-12-08');
    expect(risk.level).toBe('Critical');
    expect(risk.hoursAvailable).toBe(0);
  });

  it('labels a subject Critical if the exam date has already passed with incomplete topics', () => {
    const s = subject({
      examDate: '2026-12-06',
      topics: [topic({ completed: false })],
    });
    const risk = assessSubjectRisk(s, [s], 5, '2026-12-08');
    expect(risk.level).toBe('Critical');
    expect(risk.reason).toContain('Exam date passed');
  });

  it('labels a subject At Risk when hours needed sit inside the 85% to 115% boundary', () => {
    // difficulty=5, confidence=1 -> 8.75h needed. 1 day * 9h = 9h available (~97% -> At Risk)
    const s = subject({
      examDate: '2026-12-09',
      topics: [topic({ difficulty: 5, confidence: 1 })],
    });
    const risk = assessSubjectRisk(s, [s], 9, '2026-12-08');
    expect(risk.level).toBe('At Risk');
    expect(risk.reason).toContain('Tight schedule');

    // Exactly at upper boundary: 8.75h needed vs 7.5h available -> 116.7% -> Critical
    const criticalEdge = assessSubjectRisk(s, [s], 7.5, '2026-12-08');
    expect(criticalEdge.level).toBe('Critical');

    // Comfortably below lower boundary: 8.75h needed vs 11h available -> 79.5% -> Safe
    const safeEdge = assessSubjectRisk(s, [s], 11, '2026-12-08');
    expect(safeEdge.level).toBe('Safe');
  });

  it('accounts for competing subjects when computing available hours and sorts Critical first', () => {
    const urgentHeavy = subject({
      id: 'heavy',
      name: 'Heavy',
      examDate: '2026-12-09',
      topics: [
        topic({ id: 'h1', weightage: 5, difficulty: 5, confidence: 1 }),
        topic({ id: 'h2', weightage: 5, difficulty: 5, confidence: 1 }),
      ],
    });
    const relaxed = subject({
      id: 'easy',
      name: 'Easy',
      examDate: '2026-12-20',
      topics: [topic({ id: 'e1', weightage: 1, difficulty: 1, confidence: 5 })],
    });

    const risks = assessAllSubjectRisks([relaxed, urgentHeavy], 3, '2026-12-08');
    expect(risks[0].subjectId).toBe('heavy');
    expect(risks[0].level).toBe('Critical');
    expect(risks[1].subjectId).toBe('easy');
    expect(risks[1].level).toBe('Safe');
  });
});
