import type { StudyPlanResult } from './types';

function escapeCSV(value: string | number): string {
  const str = String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildPlanCSV(plan: StudyPlanResult): string {
  const headers = ['Date', 'Subject', 'Topic', 'Type', 'Hours', 'Priority', 'Exam Date'];
  const rows: string[] = [headers.join(',')];

  for (const day of plan.days) {
    for (const slot of day.slots) {
      const label =
        slot.type === 'revision' && slot.revisionDayOffset
          ? `Revision (+${slot.revisionDayOffset}d)`
          : 'Study';
      rows.push(
        [
          escapeCSV(slot.date),
          escapeCSV(slot.subjectName),
          escapeCSV(slot.topicName),
          escapeCSV(label),
          escapeCSV(slot.hours),
          escapeCSV(slot.priority),
          escapeCSV(slot.examDate),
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

function escapeICS(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

export function buildPlanICS(plan: StudyPlanResult): string {
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CampusPilot//Smart Study Planner//EN',
    'CALSCALE:GREGORIAN',
  ];

  for (const day of plan.days) {
    let cursorMinutes = 9 * 60;
    for (const slot of day.slots) {
      const durationMinutes = Math.max(15, Math.round(slot.hours * 60));
      const dtStart = toICSDateTime(slot.date, cursorMinutes);
      const dtEnd = toICSDateTime(slot.date, cursorMinutes + durationMinutes);
      cursorMinutes += durationMinutes + 10;

      const prefix =
        slot.type === 'revision' && slot.revisionDayOffset
          ? `[Rev +${slot.revisionDayOffset}d]`
          : '[Study]';

      lines.push(
        'BEGIN:VEVENT',
        `UID:${slot.id}@campuspilot.local`,
        `DTSTAMP:${nowStamp}`,
        `DTSTART:${dtStart}`,
        `DTEND:${dtEnd}`,
        `SUMMARY:${escapeICS(`${prefix} ${slot.subjectName}: ${slot.topicName}`)}`,
        `DESCRIPTION:${escapeICS(
          `Priority: ${slot.priority} | Exam Date: ${slot.examDate} | Planned: ${slot.hours}h`
        )}`,
        'END:VEVENT'
      );
    }
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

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
