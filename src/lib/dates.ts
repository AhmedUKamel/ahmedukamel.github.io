const formatter = new Intl.DateTimeFormat('en', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** Formats a `YYYY-MM` string as e.g. "Jan 2026". */
export function formatYearMonth(value: string): string {
  return formatter.format(new Date(`${value}-01T00:00:00Z`));
}

/** Formats a start/end pair; a missing end means the role is current. */
export function formatPeriod(start: string, end?: string): string {
  return `${formatYearMonth(start)} – ${end ? formatYearMonth(end) : 'Present'}`;
}
