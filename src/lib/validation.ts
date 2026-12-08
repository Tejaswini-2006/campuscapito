import { diffDaysISO, getTodayISO, isValidISODate } from './dateUtils';
import type { Rating } from './types';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateRating(value: number, label: string): ValidationResult {
  if (!Number.isInteger(value) || value < 1 || value > 5) {
    return { valid: false, error: `${label} must be an integer between 1 and 5.` };
  }
  return { valid: true };
}

export function isRating(value: number): value is Rating {
  return Number.isInteger(value) && value >= 1 && value <= 5;
}

export function validateSubjectInput(
  name: string,
  examDate: string,
  referenceDate = getTodayISO()
): ValidationResult {
  const trimmed = name.trim();
  if (trimmed.length < 2 || trimmed.length > 80) {
    return { valid: false, error: 'Subject name must be between 2 and 80 characters.' };
  }
  if (!isValidISODate(examDate)) {
    return { valid: false, error: 'Please select a valid exam date (YYYY-MM-DD).' };
  }
  if (diffDaysISO(referenceDate, examDate) < 0) {
    return { valid: false, error: 'Exam date cannot be in the past.' };
  }
  return { valid: true };
}

export function validateTopicInput(
  name: string,
  weightage: number,
  difficulty: number,
  confidence: number
): ValidationResult {
  const trimmed = name.trim();
  if (trimmed.length < 2 || trimmed.length > 100) {
    return { valid: false, error: 'Topic name must be between 2 and 100 characters.' };
  }
  for (const [val, label] of [
    [weightage, 'Weightage'],
    [difficulty, 'Difficulty'],
    [confidence, 'Confidence'],
  ] as const) {
    const check = validateRating(val, label);
    if (!check.valid) return check;
  }
  return { valid: true };
}

export function validateDailyHours(hours: number): ValidationResult {
  if (!Number.isFinite(hours) || hours < 0.5 || hours > 16) {
    return { valid: false, error: 'Daily study hours must be between 0.5 and 16.' };
  }
  return { valid: true };
}

export function validateLogHours(hours: number): ValidationResult {
  if (!Number.isFinite(hours) || hours <= 0 || hours > 16) {
    return { valid: false, error: 'Logged hours must be greater than 0 and at most 16.' };
  }
  return { valid: true };
}
