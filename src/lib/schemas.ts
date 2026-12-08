import { z } from 'zod';
import {
  MAX_ASSISTANT_INPUT_LENGTH,
  MAX_DAILY_HOURS,
  MAX_LOG_HOURS,
  MAX_RATING,
  MAX_SUBJECT_NAME_LENGTH,
  MAX_TOPIC_NAME_LENGTH,
  MIN_ASSISTANT_INPUT_LENGTH,
  MIN_DAILY_HOURS,
  MIN_RATING,
  MIN_SUBJECT_NAME_LENGTH,
  MIN_TOPIC_NAME_LENGTH,
} from '../constants';
import { isValidISODate } from './dateUtils';

export const ISODateSchema = z
  .string()
  .refine((val) => isValidISODate(val), { message: 'Invalid YYYY-MM-DD calendar date.' });

export const RatingSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
]);

export const TopicSchema = z.object({
  id: z.string().min(1).max(120),
  name: z.string().min(MIN_TOPIC_NAME_LENGTH).max(MAX_TOPIC_NAME_LENGTH),
  weightage: RatingSchema,
  difficulty: RatingSchema,
  confidence: RatingSchema,
  completed: z.boolean(),
  completedAt: ISODateSchema.nullable(),
  loggedHours: z.number().min(0).max(1000),
});

export const SubjectSchema = z.object({
  id: z.string().min(1).max(120),
  name: z.string().min(MIN_SUBJECT_NAME_LENGTH).max(MAX_SUBJECT_NAME_LENGTH),
  examDate: ISODateSchema,
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  topics: z.array(TopicSchema).max(200),
});

export const StudyLogSchema = z.object({
  id: z.string().min(1).max(120),
  date: ISODateSchema,
  subjectId: z.string().min(1).max(120),
  topicId: z.string().min(1).max(120),
  hours: z.number().gt(0).max(MAX_LOG_HOURS),
});

export const ConfidenceSnapshotSchema = z.object({
  date: ISODateSchema,
  averageConfidence: z.number().min(MIN_RATING).max(MAX_RATING),
});

export const AppStateSchema = z.object({
  subjects: z.array(SubjectSchema).max(50),
  dailyHours: z.number().min(MIN_DAILY_HOURS).max(MAX_DAILY_HOURS),
  studyLogs: z.array(StudyLogSchema).max(5000),
  confidenceHistory: z.array(ConfidenceSnapshotSchema).max(1000),
});

export const AssistantRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(MIN_ASSISTANT_INPUT_LENGTH, 'Please provide at least 10 characters of notes or a topic.')
    .max(MAX_ASSISTANT_INPUT_LENGTH, 'Input exceeds the 4000 character maximum.'),
});

export const MCQItemSchema = z.object({
  question: z.string().min(5).max(500),
  options: z.array(z.string().min(1).max(300)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string().min(3).max(600),
});

export const AssistantPayloadSchema = z.object({
  summary: z.string().min(10).max(2000),
  keyPoints: z.array(z.string().min(3).max(400)).min(1).max(8),
  mcqs: z.array(MCQItemSchema).min(1).max(5),
});
