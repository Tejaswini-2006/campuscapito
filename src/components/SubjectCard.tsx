import { Trash2 } from 'lucide-react';
import { diffDaysISO, formatDisplayDate } from '../lib/dateUtils';
import type { Rating, Subject } from '../types';
import { AddTopicForm } from './AddTopicForm';
import { TopicRow } from './TopicRow';

interface SubjectCardProps {
  readonly subject: Subject;
  readonly today: string;
  readonly onDeleteSubject: (subjectId: string) => void;
  readonly onAddTopic: (
    subjectId: string,
    name: string,
    weightage: Rating,
    difficulty: Rating,
    confidence: Rating
  ) => void;
  readonly onDeleteTopic: (subjectId: string, topicId: string) => void;
  readonly onToggleTopicDone: (subjectId: string, topicId: string) => void;
  readonly onUpdateConfidence: (subjectId: string, topicId: string, confidence: Rating) => void;
  readonly onLogHours: (subjectId: string, topicId: string, hours: number) => void;
}

/** Subject card listing its topics and inline topic creation form. */
export function SubjectCard({
  subject,
  today,
  onDeleteSubject,
  onAddTopic,
  onDeleteTopic,
  onToggleTopicDone,
  onUpdateConfidence,
  onLogHours,
}: SubjectCardProps) {
  const daysLeft = Math.max(1, diffDaysISO(today, subject.examDate));

  return (
    <section className="rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
        <div>
          <h3 className="text-lg font-bold text-slate-900">{subject.name}</h3>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span className="font-mono tabular-nums">
              Exam {formatDisplayDate(subject.examDate)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{subject.topics.length} topic(s)</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onDeleteSubject(subject.id)}
          aria-label={`Delete ${subject.name}`}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Remove</span>
        </button>
      </div>

      {subject.topics.length === 0 ? (
        <p className="px-5 py-4 text-xs italic text-slate-600">
          No topics yet. Add topics below to include this subject in your study plan.
        </p>
      ) : (
        <div className="divide-y divide-slate-100">
          {subject.topics.map((topic) => (
            <TopicRow
              key={topic.id}
              subjectId={subject.id}
              topic={topic}
              daysLeft={daysLeft}
              onToggleDone={onToggleTopicDone}
              onUpdateConfidence={onUpdateConfidence}
              onLogHours={onLogHours}
              onDeleteTopic={onDeleteTopic}
            />
          ))}
        </div>
      )}

      <AddTopicForm subjectId={subject.id} subjectName={subject.name} onAddTopic={onAddTopic} />
    </section>
  );
}
