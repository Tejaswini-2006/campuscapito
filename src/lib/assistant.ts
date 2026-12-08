import { MAX_ASSISTANT_INPUT_LENGTH, MIN_ASSISTANT_INPUT_LENGTH } from '../constants';
import type { MCQItem, StudyGuideResult } from '../types';
import { AssistantPayloadSchema } from './schemas';
import { sanitizePlainText } from './validation';

const STOP_WORDS = new Set([
  'about',
  'above',
  'after',
  'again',
  'against',
  'all',
  'also',
  'among',
  'and',
  'any',
  'are',
  'because',
  'been',
  'before',
  'being',
  'between',
  'both',
  'but',
  'can',
  'could',
  'did',
  'does',
  'doing',
  'during',
  'each',
  'few',
  'for',
  'from',
  'further',
  'had',
  'has',
  'have',
  'having',
  'here',
  'how',
  'into',
  'its',
  'itself',
  'just',
  'more',
  'most',
  'much',
  'must',
  'not',
  'now',
  'only',
  'other',
  'our',
  'out',
  'over',
  'own',
  'same',
  'should',
  'some',
  'such',
  'than',
  'that',
  'the',
  'their',
  'them',
  'then',
  'there',
  'these',
  'they',
  'this',
  'those',
  'through',
  'too',
  'under',
  'until',
  'very',
  'was',
  'were',
  'what',
  'when',
  'where',
  'which',
  'while',
  'who',
  'whom',
  'why',
  'will',
  'with',
  'would',
  'your',
]);

/** Escapes special RegExp metacharacters before building word-boundary matchers. */
function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Sanitizes and caps student notes or topic strings for safe assistant processing. */
export function sanitizeAssistantInput(raw: string): string {
  return sanitizePlainText(raw, MAX_ASSISTANT_INPUT_LENGTH);
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 20);
}

function extractTopKeywords(text: string, limit = 10): string[] {
  const freq = new Map<string, number>();
  const words = text.toLowerCase().match(/[a-z][a-z0-9-]{3,}/g) ?? [];

  for (const w of words) {
    if (STOP_WORDS.has(w)) continue;
    freq.set(w, (freq.get(w) ?? 0) + 1);
  }

  return Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .slice(0, limit)
    .map(([word]) => word);
}

/**
 * Deterministic rule-based offline study guide generator used when the Gemini
 * proxy is unavailable, unconfigured, or returns invalid output.
 */
export function generateOfflineStudyGuide(
  sanitizedText: string,
  notice?: string
): StudyGuideResult {
  const sentences = splitSentences(sanitizedText);
  const keywords = extractTopKeywords(sanitizedText, 12);

  const summary =
    sentences.length > 0
      ? sentences.slice(0, 3).join(' ')
      : `Core study focus: ${sanitizedText}. Break this topic into definitions, mechanisms, and worked examples for active recall.`;

  const keyPoints =
    sentences.length >= 3
      ? sentences.slice(0, 5).map((s) => (s.length > 150 ? `${s.slice(0, 147)}...` : s))
      : keywords.length > 0
        ? keywords
            .slice(0, 5)
            .map((kw) => `Review the definition, role, and edge cases of "${kw}".`)
        : ['Review the core definitions, examples, and edge cases in your notes.'];

  const fallbackTerms = [
    'complexity',
    'invariant',
    'throughput',
    'equilibrium',
    'optimization',
    'abstraction',
    'convergence',
    'recursion',
  ];
  const pool = Array.from(new Set([...keywords, ...fallbackTerms]));

  const mcqs: MCQItem[] = [];
  for (let i = 0; i < 5; i += 1) {
    const targetTerm = pool[i % pool.length];
    const termRegex = new RegExp(`\\b${escapeRegExp(targetTerm)}\\b`, 'i');
    const matchingSentence = sentences.find((s) => termRegex.test(s));

    const distractors = pool.filter((term) => term !== targetTerm).slice(i % 3, (i % 3) + 3);
    while (distractors.length < 3) {
      const candidate = fallbackTerms[(i + distractors.length) % fallbackTerms.length];
      if (candidate !== targetTerm && !distractors.includes(candidate)) {
        distractors.push(candidate);
      } else {
        distractors.push(`concept-${distractors.length + 1}`);
      }
    }

    const correctIndex = i % 4;
    const options = [...distractors];
    options.splice(correctIndex, 0, targetTerm);

    const question = matchingSentence
      ? `Fill in the key term from your notes: "${matchingSentence.replace(termRegex, '______')}"`
      : `Which core concept from your study notes best connects to "${
          keywords[0] ?? 'this topic'
        }" (Focus #${i + 1})?`;

    mcqs.push({
      question,
      options,
      correctIndex,
      explanation: matchingSentence
        ? `In the provided notes, "${targetTerm}" completes this concept accurately.`
        : `"${targetTerm}" is one of the high-frequency concepts identified in your input.`,
    });
  }

  return {
    summary,
    keyPoints,
    mcqs,
    source: 'offline',
    notice,
  };
}

/**
 * Generates a study guide by calling the server-side `/api/assistant` endpoint and
 * validating the response with Zod, falling back to `generateOfflineStudyGuide` on any failure.
 */
export async function generateStudyGuide(rawInput: string): Promise<StudyGuideResult> {
  const sanitized = sanitizeAssistantInput(rawInput);
  if (sanitized.length < MIN_ASSISTANT_INPUT_LENGTH) {
    throw new Error(
      `Please enter at least ${MIN_ASSISTANT_INPUT_LENGTH} characters of notes or a topic name.`
    );
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller ? setTimeout(() => controller.abort(), 15_000) : null;

  try {
    const response = await fetch('/api/assistant', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text: sanitized }),
      ...(controller ? { signal: controller.signal } : {}),
    });

    if (!response.ok) {
      let reason = `Assistant service unavailable (HTTP ${response.status})`;
      try {
        const errBody: unknown = await response.json();
        if (
          typeof errBody === 'object' &&
          errBody !== null &&
          'error' in errBody &&
          typeof (errBody as { error: unknown }).error === 'string'
        ) {
          reason = (errBody as { error: string }).error;
        }
      } catch {
        // Ignore non-JSON error payloads cleanly
      }
      return generateOfflineStudyGuide(
        sanitized,
        `${reason} Switched to the offline rule-based study engine.`
      );
    }

    const rawJson: unknown = await response.json();
    const validated = AssistantPayloadSchema.safeParse(rawJson);
    if (!validated.success) {
      return generateOfflineStudyGuide(
        sanitized,
        'Unexpected assistant response shape — switched to the offline rule-based study engine.'
      );
    }

    return {
      summary: validated.data.summary,
      keyPoints: validated.data.keyPoints,
      mcqs: validated.data.mcqs,
      source: 'gemini',
    };
  } catch {
    return generateOfflineStudyGuide(
      sanitized,
      'Network unavailable — switched to the offline rule-based study engine.'
    );
  } finally {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }
  }
}
