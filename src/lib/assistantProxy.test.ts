import { describe, expect, it, vi } from 'vitest';

const generateContentMock = vi.fn();
const constructorCalls: unknown[] = [];

vi.mock('@google/genai', async () => {
  const actual = await vi.importActual<typeof import('@google/genai')>('@google/genai');
  class MockGoogleGenAI {
    models = {
      generateContent: generateContentMock,
    };
    constructor(opts: unknown) {
      constructorCalls.push(opts);
    }
  }
  return {
    ...actual,
    GoogleGenAI: MockGoogleGenAI,
  };
});

import { callGeminiStudyGuide } from './assistantProxy';

describe('callGeminiStudyGuide', () => {
  it('wraps notes in prompt-injection delimiters, passes User-Agent header, and parses fenced JSON', async () => {
    const validResponse = {
      summary: 'Page tables map virtual pages to physical memory frames safely.',
      keyPoints: ['TLB accelerates lookup', 'Page faults load missing pages'],
      mcqs: [
        {
          question: 'What stores recent virtual-to-physical translations?',
          options: ['TLB', 'ALU', 'DMA', 'UART'],
          correctIndex: 0,
          explanation: 'The Translation Lookaside Buffer caches recent translations.',
        },
      ],
    };

    generateContentMock.mockResolvedValueOnce({
      text: `\`\`\`json\n${JSON.stringify(validResponse)}\n\`\`\``,
    });

    const result = await callGeminiStudyGuide('Virtual memory and page tables', 'server-secret');
    expect(result).toEqual(validResponse);
    expect(constructorCalls[0]).toEqual({
      apiKey: 'server-secret',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    expect(generateContentMock).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'gemini-4-hydrogen',
        contents: expect.stringContaining('<student_study_material>'),
      })
    );
  });

  it('rejects empty responses and invalid model JSON schemas', async () => {
    generateContentMock.mockResolvedValueOnce({ text: '   ' });
    await expect(callGeminiStudyGuide('Notes about graphs', 'server-secret')).rejects.toThrow(
      'Empty model response'
    );

    generateContentMock.mockResolvedValueOnce({
      text: JSON.stringify({ summary: 'Too short', keyPoints: [], mcqs: [] }),
    });
    await expect(callGeminiStudyGuide('Notes about graphs', 'server-secret')).rejects.toThrow(
      'Invalid model response schema'
    );
  });
});
