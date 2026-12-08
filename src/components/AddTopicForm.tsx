import { useState, type FormEvent } from 'react';
import { RATING_VALUES } from '../constants';
import { isRating, validateTopicInput } from '../lib/validation';
import type { Rating } from '../types';

interface AddTopicFormProps {
  readonly subjectId: string;
  readonly subjectName: string;
  readonly onAddTopic: (
    subjectId: string,
    name: string,
    weightage: Rating,
    difficulty: Rating,
    confidence: Rating
  ) => void;
}

/** Inline form for adding a rated topic (weightage, difficulty, confidence) to a subject. */
export function AddTopicForm({ subjectId, subjectName, onAddTopic }: AddTopicFormProps) {
  const [name, setName] = useState('');
  const [weightage, setWeightage] = useState(3);
  const [difficulty, setDifficulty] = useState(3);
  const [confidence, setConfidence] = useState(3);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent): void => {
    e.preventDefault();
    const check = validateTopicInput(name, weightage, difficulty, confidence);
    if (!check.valid) {
      setError(check.error);
      return;
    }
    if (!isRating(weightage) || !isRating(difficulty) || !isRating(confidence)) {
      setError('Ratings must be integers between 1 and 5.');
      return;
    }
    setError(null);
    onAddTopic(subjectId, name, weightage, difficulty, confidence);
    setName('');
    setWeightage(3);
    setDifficulty(3);
    setConfidence(3);
  };

  return (
    <form onSubmit={handleSubmit} className="border-t border-slate-200 bg-slate-50 px-5 py-4">
      <p className="text-xs font-semibold text-slate-700">Add Topic</p>
      <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-6">
        <div className="sm:col-span-2">
          <label htmlFor={`topic-title-${subjectId}`} className="sr-only">
            Topic title for {subjectName}
          </label>
          <input
            id={`topic-title-${subjectId}`}
            type="text"
            placeholder="Topic title"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `topic-error-${subjectId}` : undefined}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>
        <label className="flex items-center justify-between gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs">
          <span className="text-slate-700">Wt:</span>
          <select
            value={weightage}
            onChange={(e) => setWeightage(Number(e.target.value))}
            className="font-mono font-semibold"
          >
            {RATING_VALUES.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center justify-between gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs">
          <span className="text-slate-700">Diff:</span>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(Number(e.target.value))}
            className="font-mono font-semibold"
          >
            {RATING_VALUES.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center justify-between gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs">
          <span className="text-slate-700">Conf:</span>
          <select
            value={confidence}
            onChange={(e) => setConfidence(Number(e.target.value))}
            className="font-mono font-semibold"
          >
            {RATING_VALUES.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          Add Topic
        </button>
      </div>
      {error && (
        <p
          id={`topic-error-${subjectId}`}
          className="mt-1.5 text-xs font-medium text-rose-700"
          role="alert"
        >
          {error}
        </p>
      )}
    </form>
  );
}
