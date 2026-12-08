import { useState } from 'react';
import { CheckCircle2, Circle, Clock3, Plus, Trash2 } from 'lucide-react';
import { diffDaysISO, formatDisplayDate, getTodayISO } from '../lib/dateUtils';
import { calculateTopicPriority } from '../lib/planner';
import type { Rating, Subject } from '../lib/types';
import {
  isRating,
  validateLogHours,
  validateSubjectInput,
  validateTopicInput,
} from '../lib/validation';

interface SubjectsViewProps {
  subjects: Subject[];
  onAddSubject: (name: string, examDate: string) => void;
  onDeleteSubject: (subjectId: string) => void;
  onAddTopic: (
    subjectId: string,
    name: string,
    weightage: Rating,
    difficulty: Rating,
    confidence: Rating
  ) => void;
  onDeleteTopic: (subjectId: string, topicId: string) => void;
  onToggleTopicDone: (subjectId: string, topicId: string) => void;
  onUpdateConfidence: (subjectId: string, topicId: string, confidence: Rating) => void;
  onLogHours: (subjectId: string, topicId: string, hours: number) => void;
}

export function SubjectsView({
  subjects,
  onAddSubject,
  onDeleteSubject,
  onAddTopic,
  onDeleteTopic,
  onToggleTopicDone,
  onUpdateConfidence,
  onLogHours,
}: SubjectsViewProps) {
  const today = getTodayISO();
  const [subjectName, setSubjectName] = useState('');
  const [examDate, setExamDate] = useState('');
  const [subjectError, setSubjectError] = useState<string | null>(null);

  const [topicForms, setTopicForms] = useState<
    Record<
      string,
      { name: string; weightage: number; difficulty: number; confidence: number; error?: string }
    >
  >({});

  const [logInputs, setLogInputs] = useState<Record<string, string>>({});
  const [logErrors, setLogErrors] = useState<Record<string, string>>({});

  const handleCreateSubject = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateSubjectInput(subjectName, examDate, today);
    if (!check.valid) {
      setSubjectError(check.error ?? 'Invalid subject input.');
      return;
    }
    setSubjectError(null);
    onAddSubject(subjectName.trim(), examDate);
    setSubjectName('');
    setExamDate('');
  };

  const getTopicForm = (subjectId: string) =>
    topicForms[subjectId] ?? { name: '', weightage: 3, difficulty: 3, confidence: 3 };

  const setTopicField = (
    subjectId: string,
    patch: Partial<{
      name: string;
      weightage: number;
      difficulty: number;
      confidence: number;
      error?: string;
    }>
  ) => {
    setTopicForms((prev) => ({
      ...prev,
      [subjectId]: { ...getTopicForm(subjectId), ...patch },
    }));
  };

  const handleCreateTopic = (e: React.FormEvent, subjectId: string) => {
    e.preventDefault();
    const form = getTopicForm(subjectId);
    const check = validateTopicInput(form.name, form.weightage, form.difficulty, form.confidence);
    if (!check.valid) {
      setTopicField(subjectId, { error: check.error });
      return;
    }
    if (!isRating(form.weightage) || !isRating(form.difficulty) || !isRating(form.confidence)) {
      setTopicField(subjectId, { error: 'Ratings must be integers between 1 and 5.' });
      return;
    }
    onAddTopic(subjectId, form.name.trim(), form.weightage, form.difficulty, form.confidence);
    setTopicForms((prev) => ({
      ...prev,
      [subjectId]: { name: '', weightage: 3, difficulty: 3, confidence: 3 },
    }));
  };

  const handleLogSubmit = (subjectId: string, topicId: string) => {
    const val = Number(logInputs[topicId] ?? '');
    const check = validateLogHours(val);
    if (!check.valid) {
      setLogErrors((prev) => ({ ...prev, [topicId]: check.error ?? 'Invalid hours.' }));
      return;
    }
    setLogErrors((prev) => {
      const next = { ...prev };
      delete next[topicId];
      return next;
    });
    setLogInputs((prev) => ({ ...prev, [topicId]: '' }));
    onLogHours(subjectId, topicId, val);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          Subjects, Topics &amp; Progress
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Rate each topic (1–5) for weightage, difficulty, and confidence. Log study hours or mark
          topics complete to regenerate your schedule automatically.
        </p>
      </div>

      {/* Add Subject Form */}
      <form
        onSubmit={handleCreateSubject}
        className="rounded-xl border border-slate-200 bg-white p-5"
      >
        <h3 className="text-sm font-bold text-slate-900">Add New Subject</h3>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="new-subject-name" className="block text-xs font-medium text-slate-600">
              Subject Name
            </label>
            <input
              id="new-subject-name"
              type="text"
              placeholder="e.g., Computer Networks"
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <div>
            <label htmlFor="new-subject-date" className="block text-xs font-medium text-slate-600">
              Exam Date
            </label>
            <input
              id="new-subject-date"
              type="date"
              min={today}
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>
        {subjectError && (
          <p className="mt-2 text-xs font-medium text-rose-700" role="alert">
            {subjectError}
          </p>
        )}
        <button
          type="submit"
          className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Add Subject</span>
        </button>
      </form>

      {/* Subjects List */}
      {subjects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
          No subjects added yet. Use the form above or click &ldquo;Load Demo Data&rdquo; in the
          sidebar.
        </div>
      ) : (
        <div className="space-y-6">
          {subjects.map((subject) => {
            const form = getTopicForm(subject.id);
            const daysLeft = Math.max(1, diffDaysISO(today, subject.examDate));

            return (
              <section
                key={subject.id}
                className="rounded-xl border border-slate-200 bg-white"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{subject.name}</h3>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono tabular-nums">
                        Exam {formatDisplayDate(subject.examDate)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {subject.topics.length} topic(s)
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteSubject(subject.id)}
                    aria-label={`Delete ${subject.name}`}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>

                {/* Topics */}
                {subject.topics.length === 0 ? (
                  <p className="px-5 py-4 text-xs italic text-slate-500">
                    No topics yet. Add topics below to include this subject in your study plan.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {subject.topics.map((topic) => {
                      const priority = calculateTopicPriority(topic, daysLeft).toFixed(1);
                      return (
                        <div
                          key={topic.id}
                          className={`px-5 py-3.5 transition-colors ${
                            topic.completed ? 'bg-slate-50/70' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                            <div className="flex items-start gap-3">
                              <button
                                type="button"
                                onClick={() => onToggleTopicDone(subject.id, topic.id)}
                                aria-label={
                                  topic.completed
                                    ? `Mark ${topic.name} incomplete`
                                    : `Mark ${topic.name} complete`
                                }
                                className="mt-0.5 text-slate-500 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-blue-600"
                              >
                                {topic.completed ? (
                                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                                ) : (
                                  <Circle className="h-5 w-5 text-slate-400" />
                                )}
                              </button>
                              <div>
                                <p
                                  className={`text-sm font-semibold ${
                                    topic.completed
                                      ? 'text-slate-500 line-through'
                                      : 'text-slate-900'
                                  }`}
                                >
                                  {topic.name}
                                </p>
                                <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-xs text-slate-500 tabular-nums">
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
                                    if (isRating(val)) {
                                      onUpdateConfidence(subject.id, topic.id, val);
                                    }
                                  }}
                                  className="rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs font-semibold tabular-nums"
                                >
                                  {[1, 2, 3, 4, 5].map((n) => (
                                    <option key={n} value={n}>
                                      {n}/5
                                    </option>
                                  ))}
                                </select>
                              </label>

                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  min={0.25}
                                  max={16}
                                  step={0.25}
                                  placeholder="+hrs"
                                  aria-label={`Log hours for ${topic.name}`}
                                  value={logInputs[topic.id] ?? ''}
                                  onChange={(e) =>
                                    setLogInputs((prev) => ({
                                      ...prev,
                                      [topic.id]: e.target.value,
                                    }))
                                  }
                                  className="w-20 rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs tabular-nums"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleLogSubmit(subject.id, topic.id)}
                                  className="inline-flex min-h-8 items-center gap-1 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                                >
                                  <Clock3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  <span>Log</span>
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => onDeleteTopic(subject.id, topic.id)}
                                aria-label={`Delete topic ${topic.name}`}
                                className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                          {logErrors[topic.id] && (
                            <p className="mt-1.5 text-xs font-medium text-rose-700" role="alert">
                              {logErrors[topic.id]}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Add Topic Form */}
                <form
                  onSubmit={(e) => handleCreateTopic(e, subject.id)}
                  className="border-t border-slate-200 bg-slate-50 px-5 py-4"
                >
                  <p className="text-xs font-semibold text-slate-700">Add Topic</p>
                  <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-6">
                    <input
                      type="text"
                      placeholder="Topic title"
                      aria-label={`Topic title for ${subject.name}`}
                      value={form.name}
                      onChange={(e) => setTopicField(subject.id, { name: e.target.value })}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 sm:col-span-2"
                    />
                    <label className="flex items-center justify-between gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs">
                      <span className="text-slate-600">Wt:</span>
                      <select
                        value={form.weightage}
                        onChange={(e) =>
                          setTopicField(subject.id, { weightage: Number(e.target.value) })
                        }
                        className="font-mono font-semibold"
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex items-center justify-between gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs">
                      <span className="text-slate-600">Diff:</span>
                      <select
                        value={form.difficulty}
                        onChange={(e) =>
                          setTopicField(subject.id, { difficulty: Number(e.target.value) })
                        }
                        className="font-mono font-semibold"
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex items-center justify-between gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs">
                      <span className="text-slate-600">Conf:</span>
                      <select
                        value={form.confidence}
                        onChange={(e) =>
                          setTopicField(subject.id, { confidence: Number(e.target.value) })
                        }
                        className="font-mono font-semibold"
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="submit"
                      className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      Add Topic
                    </button>
                  </div>
                  {form.error && (
                    <p className="mt-1.5 text-xs font-medium text-rose-700" role="alert">
                      {form.error}
                    </p>
                  )}
                </form>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
