/** prefix > word-start > subsequence; higher is better, 0 means no match. `query` must be lower-case. */
export function score(query: string, text: string): number {
  if (!query) return 1;
  const t = text.toLowerCase();
  if (t.startsWith(query)) return 3000 - t.length;
  if (t.split(/[\s\-_/]+/).some((w) => w.startsWith(query))) return 2000 - t.length;
  let ti = 0;
  let first = -1;
  for (const ch of query) {
    ti = t.indexOf(ch, ti);
    if (ti < 0) return 0;
    if (first < 0) first = ti;
    ti++;
  }
  return 1000 - (ti - first) - first;
}

interface Rankable {
  label: string;
  keywords?: string;
}

/** Filters and ranks palette commands; an empty query returns everything in its original group order. */
export function rank<T extends Rankable>(commands: readonly T[], q: string): T[] {
  const query = q.trim().toLowerCase();
  if (!query) return [...commands];
  return commands
    .map((c) => ({ c, s: Math.max(score(query, c.label), score(query, c.keywords ?? '') - 100) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .map((x) => x.c);
}
