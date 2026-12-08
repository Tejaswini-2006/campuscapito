/** Spaced repetition offsets in days after topic completion. */
export const REVISION_INTERVALS = [1, 3, 7] as const;

/** Fixed duration in hours for each spaced-repetition revision slot. */
export const REVISION_SLOT_HOURS = 0.5;

/** Maximum scheduling horizon in days from the start date. */
export const MAX_HORIZON_DAYS = 120;

/** Minimum and maximum topic rating scale values. */
export const MIN_RATING = 1;
export const MAX_RATING = 5;
export const RATING_VALUES = [1, 2, 3, 4, 5] as const;

/** Daily available study hour bounds. */
export const MIN_DAILY_HOURS = 0.5;
export const MAX_DAILY_HOURS = 16;
export const DEFAULT_DAILY_HOURS = 4;
export const DAILY_HOURS_STEP = 0.5;

/** Logged study session hour bounds. */
export const MIN_LOG_HOURS = 0.25;
export const MAX_LOG_HOURS = 16;
export const LOG_HOURS_STEP = 0.25;

/** Text length limits for subject, topic, and assistant inputs. */
export const MIN_SUBJECT_NAME_LENGTH = 2;
export const MAX_SUBJECT_NAME_LENGTH = 80;
export const MIN_TOPIC_NAME_LENGTH = 2;
export const MAX_TOPIC_NAME_LENGTH = 100;
export const MIN_ASSISTANT_INPUT_LENGTH = 10;
export const MAX_ASSISTANT_INPUT_LENGTH = 4000;

/** Server proxy request body limit and IP rate-limiting configuration. */
export const MAX_ASSISTANT_BODY_BYTES = 16_384;
export const RATE_LIMIT_WINDOW_MS = 60_000;
export const RATE_LIMIT_MAX_REQUESTS = 12;

/** Risk classification ratio thresholds (hoursNeeded / hoursAvailable). */
export const RISK_CRITICAL_RATIO = 1.15;
export const RISK_AT_RISK_RATIO = 0.85;

/** Topic effort heuristic constants. */
export const MIN_TOPIC_HOURS = 0.5;
export const TOPIC_EFFORT_FACTOR = 0.35;
export const SCHEDULE_QUANTUM_HOURS = 0.25;

/** Analytics heatmap window length in days. */
export const HEATMAP_DAYS_COUNT = 28;

/** LocalStorage persistence key (study data only, never secrets). */
export const STORAGE_KEY = 'campuspilot_state_v1';

/** Calendar (.ics) export timing constants. */
export const ICS_DEFAULT_START_MINUTES = 9 * 60;
export const ICS_MIN_EVENT_DURATION_MINUTES = 15;
export const ICS_SESSION_GAP_MINUTES = 10;

/** Accessible high-contrast subject palette. */
export const SUBJECT_COLORS: readonly string[] = [
  '#2563eb',
  '#0d9488',
  '#b45309',
  '#047857',
  '#b91c1c',
  '#475569',
];
