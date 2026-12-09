import { describe, expect, it } from 'vitest';
import { rank, score } from '../../src/lib/palette-rank';

const commands = [
  { label: 'Go to Experience' },
  { label: 'Projects' },
  { label: 'Toggle theme', keywords: 'dark light' },
  { label: 'Email me' },
  { label: 'Open project: Pro-Max' },
];

describe('score', () => {
  it('ranks prefix > word-start > subsequence', () => {
    const prefix = score('pro', 'projects');
    const word = score('pro', 'open project');
    const subsequence = score('pjs', 'projects');
    expect(prefix).toBeGreaterThan(word);
    expect(word).toBeGreaterThan(subsequence);
    expect(subsequence).toBeGreaterThan(0);
  });
  it('returns 0 when characters are missing or out of order', () => {
    expect(score('xyz', 'projects')).toBe(0);
    expect(score('sp', 'projects')).toBe(0);
  });
});

describe('rank', () => {
  it('returns every command in original order for an empty query', () => {
    expect(rank(commands, '  ')).toEqual(commands);
  });
  it('puts prefix matches first', () => {
    expect(rank(commands, 'pro')[0].label).toBe('Projects');
  });
  it('matches keywords with a penalty versus labels', () => {
    expect(rank(commands, 'dark').map((c) => c.label)).toEqual(['Toggle theme']);
  });
  it('is case-insensitive and drops non-matches', () => {
    expect(rank(commands, 'EMAIL').map((c) => c.label)).toEqual(['Email me']);
    expect(rank(commands, 'zzz')).toEqual([]);
  });
});
