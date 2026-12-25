import { formatCurrency, isSafeHttpsUrl } from '@/lib/format';
import type { KnapsackItemResult } from '@/types/gradbuddy';

function stripControlChars(raw: string, replacement = ' '): string {
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i);
    out += code <= 0x1f || code === 0x7f ? replacement : raw[i];
  }
  return out;
}

function escapeIcsText(raw: string, maxLen = 200): string {
  return stripControlChars(raw, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

/** RFC-5545 75-character soft line folding for strict calendar client compatibility. */
function foldIcsLine(line: string): string {
  if (line.length <= 75) return line;
  const parts: string[] = [line.slice(0, 75)];
  let pos = 75;
  while (pos < line.length) {
    parts.push(' ' + line.slice(pos, pos + 74));
    pos += 74;
  }
  return parts.join('\r\n');
}

function formatIcsDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

const MONTHS: Record<string, number> = {
  jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2,
  apr: 3, april: 3, may: 4, jun: 5, june: 5, jul: 6, july: 6,
  aug: 7, august: 7, sep: 8, sept: 8, september: 8, oct: 9, october: 9,
  nov: 10, november: 10, dec: 11, december: 11,
};

function parseDeadlineDateUtc(raw: string, fallbackOffsetDays: number): Date {
  const cleaned = stripControlChars(raw, '').trim();
  const iso = cleaned.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) {
    const y = Number(iso[1]);
    if (y >= 2025 && y <= 2035) {
      return new Date(Date.UTC(y, Number(iso[2]) - 1, Number(iso[3])));
    }
  }
  const named = cleaned.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s*(\d{4})$/);
  if (named) {
    const mon = MONTHS[named[1].toLowerCase()];
    const day = Number(named[2]);
    const y = Number(named[3]);
    if (mon !== undefined && day >= 1 && day <= 31 && y >= 2025 && y <= 2035) {
      return new Date(Date.UTC(y, mon, day));
    }
  }
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + fallbackOffsetDays));
}

/**
 * Generates a strict RFC-5545 .ics calendar file for all packed scholarships
 * with 3-day advance reminder alarms. Defends against CRLF, control-char, and URL injection.
 */
export function generateScholarshipCalendarIcs(items: KnapsackItemResult[]): string {
  const nowStamp = formatIcsDate(new Date()) + 'T000000Z';
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ScholarKnap//Scholarship Knapsack Reminders//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:ScholarKnap Scholarship Deadlines',
  ];

  items.slice(0, 100).forEach((entry, idx) => {
    const dt = parseDeadlineDateUtc(entry.item.deadlineWindow, 14 + idx * 7);
    const dtStart = formatIcsDate(dt);
    const endDate = new Date(dt.getTime());
    endDate.setUTCDate(endDate.getUTCDate() + 1);
    const dtEnd = formatIcsDate(endDate);

    const summary = escapeIcsText(`Apply: ${entry.item.name}`, 120);
    const descParts = [
      `Provider: ${entry.item.provider}`,
      `Annual Award: ${formatCurrency(entry.item.annualAmount)} (${entry.item.isRecurring ? 'Renewable' : 'One-time'})`,
      `Effort Budget: ${entry.item.effortHours} hrs`,
      `Expected Value: ${formatCurrency(entry.expectedValue)} (${formatCurrency(entry.evPerHour)}/hr)`,
    ];
    if (isSafeHttpsUrl(entry.item.sourceUrl)) {
      descParts.push(`Official Link: ${entry.item.sourceUrl}`);
    }
    const description = escapeIcsText(descParts.join(' | '), 480);
    const uid = `${entry.item.id.replace(/[^a-zA-Z0-9-]/g, '')}-${idx}@scholarknap.local`;

    lines.push(
      'BEGIN:VEVENT',
      foldIcsLine(`UID:${uid}`),
      `DTSTAMP:${nowStamp}`,
      `DTSTART;VALUE=DATE:${dtStart}`,
      `DTEND;VALUE=DATE:${dtEnd}`,
      foldIcsLine(`SUMMARY:${summary}`),
      foldIcsLine(`DESCRIPTION:${description}`),
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:Scholarship application deadline in 3 days',
      'TRIGGER:-P3D',
      'END:VALARM',
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR', '');
  return lines.join('\r\n');
}
