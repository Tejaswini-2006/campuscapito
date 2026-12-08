import { useState } from 'react';
import { CheckCircle2, Cpu, Loader2, Sparkles, XCircle } from 'lucide-react';
import {
  generateStudyGuide,
  MAX_ASSISTANT_INPUT_LENGTH,
} from '../lib/assistant';
import type { StudyGuideResult } from '../lib/types';

export function AIAssistantView() {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guide, setGuide] = useState<StudyGuideResult | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    setSelectedAnswers({});

    try {
      const result = await generateStudyGuide(input);
      setGuide(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate study guide.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">AI Study Assistant</h2>
        <p className="mt-1 text-sm text-slate-600">
          Paste lecture notes or a topic to get a crisp summary, key takeaways, and 5 interactive
          practice MCQs with an automatic offline rule-based fallback.
        </p>
      </div>

      <form
        onSubmit={handleGenerate}
        className="rounded-xl border border-slate-200 bg-white p-5"
      >
        <div className="flex items-center justify-between">
          <label htmlFor="assistant-notes" className="text-sm font-semibold text-slate-800">
            Lecture Notes or Topic
          </label>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {input.length}/{MAX_ASSISTANT_INPUT_LENGTH} chars
          </span>
        </div>
        <textarea
          id="assistant-notes"
          rows={6}
          maxLength={MAX_ASSISTANT_INPUT_LENGTH}
          placeholder="Paste notes on Dynamic Programming, Deadlocks, Eigenvalues, etc..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
        />
        {error && (
          <p className="mt-2 text-xs font-medium text-rose-700" role="alert">
            {error}
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            Input is sanitized and capped at {MAX_ASSISTANT_INPUT_LENGTH} characters before
            processing.
          </p>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
            ) : (
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{loading ? 'Generating...' : 'Generate Study Guide'}</span>
          </button>
        </div>
      </form>

      {guide && (
        <div className="space-y-6">
          {guide.notice && (
            <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
              <Cpu className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{guide.notice}</span>
            </div>
          )}

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Summary &amp; Key Points</h3>
              <span className="text-xs font-semibold text-slate-500">
                Engine: {guide.source === 'gemini' ? 'Gemini AI' : 'Offline Rule-Based'}
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-700">{guide.summary}</p>

            <h4 className="mt-5 text-sm font-bold text-slate-900">Key Points</h4>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
              {guide.keyPoints.map((pt, idx) => (
                <li key={idx}>{pt}</li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-5 py-4">
              <h3 className="text-base font-bold text-slate-900">5 Practice MCQs</h3>
            </div>
            <div className="divide-y divide-slate-100">
              {guide.mcqs.map((mcq, qIdx) => {
                const chosen = selectedAnswers[qIdx];
                const answered = chosen !== undefined;
                return (
                  <div key={qIdx} className="p-5">
                    <p className="text-sm font-semibold text-slate-900">
                      Q{qIdx + 1}. {mcq.question}
                    </p>
                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {mcq.options.map((opt, oIdx) => {
                        const isCorrect = oIdx === mcq.correctIndex;
                        const isSelected = chosen === oIdx;
                        let cls = 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50';
                        if (answered) {
                          if (isCorrect) cls = 'border-emerald-600 bg-emerald-50 text-emerald-900';
                          else if (isSelected) cls = 'border-rose-600 bg-rose-50 text-rose-900';
                        }

                        return (
                          <button
                            key={oIdx}
                            type="button"
                            onClick={() =>
                              setSelectedAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                            }
                            className={`flex min-h-10 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${cls}`}
                          >
                            <span>{opt}</span>
                            {answered && isCorrect && (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                            )}
                            {answered && isSelected && !isCorrect && (
                              <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                    {answered && (
                      <p className="mt-2.5 text-xs text-slate-600">
                        <span className="font-semibold text-slate-800">Explanation:</span>{' '}
                        {mcq.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
