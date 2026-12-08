import { useState } from 'react';
import { CheckCircle2, Circle, Clock3, Trash2 } from 'lucide-react';
import { LOG_HOURS_STEP, MAX_LOG_HOURS, MIN_LOG_HOURS, RATING_VALUES } from '../constants';
import { calculateTopicPriority } from '../lib/planner';
import { isRating, validateLogHours } from '../lib/validation';
import type { Rating, Topic } from '../types';

interface TopicRowProps {
  readonly subjectId: string;
  readonly topic: Topic;
  readonly daysLeft: number;
  readonly onToggleDone: (subjectId: string, topicId: string) => void;
  readonly onUpdateConfidence: (subjectId: string, topicId: string, confidence: Rating) => void;
  readonly onLogHours: (subjectId: string, topicId: string, hours: number) => void;
  readonly onDeleteTopic: (subjectId: string, topicId: string) => void;
}

/** Single topic row with completion toggle, confidence selector, and study-hour logger. */
export function TopicRow({
  subjectId,
  topic,
  daysLeft,
  onToggleDone,
  onUpdateConfidence,
  onLogHours,
  onDeleteTopic,
}: TopicRowProps) {
  const [hoursInput, setHoursInput] = useState('');
  const [logError, setLogError] = useState<string | null>(null);

  const priority = calculateTopicPriority(topic, daysLeft).toFixed(1);

  const handleLogSubmit = (): void => {
    const val = Number(hoursInput);
    const check = validateLogHours(val);
    if (!check.valid) {
      setLogError(check.error);
      return;
    }
    setLogError(null);
    setHoursInput('');
    onLogHours(subjectId, topic.id, val);
  };

  return (
    <div
      className={`px-5 py-3.5 transition-colors ${topic.completed ? 'bg-slate-50/70' : 'hover:bg-slate-50'}`}
    >
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => onToggleDone(subjectId, topic.id)}
            aria-label={
              topic.completed ? `Mark ${topic.name} incomplete` : `Mark ${topic.name} complete`
            }
            className="mt-0.5 text-slate-600 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            {topic.completed ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-700" aria-hidden="true" />
            ) : (
              <Circle className="h-5 w-5 text-slate-400" aria-hidden="true" />
            )}
          </button>
          <div>
            <p
              className={`text-sm font-semibold ${topic.completed ? 'text-slate-500 line-through' : 'text-slate-900'}`}
            >
              {topic.name}
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-xs text-slate-600 tabular-nums">
              <span>Weightage {topic.weightage}/5</span>
              <span aria-hidden="true">·</span>
              <span>Difficulty {topic.difficulty}/5</span>
              <span aria-hidden="true">·</span>
              <span>Logged {topic.loggedHours}h</span>
              <span aria-hidden="true">·</span>
              <span>Priority {priority}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
            <span>Confidence:</span>
            <select
              value={topic.confidence}
              onChange={(e) => {
                const val = Number(e.target.value);
                if (isRating(val)) onUpdateConfidence(subjectId, topic.id, val);
              }}
              className="rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs font-semibold tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              {RATING_VALUES.map((n) => (
                <option key={n} value={n}>
                  {n}/5
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-center gap-1.5">
            <label htmlFor={`log-hours-${topic.id}`} className="sr-only">
              Log study hours for {topic.name}
            </label>
            <input
              id={`log-hours-${topic.id}`}
              type="number"
              min={MIN_LOG_HOURS}
              max={MAX_LOG_HOURS}
              step={LOG_HOURS_STEP}
              placeholder="+hrs"
              value={hoursInput}
              onChange={(e) => setHoursInput(e.target.value)}
              aria-invalid={Boolean(logError)}
              aria-describedby={logError ? `log-error-${topic.id}` : undefined}
              className="w-20 rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            <button
              type="button"
              onClick={handleLogSubmit}
              className="inline-flex min-h-8 items-center gap-1 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <Clock3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Log</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => onDeleteTopic(subjectId, topic.id)}
            aria-label={`Delete topic ${topic.name}`}
            className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
      {logError && (
        <p
          id={`log-error-${topic.id}`}
          className="mt-1.5 text-xs font-medium text-rose-700"
          role="alert"
        >
          {logError}
        </p>
      )}
    </div>
  );
}
