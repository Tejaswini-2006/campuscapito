import type { MCQItem, StudyGuideResult } from './types';

export const MAX_ASSISTANT_INPUT_LENGTH = 4000;

const STOP_WORDS = new Set([
  'about', 'above', 'after', 'again', 'against', 'all', 'also', 'among', 'and',
  'any', 'are', 'because', 'been', 'before', 'being', 'between', 'both', 'but',
  'can', 'could', 'did', 'does', 'doing', 'during', 'each', 'few', 'for', 'from',
  'further', 'had', 'has', 'have', 'having', 'here', 'how', 'into', 'its', 'itself',
  'just', 'more', 'most', 'much', 'must', 'not', 'now', 'only', 'other', 'our',
  'out', 'over', 'own', 'same', 'should', 'some', 'such', 'than', 'that', 'the',
  'their', 'them', 'then', 'there', 'these', 'they', 'this', 'those', 'through',
  'too', 'under', 'until', 'very', 'was', 'were', 'what', 'when', 'where', 'which',
  'while', 'who', 'whom', 'why', 'will', 'with', 'would', 'your',
]);

export function sanitizeAssistantInput(raw: string): string {
  const stripped = raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return stripped.slice(0, MAX_ASSISTANT_INPUT_LENGTH);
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

export function generateOfflineStudyGuide(sanitizedText: string, notice?: string): StudyGuideResult {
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
        ? keywords.slice(0, 5).map((kw) => `Review the definition, role, and edge cases of "${kw}".`)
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
    const matchingSentence = sentences.find((s) =>
      new RegExp(`\\b${targetTerm}\\b`, 'i').test(s)
    );

    const distractors = pool
      .filter((term) => term !== targetTerm)
      .slice(i % 3, (i % 3) + 3);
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
      ? `Fill in the key term from your notes: "${matchingSentence.replace(
          new RegExp(`\\b${targetTerm}\\b`, 'i'),
          '______'
        )}"`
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

export async function generateStudyGuide(rawInput: string): Promise<StudyGuideResult> {
  const sanitized = sanitizeAssistantInput(rawInput);
  if (sanitized.length < 10) {
    throw new Error('Please enter at least 10 characters of notes or a topic name.');
  }

  try {
    const response = await fetch('/api/assistant', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text: sanitized }),
    });

    if (!response.ok) {
      let reason = `Service returned HTTP ${response.status}`;
      try {
        const errBody = (await response.json()) as { error?: string };
        if (errBody.error) reason = errBody.error;
      } catch {
        // ignore JSON parse error on error response
      }
      return generateOfflineStudyGuide(
        sanitized,
        `${reason} Switched to the offline rule-based study engine.`
      );
    }

    const parsed = (await response.json()) as Partial<StudyGuideResult>;
    if (
      typeof parsed.summary !== 'string' ||
      !Array.isArray(parsed.keyPoints) ||
      !Array.isArray(parsed.mcqs) ||
      parsed.mcqs.length === 0
    ) {
      return generateOfflineStudyGuide(
        sanitized,
        'Unexpected assistant response — switched to the offline rule-based study engine.'
      );
    }

    return {
      summary: parsed.summary,
      keyPoints: parsed.keyPoints,
      mcqs: parsed.mcqs,
      source: 'gemini',
    };
  } catch {
    return generateOfflineStudyGuide(
      sanitized,
      'Network unavailable — switched to the offline rule-based study engine.'
    );
  }
}
