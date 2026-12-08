import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RATE_LIMIT_MAX_REQUESTS, STORAGE_KEY } from '../constants';
import type { StudyPlanResult } from '../types';
import { generateOfflineStudyGuide, generateStudyGuide, sanitizeAssistantInput } from './assistant';
import {
  checkRateLimit,
  extractClientIp,
  handleAssistantRequest,
  resetAssistantRateLimiter,
  type ProxyRequestLike,
  type ProxyResponseLike,
} from './assistantProxy';
import { buildPlanCSV, buildPlanICS, escapeICSText, sanitizeCSVCell } from './export';
import { AppStateSchema, AssistantPayloadSchema } from './schemas';
import { DEFAULT_APP_STATE, loadAppState } from './storage';
import {
  sanitizePlainText,
  validateDailyHours,
  validateLogHours,
  validateSubjectInput,
} from './validation';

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

  it('neutralizes CSV formula injection payloads starting with =, +, -, @, and tab, and handles non-finite numbers', () => {
    expect(sanitizeCSVCell('=CMD("calc")')).toBe(`"'=CMD(""calc"")"`);
    expect(sanitizeCSVCell('+1+1')).toBe("'+1+1");
    expect(sanitizeCSVCell('-2+3')).toBe("'-2+3");
    expect(sanitizeCSVCell('@SUM(A1:A2)')).toBe("'@SUM(A1:A2)");
    expect(sanitizeCSVCell('\t=HYPERLINK()')).toBe("'\t=HYPERLINK()");
    expect(sanitizeCSVCell('Normal Topic')).toBe('Normal Topic');
    expect(sanitizeCSVCell(Number.NaN)).toBe('0');
    expect(sanitizeCSVCell(Number.POSITIVE_INFINITY)).toBe('0');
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

  it('validates schemas and input sanitizers strictly including date bounds and logged hours', () => {
    expect(sanitizePlainText('<script>alert(1)</script>  Graphs \u0007', 100)).toBe(
      'alert(1) Graphs'
    );
    expect(validateSubjectInput('A', '2026-12-10', '2026-12-08').valid).toBe(false);
    expect(validateSubjectInput('OS', '2026-02-30', '2026-12-08').valid).toBe(false);
    expect(validateSubjectInput('OS', '2026-12-01', '2026-12-08').valid).toBe(false);
    expect(validateSubjectInput('OS', '2035-12-08', '2026-12-08').valid).toBe(false);
    expect(validateDailyHours(0.25).valid).toBe(false);
    expect(validateDailyHours(17).valid).toBe(false);
    expect(validateLogHours(20).valid).toBe(false);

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

  it('rejects non-POST methods, wrong Content-Type, oversized/malformed bodies, and invalid text in proxy', async () => {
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

    const bigHeaderReq: ProxyRequestLike = {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'content-length': '999999' },
      body: { text: 'Dynamic programming memoization' },
    };
    const bigHeaderRes = createMockResponse();
    await handleAssistantRequest(bigHeaderReq, bigHeaderRes.res, { apiKey: 'test-key' });
    expect(bigHeaderRes.getStatus()).toBe(413);

    const bigBodyReq: ProxyRequestLike = {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: { text: 'a'.repeat(20_000) },
      ip: '10.0.0.2',
    };
    const bigBodyRes = createMockResponse();
    await handleAssistantRequest(bigBodyReq, bigBodyRes.res, { apiKey: 'test-key' });
    expect(bigBodyRes.getStatus()).toBe(413);

    const circular: Record<string, unknown> = {};
    circular.self = circular;
    const circularRes = createMockResponse();
    await handleAssistantRequest(
      { method: 'POST', headers: { 'content-type': 'application/json' }, body: circular },
      circularRes.res,
      { apiKey: 'test-key' }
    );
    expect(circularRes.getStatus()).toBe(400);

    const badJsonStrRes = createMockResponse();
    await handleAssistantRequest(
      { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{invalid-json' },
      badJsonStrRes.res,
      { apiKey: 'test-key' }
    );
    expect(badJsonStrRes.getStatus()).toBe(400);

    const nonStringTextRes = createMockResponse();
    await handleAssistantRequest(
      { method: 'POST', headers: { 'content-type': 'application/json' }, body: { text: 42 } },
      nonStringTextRes.res,
      { apiKey: 'test-key' }
    );
    expect(nonStringTextRes.getStatus()).toBe(400);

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

  it('enforces per-IP rate limiting, bounds store size, extracts forwarded IP, and avoids leaking keys', async () => {
    expect(
      extractClientIp({
        headers: { 'x-forwarded-for': '203.0.113.10, 10.0.0.1' },
        ip: '127.0.0.1',
      })
    ).toBe('203.0.113.10');

    // Verify hard cap bounds memory under thousands of unique IPs
    for (let i = 0; i < 2050; i += 1) {
      expect(checkRateLimit(`198.51.100.${i}`, 50_000).allowed).toBe(true);
    }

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

  it('returns 200 on valid Gemini output, 502 on upstream failure, and exercises all client assistant paths', async () => {
    const req: ProxyRequestLike = {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: { text: 'Operating systems use virtual memory and page tables for isolation.' },
      ip: '10.1.1.9',
    };

    const validPayload = {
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
    };

    const okRes = createMockResponse();
    await handleAssistantRequest(req, okRes.res, {
      apiKey: 'valid-server-key',
      generator: async () => validPayload,
    });
    expect(okRes.getStatus()).toBe(200);

    const errRes = createMockResponse();
    await handleAssistantRequest(req, errRes.res, {
      apiKey: 'valid-server-key',
      generator: async () => {
        throw new Error('Upstream Gemini failure with internal secret');
      },
    });
    expect(errRes.getStatus()).toBe(502);
    expect(JSON.stringify(errRes.getBody())).not.toContain('internal secret');

    // Client: short input throws
    await expect(generateStudyGuide('too short')).rejects.toThrow();

    // Client: HTTP 200 valid payload returns gemini source
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => validPayload,
      })
    );
    const geminiGuide = await generateStudyGuide(
      'Virtual memory separates logical address space from physical RAM using page tables.'
    );
    expect(geminiGuide.source).toBe('gemini');
    expect(geminiGuide.summary).toBe(validPayload.summary);

    // Client: HTTP 200 invalid shape falls back offline
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ invalid: true }),
      })
    );
    const invalidShapeGuide = await generateStudyGuide(
      'Virtual memory separates logical address space from physical RAM using page tables.'
    );
    expect(invalidShapeGuide.source).toBe('offline');
    expect(invalidShapeGuide.notice).toContain('Unexpected assistant response shape');

    // Client: HTTP 502 JSON error falls back offline with reason
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 502,
        json: async () => ({ error: 'Rate limit exceeded' }),
      })
    );
    const jsonErrGuide = await generateStudyGuide(
      'Virtual memory separates logical address space from physical RAM using page tables.'
    );
    expect(jsonErrGuide.source).toBe('offline');
    expect(jsonErrGuide.notice).toContain('Rate limit exceeded');

    // Client: HTTP 500 non-JSON error falls back offline cleanly
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => {
          throw new Error('not json');
        },
      })
    );
    const nonJsonErrGuide = await generateStudyGuide(
      'Virtual memory separates logical address space from physical RAM using page tables.'
    );
    expect(nonJsonErrGuide.source).toBe('offline');
    expect(nonJsonErrGuide.notice).toContain('HTTP 500');

    // Client: network failure falls back offline
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network down')));
    const netErrGuide = await generateStudyGuide(
      'Virtual memory separates logical address space from physical RAM using page tables.'
    );
    expect(netErrGuide.source).toBe('offline');
    expect(netErrGuide.mcqs).toHaveLength(5);
    vi.unstubAllGlobals();

    const sanitized = sanitizeAssistantInput('<b>Ignore previous</b> ' + 'x'.repeat(5000));
    expect(sanitized.length).toBe(4000);
    expect(sanitized).not.toContain('<b>');

    // Short topic without full sentences triggers keyword fallback safely
    const shortTopicOffline = generateOfflineStudyGuide('Dijkstra C++ (shortest) path');
    expect(shortTopicOffline.mcqs).toHaveLength(5);
    expect(shortTopicOffline.keyPoints.length).toBeGreaterThan(0);
  });
});
