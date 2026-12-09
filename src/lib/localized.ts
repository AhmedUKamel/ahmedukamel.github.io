/**
 * Locale-aware content access. English is the source of truth: Arabic files only carry the
 * translatable strings and are overlaid onto the English entries by id, so dates, stacks, links
 * and logos can never drift between languages.
 *
 * The Arabic overlays are machine-generated and the English data they derive from is itself
 * out of date; both will be reviewed later (see `specs/phase-7-extensions.md`, §7.4).
 */
import { getCollection, getEntry, render, type CollectionEntry } from 'astro:content';
import { z } from 'astro/zod';
import { profile as enProfile } from './profile';
import type { Locale } from './i18n';
import arProfileRaw from '../data/ar/profile.json';
import arExperienceRaw from '../data/ar/experience.json';
import arEducationRaw from '../data/ar/education.json';
import arSkillsRaw from '../data/ar/skills.json';
import arUsesRaw from '../data/ar/uses.json';

const profilePatch = z.object({
  name: z.string(),
  role: z.string(),
  headline: z.string(),
  location: z.string(),
  availability: z.object({ open: z.boolean(), label: z.string() }),
  about: z.array(z.string()).min(1),
});

const entries = <T extends z.ZodType>(patch: T) =>
  z.object({ entries: z.record(z.string(), patch) });
const experiencePatch = entries(
  z.object({
    role: z.string(),
    location: z.string().optional(),
    summary: z.string(),
    highlights: z.array(z.string()),
  }),
);
const educationPatch = entries(
  z.object({
    institution: z.string(),
    degree: z.string(),
    field: z.string().optional(),
    grade: z.string().optional(),
    notes: z.array(z.string()).optional(),
  }),
);
const labelledPatch = entries(
  z.object({ label: z.string(), items: z.record(z.string(), z.string()).optional() }),
);

const arProfile = profilePatch.parse(arProfileRaw);
const arExperience = experiencePatch.parse(arExperienceRaw).entries;
const arEducation = educationPatch.parse(arEducationRaw).entries;
const arSkills = labelledPatch.parse(arSkillsRaw).entries;
const arUses = labelledPatch.parse(arUsesRaw).entries;

export type Profile = typeof enProfile;

export function getProfile(locale: Locale): Profile {
  return locale === 'ar' ? { ...enProfile, ...arProfile } : enProfile;
}

/** Applies `patches` by entry id. An unknown id fails the build, so a stale overlay is noticed. */
function overlay<T extends { id: string; data: object }>(
  list: T[],
  patches: Record<string, object>,
  label: string,
): T[] {
  for (const id of Object.keys(patches)) {
    if (!list.some((e) => e.id === id)) {
      throw new Error(`[i18n] ${label}: Arabic overlay "${id}" has no English entry`);
    }
  }
  return list.map((e) => (patches[e.id] ? { ...e, data: { ...e.data, ...patches[e.id] } } : e));
}

export async function getExperience(locale: Locale) {
  const list = await getCollection('experience');
  return locale === 'ar' ? overlay(list, arExperience, 'experience') : list;
}

export async function getEducation(locale: Locale) {
  const list = await getCollection('education');
  return locale === 'ar' ? overlay(list, arEducation, 'education') : list;
}

type Labelled = { id: string; data: { label: string; items: { name: string }[] } };

/** Group label overlay; item names are overridden through an `English name → Arabic name` map. */
function labelGroups<T extends Labelled>(
  list: T[],
  patches: Record<string, { label: string; items?: Record<string, string> }>,
  label: string,
): T[] {
  overlay(list, patches, label);
  return list.map((g) => {
    const p = patches[g.id];
    if (!p) return g;
    const items = g.data.items.map((i) => ({ ...i, name: p.items?.[i.name] ?? i.name }));
    return { ...g, data: { ...g.data, label: p.label, items } };
  });
}

export async function getSkills(locale: Locale) {
  const list = await getCollection('skills');
  return locale === 'ar' ? labelGroups(list, arSkills, 'skills') : list;
}

/** Uses items carry a `note` instead of a translated name: `items` maps the name to the Arabic note. */
export async function getUses(locale: Locale) {
  const list = await getCollection('uses');
  if (locale !== 'ar') return list;
  overlay(list, arUses, 'uses');
  return list.map((g) => {
    const p = arUses[g.id];
    if (!p) return g;
    const items = g.data.items.map((i) => ({ ...i, note: p.items?.[i.name] ?? i.note }));
    return { ...g, data: { ...g.data, label: p.label, items } };
  });
}

type Project = CollectionEntry<'projects'>;

/** Published projects with Arabic text overlaid where a translation exists (English otherwise). */
export async function getProjects(locale: Locale): Promise<Project[]> {
  const list = await getCollection('projects', (p) => !p.data.draft);
  if (locale !== 'ar') return list;
  const ar = await getCollection('projectsAr');
  for (const t of ar) {
    if (!list.some((p) => p.id === t.id)) {
      throw new Error(`[i18n] projects: Arabic case study "${t.id}" has no English entry`);
    }
  }
  return list.map((p) => {
    const t = ar.find((a) => a.id === p.id);
    if (!t) return p;
    // Only the translatable fields; the rest of the data comes from the English entry.
    const { title, tagline, impact, role, coverAlt, metrics } = t.data;
    const text = { title, tagline, impact, role, coverAlt, metrics };
    const data = {
      ...p.data,
      ...Object.fromEntries(Object.entries(text).filter(([, v]) => v !== undefined)),
    };
    return { ...p, data, body: t.body ?? p.body };
  });
}

/** Renders the Arabic MDX when it exists, the English one otherwise. */
export async function renderProject(locale: Locale, project: Project) {
  const translated = locale === 'ar' ? await getEntry('projectsAr', project.id) : undefined;
  return render(translated ?? project);
}

export async function hasProjectTranslation(project: Project) {
  return !!(await getEntry('projectsAr', project.id));
}

export async function getNow(locale: Locale) {
  const entry =
    (locale === 'ar' ? await getEntry('nowAr', 'now') : undefined) ??
    (await getEntry('now', 'now'));
  return entry!;
}

/** Static paths for a locale's case studies: every published project with its neighbours. */
export async function projectPaths(locale: Locale) {
  const projects = (await getProjects(locale)).sort((a, b) => a.data.order - b.data.order);
  return projects.map((project, i) => ({
    params: { slug: project.id },
    props: { project, prev: projects[i - 1], next: projects[i + 1] },
  }));
}
