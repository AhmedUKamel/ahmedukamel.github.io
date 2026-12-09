/** `YYYY-MM` is parsed as UTC to avoid the timezone off-by-one of `new Date("2024-03")` in local time. */
function parse(value: string): Date {
  const [y, m] = value.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1));
}

/** Formats a `YYYY-MM` string as e.g. "Jan 2026". */
export function formatYearMonth(value: string, locale = 'en-US'): string {
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parse(value));
}

/** "Mar 2023 – Present"; a missing end means the role is current. */
export function formatRange(
  start: string,
  end?: string,
  locale = 'en-US',
  present = 'Present',
): string {
  return `${formatYearMonth(start, locale)} – ${end ? formatYearMonth(end, locale) : present}`;
}

/** Inclusive duration, e.g. "2 yrs 3 mos", "1 yr", "5 mos". Missing end = now (build time). */
export function formatDuration(
  start: string,
  end?: string,
  now = new Date(),
  lang: 'en' | 'ar' = 'en',
): string {
  const s = parse(start);
  const e = end ? parse(end) : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth()));
  const total = Math.max(
    1,
    (e.getUTCFullYear() - s.getUTCFullYear()) * 12 + (e.getUTCMonth() - s.getUTCMonth()) + 1,
  );
  const years = Math.floor(total / 12);
  const months = total % 12;
  if (lang === 'ar') {
    const parts: string[] = [];
    if (years) parts.push(arabicCount(years, 'سنة', 'سنتان', 'سنوات', 'سنة'));
    if (months) parts.push(arabicCount(months, 'شهر', 'شهران', 'أشهر', 'شهرًا'));
    return parts.join(' و');
  }
  const parts: string[] = [];
  if (years) parts.push(`${years} ${years === 1 ? 'yr' : 'yrs'}`);
  if (months) parts.push(`${months} ${months === 1 ? 'mo' : 'mos'}`);
  return parts.join(' ');
}

/** Arabic number agreement: 1 → singular, 2 → dual, 3–10 → plural, 11+ → singular accusative. */
function arabicCount(n: number, one: string, two: string, few: string, many: string): string {
  if (n === 1) return one;
  if (n === 2) return two;
  return `${n} ${n <= 10 ? few : many}`;
}

/** Compact span for cards, e.g. "2024–25", "2024–Present", "2024". */
export function formatYears(start: string, end?: string, present = 'Present'): string {
  const sy = start.slice(0, 4);
  if (!end) return `${sy}–${present}`;
  const ey = end.slice(0, 4);
  return sy === ey ? sy : `${sy}–${ey.slice(2)}`;
}

/** Same-year-aware UTC offset label such as "UTC+2", resolved for the given IANA zone at build time. */
export function utcOffsetLabel(timeZone: string, at = new Date()): string {
  const part = new Intl.DateTimeFormat('en', { timeZone, timeZoneName: 'shortOffset' })
    .formatToParts(at)
    .find((p) => p.type === 'timeZoneName')?.value;
  return (part ?? 'GMT').replace('GMT', 'UTC');
}
