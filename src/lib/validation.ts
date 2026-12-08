import {
  MAX_DAILY_HOURS,
  MAX_LOG_HOURS,
  MAX_RATING,
  MAX_SUBJECT_NAME_LENGTH,
  MAX_TOPIC_NAME_LENGTH,
  MIN_DAILY_HOURS,
  MIN_RATING,
  MIN_SUBJECT_NAME_LENGTH,
  MIN_TOPIC_NAME_LENGTH,
} from '../constants';
import type { Rating, ValidationResult } from '../types';
import { diffDaysISO, isValidISODate } from './dateUtils';
import { RatingSchema } from './schemas';

function stripControlChars(value: string): string {
  let out = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if ((code >= 32 && code !== 127) || code === 9 || code === 10) {
      out += value[i];
    } else {
      out += ' ';
    }
  }
  return out;
}

/** Sanitizes user-supplied plain text by stripping HTML tags, control chars, and extra whitespace. */
export function sanitizePlainText(raw: string, maxLength: number): string {
  const noTags = raw.replace(/<[^>]*>/g, ' ');
  return stripControlChars(noTags).replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

/** Validates that a rating value is an integer between MIN_RATING and MAX_RATING. */
export function validateRating(value: number, label: string): ValidationResult {
  if (!RatingSchema.safeParse(value).success) {
    return {
      valid: false,
      error: `${label} must be an integer between ${MIN_RATING} and ${MAX_RATING}.`,
    };
  }
  return { valid: true };
}

/** Type guard confirming a numeric value is a valid 1-5 Rating. */
export function isRating(value: number): value is Rating {
  return RatingSchema.safeParse(value).success;
}

const MAX_EXAM_HORIZON_DAYS = 1825;

/** Validates subject creation input against length limits and non-past exam dates. */
export function validateSubjectInput(
  name: string,
  examDate: string,
  referenceDate: string
): ValidationResult {
  const sanitized = sanitizePlainText(name, MAX_SUBJECT_NAME_LENGTH);
  if (sanitized.length < MIN_SUBJECT_NAME_LENGTH || sanitized.length > MAX_SUBJECT_NAME_LENGTH) {
    return {
      valid: false,
      error: `Subject name must be between ${MIN_SUBJECT_NAME_LENGTH} and ${MAX_SUBJECT_NAME_LENGTH} characters.`,
    };
  }
  if (!isValidISODate(examDate)) {
    return { valid: false, error: 'Please select a valid exam date (YYYY-MM-DD).' };
  }
  const daysOut = diffDaysISO(referenceDate, examDate);
  if (daysOut < 0) {
    return { valid: false, error: 'Exam date cannot be in the past.' };
  }
  if (daysOut > MAX_EXAM_HORIZON_DAYS) {
    return { valid: false, error: 'Exam date must be within the next 5 years.' };
  }
  return { valid: true };
}

/** Validates topic name and 1-5 rating bounds. */
export function validateTopicInput(
  name: string,
  weightage: number,
  difficulty: number,
  confidence: number
): ValidationResult {
  const sanitized = sanitizePlainText(name, MAX_TOPIC_NAME_LENGTH);
  if (sanitized.length < MIN_TOPIC_NAME_LENGTH || sanitized.length > MAX_TOPIC_NAME_LENGTH) {
    return {
      valid: false,
      error: `Topic name must be between ${MIN_TOPIC_NAME_LENGTH} and ${MAX_TOPIC_NAME_LENGTH} characters.`,
    };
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

/** Validates daily available study hours. */
export function validateDailyHours(hours: number): ValidationResult {
  if (!Number.isFinite(hours) || hours < MIN_DAILY_HOURS || hours > MAX_DAILY_HOURS) {
    return {
      valid: false,
      error: `Daily study hours must be between ${MIN_DAILY_HOURS} and ${MAX_DAILY_HOURS}.`,
    };
  }
  return { valid: true };
}

/** Validates a logged study session duration. */
export function validateLogHours(hours: number): ValidationResult {
  if (!Number.isFinite(hours) || hours <= 0 || hours > MAX_LOG_HOURS) {
    return {
      valid: false,
      error: `Logged hours must be greater than 0 and at most ${MAX_LOG_HOURS}.`,
    };
  }
  return { valid: true };
}
