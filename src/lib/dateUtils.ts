const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Checks whether a string is a valid calendar date in YYYY-MM-DD format. */
export function isValidISODate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

/** Parses a YYYY-MM-DD string into a local Date at midnight. */
export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Formats a Date instance into a local YYYY-MM-DD string. */
export function formatISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Returns today's local calendar date in YYYY-MM-DD format. */
export function getTodayISO(): string {
  return formatISODate(new Date());
}

/** Returns a new YYYY-MM-DD date shifted by the given number of days. */
export function addDaysISO(iso: string, days: number): string {
  const dt = parseISODate(iso);
  dt.setDate(dt.getDate() + days);
  return formatISODate(dt);
}

/** Computes whole calendar days from `fromISO` to `toISO` without DST drift. */
export function diffDaysISO(fromISO: string, toISO: string): number {
  const a = parseISODate(fromISO);
  const b = parseISODate(toISO);
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / 86_400_000);
}

/** Formats a YYYY-MM-DD string for human display. */
export function formatDisplayDate(iso: string): string {
  if (!isValidISODate(iso)) return iso;
  return parseISODate(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
