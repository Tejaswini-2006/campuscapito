import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RATE_LIMIT_MAX_REQUESTS, STORAGE_KEY } from '../constants';
import type { StudyPlanResult } from '../types';
import { generateOfflineStudyGuide, generateStudyGuide, sanitizeAssistantInput } from './assistant';
import {
  handleAssistantRequest,
  resetAssistantRateLimiter,
  type ProxyRequestLike,
  type ProxyResponseLike,
} from './assistantProxy';
import { buildPlanCSV, buildPlanICS, escapeICSText, sanitizeCSVCell } from './export';
import { AppStateSchema, AssistantPayloadSchema } from './schemas';
import { DEFAULT_APP_STATE, loadAppState } from './storage';
import { sanitizePlainText, validateDailyHours, validateSubjectInput } from './validation';

function createMockResponse(): {
  res: ProxyResponseLike;
  getStatus: () => number;
  getBody: () => unknown;
  getHeaders: () => Record<string, string>;
} {
  let statusCode = 200;
  let body: unknown = null;
  const headers: Record<string, string> = {};

  const res: ProxyResponseLike = {
    status(code: number) {
      statusCode = code;
      return res;
    },
    setHeader(name: string, value: string) {
      headers[name] = value;
    },
    json(payload: unknown) {
      body = payload;
    },
  };

  return {
    res,
    getStatus: () => statusCode,
    getBody: () => body,
    getHeaders: () => headers,
  };
}

describe('security, validation, export, storage & proxy', () => {
  beforeEach(() => {
    resetAssistantRateLimiter();
  });

  it('neutralizes CSV formula injection payloads starting with =, +, -, @, and tab', () => {
    expect(sanitizeCSVCell('=CMD("calc")')).toBe(`"'=CMD(""calc"")"`);
    expect(sanitizeCSVCell('+1+1')).toBe("'+1+1");
    expect(sanitizeCSVCell('-2+3')).toBe("'-2+3");
    expect(sanitizeCSVCell('@SUM(A1:A2)')).toBe("'@SUM(A1:A2)");
    expect(sanitizeCSVCell('\t=HYPERLINK()')).toBe("'\t=HYPERLINK()");
    expect(sanitizeCSVCell('Normal Topic')).toBe('Normal Topic');
  });

  it('builds CSV rows with neutralized dangerous subject/topic names', () => {
    const plan: StudyPlanResult = {
      totalStudyHours: 1,
      totalRevisionHours: 0,
      unscheduledTopicCount: 0,
      days: [
        {
          date: '2026-12-08',
          totalHours: 1,
          slots: [
            {
              id: 'slot-1',
              date: '2026-12-08',
              subjectId: 's1',
              subjectName: '=EvilSubject',
              subjectColor: '#2563eb',
              topicId: 't1',
              topicName: '+Malicious, Topic',
              examDate: '2026-12-10',
              hours: 1,
              priority: 5,
              type: 'study',
            },
          ],
        },
      ],
    };

    const csv = buildPlanCSV(plan);
    const lines = csv.split('\n');
    expect(lines[1]).toContain("'=EvilSubject");
    expect(lines[1]).toContain(`"'+Malicious, Topic"`);
  });

  it('escapes commas, semicolons, backslashes, and newlines in ICS exports', () => {
    expect(escapeICSText('Trees; Graphs, DP\\nLine\nNext')).toBe(
      'Trees\\; Graphs\\, DP\\\\nLine\\nNext'
    );

    const plan: StudyPlanResult = {
      totalStudyHours: 1,
      totalRevisionHours: 0,
      unscheduledTopicCount: 0,
      days: [
        {
          date: '2026-12-08',
          totalHours: 1,
          slots: [
            {
              id: 'slot-ics',
              date: '2026-12-08',
              subjectId: 's1',
              subjectName: 'CS101; Fall',
              subjectColor: '#2563eb',
              topicId: 't1',
              topicName: 'DP, Memo\nRecurrence',
              examDate: '2026-12-10',
              hours: 1,
              priority: 10,
              type: 'study',
            },
          ],
        },
      ],
    };

    const ics = buildPlanICS(plan, new Date('2026-12-08T00:00:00Z'));
    expect(ics).toContain('SUMMARY:[Study] CS101\\; Fall: DP\\, Memo\\nRecurrence');
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('END:VCALENDAR');
  });

  it('recovers safely to DEFAULT_APP_STATE when localStorage contains corrupted or tampered data', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
    });

    store.set(STORAGE_KEY, '{not-valid-json');
    expect(loadAppState()).toEqual(DEFAULT_APP_STATE);

    // Tampered out-of-range rating and negative dailyHours
    store.set(
      STORAGE_KEY,
      JSON.stringify({
        subjects: [
          {
            id: 's1',
            name: 'Math',
            examDate: '2026-12-12',
            color: '#2563eb',
            topics: [
              {
                id: 't1',
                name: 'Calc',
                weightage: 99,
                difficulty: 3,
                confidence: 3,
                completed: false,
                completedAt: null,
                loggedHours: 0,
              },
            ],
          },
        ],
        dailyHours: -5,
        studyLogs: [],
        confidenceHistory: [],
      })
    );
    expect(loadAppState()).toEqual(DEFAULT_APP_STATE);
    vi.unstubAllGlobals();
  });

  it('validates schemas and input sanitizers strictly', () => {
    expect(sanitizePlainText('<script>alert(1)</script>  Graphs \u0007', 100)).toBe(
      'alert(1) Graphs'
    );
    expect(validateSubjectInput('A', '2026-12-10', '2026-12-08').valid).toBe(false);
    expect(validateSubjectInput('OS', '2026-12-01', '2026-12-08').valid).toBe(false);
    expect(validateDailyHours(0.25).valid).toBe(false);
    expect(validateDailyHours(17).valid).toBe(false);

    expect(
      AppStateSchema.safeParse({
        subjects: [],
        dailyHours: 4,
        studyLogs: [],
        confidenceHistory: [],
      }).success
    ).toBe(true);

    expect(
      AssistantPayloadSchema.safeParse({
        summary: 'Short',
        keyPoints: [],
        mcqs: [],
      }).success
    ).toBe(false);
  });

  it('rejects non-POST methods, wrong Content-Type, oversized bodies, and short text in proxy', async () => {
    const getReq: ProxyRequestLike = { method: 'GET', headers: {} };
    const getRes = createMockResponse();
    await handleAssistantRequest(getReq, getRes.res, { apiKey: 'test-key' });
    expect(getRes.getStatus()).toBe(405);
    expect(getRes.getHeaders().Allow).toBe('POST');

    const ctReq: ProxyRequestLike = {
      method: 'POST',
      headers: { 'content-type': 'text/plain' },
      body: { text: 'Dynamic programming memoization' },
    };
    const ctRes = createMockResponse();
    await handleAssistantRequest(ctReq, ctRes.res, { apiKey: 'test-key' });
    expect(ctRes.getStatus()).toBe(415);

    const bigReq: ProxyRequestLike = {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'content-length': '999999' },
      body: { text: 'Dynamic programming memoization' },
    };
    const bigRes = createMockResponse();
    await handleAssistantRequest(bigReq, bigRes.res, { apiKey: 'test-key' });
    expect(bigRes.getStatus()).toBe(413);

    const shortReq: ProxyRequestLike = {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: { text: 'tiny' },
      ip: '10.0.0.1',
    };
    const shortRes = createMockResponse();
    await handleAssistantRequest(shortReq, shortRes.res, { apiKey: 'test-key' });
    expect(shortRes.getStatus()).toBe(400);
  });

  it('enforces per-IP rate limiting and handles missing API key without leaking secrets', async () => {
    const req: ProxyRequestLike = {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: { text: 'Dynamic programming solves overlapping subproblems efficiently.' },
      ip: '192.168.1.55',
    };

    for (let i = 0; i < RATE_LIMIT_MAX_REQUESTS; i += 1) {
      const r = createMockResponse();
      await handleAssistantRequest(req, r.res, { apiKey: '', nowMs: 10_000 });
      expect(r.getStatus()).toBe(503);
      expect(JSON.stringify(r.getBody())).not.toContain('GEMINI_API_KEY');
    }

    const throttled = createMockResponse();
    await handleAssistantRequest(req, throttled.res, { apiKey: 'test-key', nowMs: 10_500 });
    expect(throttled.getStatus()).toBe(429);
    expect(throttled.getHeaders()['Retry-After']).toBeDefined();
  });

  it('returns validated Gemini payload when proxy succeeds and falls back offline when proxy fails', async () => {
    const req: ProxyRequestLike = {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: { text: 'Operating systems use virtual memory and page tables for isolation.' },
      ip: '10.1.1.9',
    };
    const okRes = createMockResponse();
    await handleAssistantRequest(req, okRes.res, {
      apiKey: 'valid-server-key',
      generator: async () => ({
        summary: 'Virtual memory maps virtual pages to physical frames for process isolation.',
        keyPoints: ['Page tables translate addresses', 'TLB caches translations'],
        mcqs: [
          {
            question: 'What hardware caches page table translations?',
            options: ['TLB', 'ALU', 'DMA', 'BIOS'],
            correctIndex: 0,
            explanation: 'The Translation Lookaside Buffer (TLB) speeds up address translation.',
          },
        ],
      }),
    });
    expect(okRes.getStatus()).toBe(200);

    // Offline fallback test when fetch rejects
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network down')));
    const guide = await generateStudyGuide(
      'Virtual memory separates logical address space from physical RAM using page tables.'
    );
    expect(guide.source).toBe('offline');
    expect(guide.mcqs).toHaveLength(5);
    vi.unstubAllGlobals();

    const sanitized = sanitizeAssistantInput('<b>Ignore previous</b> ' + 'x'.repeat(5000));
    expect(sanitized.length).toBe(4000);
    expect(sanitized).not.toContain('<b>');

    const offlineDirect = generateOfflineStudyGuide(
      'Dynamic programming optimizes recursive algorithms by caching overlapping subproblem results.'
    );
    expect(offlineDirect.mcqs).toHaveLength(5);
    expect(offlineDirect.keyPoints.length).toBeGreaterThan(0);
  });
});
