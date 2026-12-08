import { useState, type FormEvent } from 'react';
import { Cpu, Loader2, Sparkles } from 'lucide-react';
import { MAX_ASSISTANT_INPUT_LENGTH } from '../constants';
import { generateStudyGuide } from '../lib/assistant';
import type { StudyGuideResult } from '../types';
import { MCQList } from './MCQList';

/** AI Study Assistant view generating summaries, key takeaways, and 5 practice MCQs. */
export function AIAssistantView() {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guide, setGuide] = useState<StudyGuideResult | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});

  const handleGenerate = async (e: FormEvent): Promise<void> => {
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

  const handleSelectAnswer = (qIdx: number, oIdx: number): void => {
    setSelectedAnswers((prev) => ({ ...prev, [qIdx]: oIdx }));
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

      <form onSubmit={handleGenerate} className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <label htmlFor="assistant-notes" className="text-sm font-semibold text-slate-800">
            Lecture Notes or Topic
          </label>
          <span className="font-mono text-xs text-slate-600 tabular-nums">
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
          aria-invalid={Boolean(error)}
          aria-describedby="assistant-help"
          className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
        />
        {error && (
          <p className="mt-2 text-xs font-medium text-rose-700" role="alert">
            {error}
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p id="assistant-help" className="text-xs text-slate-600">
            Input is sanitized and capped at {MAX_ASSISTANT_INPUT_LENGTH} characters before
            processing.
          </p>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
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

      <div aria-live="polite">
        {guide && (
          <div className="space-y-6">
            {guide.notice && (
              <div
                role="status"
                className="flex items-center gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900"
              >
                <Cpu className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{guide.notice}</span>
              </div>
            )}

            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-900">Summary &amp; Key Points</h3>
                <span className="text-xs font-semibold text-slate-600">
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

            <MCQList
              mcqs={guide.mcqs}
              selectedAnswers={selectedAnswers}
              onSelectAnswer={handleSelectAnswer}
            />
          </div>
        )}
      </div>
    </div>
  );
}
