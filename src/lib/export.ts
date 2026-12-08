import {
  ICS_DEFAULT_START_MINUTES,
  ICS_MIN_EVENT_DURATION_MINUTES,
  ICS_SESSION_GAP_MINUTES,
} from '../constants';
import type { StudyPlanResult } from '../types';

const FORMULA_TRIGGER_RE = /^[ \t\r]*[=+\-@]|^[\t\r]/;

/**
 * Neutralizes spreadsheet formula injection by prefixing cells beginning with
 * `=`, `+`, `-`, `@`, `\t`, or `\r` with a single quote, then applying RFC 4180 CSV quoting.
 */
export function sanitizeCSVCell(value: string | number): string {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '0';
  }
  const safe = FORMULA_TRIGGER_RE.test(value) ? `'${value}` : value;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

/** Serializes a StudyPlanResult into an RFC 4180 CSV string with formula-injection defense. */
export function buildPlanCSV(plan: StudyPlanResult): string {
  const headers = ['Date', 'Subject', 'Topic', 'Type', 'Hours', 'Priority', 'Exam Date'];
  const rows: string[] = [headers.join(',')];

  for (const day of plan.days) {
    for (const slot of day.slots) {
      const label = slot.type === 'revision' ? `Revision (+${slot.revisionDayOffset}d)` : 'Study';
      rows.push(
        [
          sanitizeCSVCell(slot.date),
          sanitizeCSVCell(slot.subjectName),
          sanitizeCSVCell(slot.topicName),
          sanitizeCSVCell(label),
          sanitizeCSVCell(slot.hours),
          sanitizeCSVCell(slot.priority),
          sanitizeCSVCell(slot.examDate),
        ].join(',')
      );
    }
  }

  return rows.join('\n');
}

function toICSDateTime(dateISO: string, minutesFromMidnight: number): string {
  const compactDate = dateISO.replace(/-/g, '');
  const hh = String(Math.floor(minutesFromMidnight / 60)).padStart(2, '0');
  const mm = String(minutesFromMidnight % 60).padStart(2, '0');
  return `${compactDate}T${hh}${mm}00`;
}

/** Escapes special RFC 5545 iCalendar characters (`\`, `;`, `,`, and newlines). */
export function escapeICSText(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

/** Serializes a StudyPlanResult into an RFC 5545 `.ics` calendar string. */
export function buildPlanICS(plan: StudyPlanResult, stampDate = new Date()): string {
  const nowStamp = stampDate
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d+Z$/, 'Z');
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CampusPilot//Smart Study Planner//EN',
    'CALSCALE:GREGORIAN',
  ];

  for (const day of plan.days) {
    let cursorMinutes = ICS_DEFAULT_START_MINUTES;
    for (const slot of day.slots) {
      const durationMinutes = Math.max(ICS_MIN_EVENT_DURATION_MINUTES, Math.round(slot.hours * 60));
      const dtStart = toICSDateTime(slot.date, cursorMinutes);
      const dtEnd = toICSDateTime(slot.date, cursorMinutes + durationMinutes);
      cursorMinutes += durationMinutes + ICS_SESSION_GAP_MINUTES;

      const prefix = slot.type === 'revision' ? `[Rev +${slot.revisionDayOffset}d]` : '[Study]';

      lines.push(
        'BEGIN:VEVENT',
        `UID:${escapeICSText(slot.id)}@campuspilot.local`,
        `DTSTAMP:${nowStamp}`,
        `DTSTART:${dtStart}`,
        `DTEND:${dtEnd}`,
        `SUMMARY:${escapeICSText(`${prefix} ${slot.subjectName}: ${slot.topicName}`)}`,
        `DESCRIPTION:${escapeICSText(
          `Priority: ${slot.priority} | Exam Date: ${slot.examDate} | Planned: ${slot.hours}h`
        )}`,
        'END:VEVENT'
      );
    }
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

/** Triggers a browser download for a generated export file. */
export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
