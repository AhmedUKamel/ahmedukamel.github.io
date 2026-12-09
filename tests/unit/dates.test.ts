import { describe, expect, it } from 'vitest';
import { formatDuration, formatRange, formatYears, formatYearMonth } from '../../src/lib/dates';

describe('formatRange', () => {
  it('shows Present for a current role', () => {
    expect(formatRange('2023-03')).toBe('Mar 2023 – Present');
  });
  it('formats a closed range', () => {
    expect(formatRange('2022-01', '2022-12')).toBe('Jan 2022 – Dec 2022');
  });
});

describe('formatYearMonth', () => {
  it('does not shift January to the previous year in any timezone', () => {
    const original = process.env.TZ;
    process.env.TZ = 'America/Los_Angeles';
    try {
      expect(formatYearMonth('2024-01')).toBe('Jan 2024');
    } finally {
      process.env.TZ = original;
    }
  });
});

describe('formatDuration', () => {
  const now = new Date(Date.UTC(2026, 5, 15));
  it('counts inclusively and pluralises months', () => {
    expect(formatDuration('2024-01', '2024-01')).toBe('1 mo');
    expect(formatDuration('2024-01', '2024-05')).toBe('5 mos');
  });
  it('pluralises years', () => {
    expect(formatDuration('2023-01', '2023-12')).toBe('1 yr');
    expect(formatDuration('2022-01', '2024-03')).toBe('2 yrs 3 mos');
    expect(formatDuration('2022-01', '2023-01')).toBe('1 yr 1 mo');
  });
  it('uses the supplied clock when the end is missing', () => {
    expect(formatDuration('2026-01', undefined, now)).toBe('6 mos');
  });
});

describe('formatYears', () => {
  it('collapses ranges', () => {
    expect(formatYears('2024-02')).toBe('2024–Present');
    expect(formatYears('2024-02', '2024-09')).toBe('2024');
    expect(formatYears('2024-02', '2025-09')).toBe('2024–25');
  });
});
