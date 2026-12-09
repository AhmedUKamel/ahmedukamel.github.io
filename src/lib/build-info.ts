import { execSync } from 'node:child_process';

/** Date of the last commit (build time), falling back to now when git is unavailable. */
export function lastUpdated(): Date {
  try {
    const iso = execSync('git log -1 --format=%cI', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
    const d = new Date(iso);
    if (!Number.isNaN(d.getTime())) return d;
  } catch {
    /* shallow clone or no git */
  }
  return new Date();
}
