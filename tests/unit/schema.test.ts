import { describe, expect, it } from 'vitest';
import { yearMonth } from '../../src/lib/year-month';

describe('yearMonth schema', () => {
  it.each(['2024-03', '1999-12', '2030-01'])('accepts %s', (v) => {
    expect(yearMonth.safeParse(v).success).toBe(true);
  });
  it.each(['2024-3', '2024-13', '2024-00', '24-03', '2024-03-01', '', 'March 2024'])(
    'rejects %s',
    (v) => {
      const result = yearMonth.safeParse(v);
      expect(result.success).toBe(false);
    },
  );
  it('reports a readable message', () => {
    const result = yearMonth.safeParse('2024-3');
    expect(!result.success && result.error.issues[0].message).toBe('Use YYYY-MM');
  });
});
