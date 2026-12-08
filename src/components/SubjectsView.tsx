import type { Rating, Subject } from '../types';
import { AddSubjectForm } from './AddSubjectForm';
import { SubjectCard } from './SubjectCard';

interface SubjectsViewProps {
  readonly subjects: readonly Subject[];
  readonly today: string;
  readonly onAddSubject: (name: string, examDate: string) => void;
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

/** Subject management and progress tracking view. */
export function SubjectsView({
  subjects,
  today,
  onAddSubject,
  onDeleteSubject,
  onAddTopic,
  onDeleteTopic,
  onToggleTopicDone,
  onUpdateConfidence,
  onLogHours,
}: SubjectsViewProps) {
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

      <AddSubjectForm today={today} onAddSubject={onAddSubject} />

      {subjects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
          No subjects added yet. Use the form above or click &ldquo;Load Demo Data&rdquo; in the
          sidebar.
        </div>
      ) : (
        <div className="space-y-6">
          {subjects.map((subject) => (
            <SubjectCard
              key={subject.id}
              subject={subject}
              today={today}
              onDeleteSubject={onDeleteSubject}
              onAddTopic={onAddTopic}
              onDeleteTopic={onDeleteTopic}
              onToggleTopicDone={onToggleTopicDone}
              onUpdateConfidence={onUpdateConfidence}
              onLogHours={onLogHours}
            />
          ))}
        </div>
      )}
    </div>
  );
}
