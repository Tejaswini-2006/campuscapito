import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { validateSubjectInput } from '../lib/validation';

interface AddSubjectFormProps {
  readonly today: string;
  readonly onAddSubject: (name: string, examDate: string) => void;
}

/** Form for adding a new exam subject with validated title and non-past exam date. */
export function AddSubjectForm({ today, onAddSubject }: AddSubjectFormProps) {
  const [subjectName, setSubjectName] = useState('');
  const [examDate, setExamDate] = useState('');
  const [subjectError, setSubjectError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent): void => {
    e.preventDefault();
    const check = validateSubjectInput(subjectName, examDate, today);
    if (!check.valid) {
      setSubjectError(check.error);
      return;
    }
    setSubjectError(null);
    onAddSubject(subjectName, examDate);
    setSubjectName('');
    setExamDate('');
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 bg-white p-5">
      <h3 className="text-sm font-bold text-slate-900">Add New Subject</h3>
      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label htmlFor="new-subject-name" className="block text-xs font-medium text-slate-700">
            Subject Name
          </label>
          <input
            id="new-subject-name"
            type="text"
            placeholder="e.g., Computer Networks"
            value={subjectName}
            onChange={(e) => setSubjectName(e.target.value)}
            aria-invalid={Boolean(subjectError)}
            aria-describedby={subjectError ? 'new-subject-error' : undefined}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>
        <div>
          <label htmlFor="new-subject-date" className="block text-xs font-medium text-slate-700">
            Exam Date
          </label>
          <input
            id="new-subject-date"
            type="date"
            min={today}
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
            aria-invalid={Boolean(subjectError)}
            aria-describedby={subjectError ? 'new-subject-error' : undefined}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>
      </div>
      {subjectError && (
        <p id="new-subject-error" className="mt-2 text-xs font-medium text-rose-700" role="alert">
          {subjectError}
        </p>
      )}
      <button
        type="submit"
        className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Add Subject</span>
      </button>
    </form>
  );
}
