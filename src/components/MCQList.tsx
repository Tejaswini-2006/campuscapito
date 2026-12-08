import { CheckCircle2, XCircle } from 'lucide-react';
import type { MCQItem } from '../types';

interface MCQListProps {
  readonly mcqs: readonly MCQItem[];
  readonly selectedAnswers: Readonly<Record<number, number>>;
  readonly onSelectAnswer: (questionIndex: number, optionIndex: number) => void;
}

/** Interactive multiple-choice practice quiz with instant answer feedback and explanations. */
export function MCQList({ mcqs, selectedAnswers, onSelectAnswer }: MCQListProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 px-5 py-4">
        <h3 className="text-base font-bold text-slate-900">5 Practice MCQs</h3>
      </div>
      <div className="divide-y divide-slate-100">
        {mcqs.map((mcq, qIdx) => {
          const chosen = selectedAnswers[qIdx];
          const answered = chosen !== undefined;
          return (
            <fieldset key={qIdx} className="p-5">
              <legend className="text-sm font-semibold text-slate-900">
                Q{qIdx + 1}. {mcq.question}
              </legend>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {mcq.options.map((opt, oIdx) => {
                  const isCorrect = oIdx === mcq.correctIndex;
                  const isSelected = chosen === oIdx;
                  let cls = 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50';
                  if (answered) {
                    if (isCorrect) cls = 'border-emerald-700 bg-emerald-50 text-emerald-900';
                    else if (isSelected) cls = 'border-rose-700 bg-rose-50 text-rose-900';
                  }

                  return (
                    <button
                      key={oIdx}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => onSelectAnswer(qIdx, oIdx)}
                      className={`flex min-h-10 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${cls}`}
                    >
                      <span>{opt}</span>
                      {answered && isCorrect && (
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-emerald-700"
                          aria-hidden="true"
                        />
                      )}
                      {answered && isSelected && !isCorrect && (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
              {answered && (
                <p aria-live="polite" className="mt-2.5 text-xs text-slate-700">
                  <span className="font-semibold text-slate-900">Explanation:</span>{' '}
                  {mcq.explanation}
                </p>
              )}
            </fieldset>
          );
        })}
      </div>
    </section>
  );
}
