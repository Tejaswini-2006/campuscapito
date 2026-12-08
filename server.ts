import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MAX_INPUT_LENGTH = 4000;

function sanitizeText(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_INPUT_LENGTH);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/assistant', async (req, res) => {
    const rawText = typeof req.body?.text === 'string' ? req.body.text : '';
    const sanitized = sanitizeText(rawText);

    if (sanitized.length < 10) {
      res.status(400).json({
        error: 'Please provide at least 10 characters of lecture notes or a topic.',
        code: 'INVALID_INPUT',
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'Server Gemini API key is not configured.',
        code: 'NO_API_KEY',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Analyze these student notes or topic and produce a concise study guide:\n\n${sanitized}`,
        config: {
          systemInstruction:
            'You are a concise university study assistant. Return a 2-3 sentence summary, 4-5 clear bullet keyPoints, and exactly 5 multiple-choice questions with 4 options each, the 0-based correctIndex (0..3), and a brief explanation.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              keyPoints: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              mcqs: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                  },
                  required: ['question', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            required: ['summary', 'keyPoints', 'mcqs'],
          },
        },
      });

      const rawOutput = response.text;
      if (!rawOutput) {
        res.status(502).json({
          error: 'Gemini returned an empty response.',
          code: 'EMPTY_RESPONSE',
        });
        return;
      }

      const parsed = JSON.parse(rawOutput) as {
        summary?: string;
        keyPoints?: string[];
        mcqs?: Array<{
          question?: string;
          options?: string[];
          correctIndex?: number;
          explanation?: string;
        }>;
      };

      if (
        typeof parsed.summary !== 'string' ||
        !Array.isArray(parsed.keyPoints) ||
        !Array.isArray(parsed.mcqs) ||
        parsed.mcqs.length === 0
      ) {
        res.status(502).json({
          error: 'Gemini returned an unexpected payload shape.',
          code: 'INVALID_RESPONSE',
        });
        return;
      }

      res.json({
        summary: parsed.summary.trim(),
        keyPoints: parsed.keyPoints.slice(0, 6).map(String),
        mcqs: parsed.mcqs.slice(0, 5).map((item) => ({
          question: String(item.question ?? 'Practice question'),
          options:
            Array.isArray(item.options) && item.options.length === 4
              ? item.options.map(String)
              : ['Option A', 'Option B', 'Option C', 'Option D'],
          correctIndex:
            typeof item.correctIndex === 'number' &&
            item.correctIndex >= 0 &&
            item.correctIndex <= 3
              ? item.correctIndex
              : 0,
          explanation: String(item.explanation ?? 'Review the key points above.'),
        })),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gemini request failed';
      console.error('[assistant] Gemini error:', message);
      res.status(502).json({
        error: 'Unable to reach Gemini API right now.',
        code: 'UPSTREAM_ERROR',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*path}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`CampusPilot server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
