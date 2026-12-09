import { defineCollection, reference, z } from 'astro:content';
import { file, glob } from 'astro/loaders';

const yearMonth = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use YYYY-MM');

const experience = defineCollection({
  loader: file('src/data/experience.json'),
  schema: ({ image }) =>
    z.object({
      id: z.string(),
      company: z.string(),
      companyUrl: z.string().url().optional(),
      logo: image().optional(),
      role: z.string(),
      employmentType: z.enum(['Full-time', 'Part-time', 'Contract', 'Freelance', 'Internship']),
      location: z.string().optional(),
      remote: z.boolean().default(false),
      start: yearMonth,
      end: yearMonth.optional(),
      summary: z.string().max(240),
      highlights: z.array(z.string().max(200)).max(5),
      stack: z.array(z.string()).default([]),
    }),
});

const education = defineCollection({
  loader: file('src/data/education.json'),
  schema: ({ image }) =>
    z.object({
      id: z.string(),
      institution: z.string(),
      institutionUrl: z.string().url().optional(),
      logo: image().optional(),
      degree: z.string(),
      field: z.string().optional(),
      start: yearMonth,
      end: yearMonth.optional(),
      grade: z.string().optional(),
      notes: z.array(z.string()).default([]),
    }),
});

const skills = defineCollection({
  loader: file('src/data/skills.json'),
  schema: z.object({
    id: z.string(),
    label: z.string(),
    order: z.number(),
    items: z.array(
      z.object({
        name: z.string(),
        primary: z.boolean().default(false),
        icon: z.string().optional(),
      }),
    ),
  }),
});

const socials = defineCollection({
  loader: file('src/data/socials.json'),
  schema: z.object({
    id: z.string(),
    label: z.string(),
    url: z.string().url(),
    icon: z.string(),
    handle: z.string().optional(),
    showInHero: z.boolean().default(false),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/projects' }),
  schema: ({ image }) =>
    z
      .object({
        title: z.string(),
        tagline: z.string().max(120),
        impact: z.string().max(80).optional(),
        role: z.string(),
        period: z.object({ start: yearMonth, end: yearMonth.optional() }),
        context: z.enum(['Employment', 'Freelance', 'Open Source', 'Personal']),
        company: reference('experience').optional(),
        featured: z.boolean().default(false),
        order: z.number().default(999),
        cover: image().optional(),
        coverAlt: z.string().optional(),
        logo: image().optional(),
        stack: z.array(z.string()),
        categories: z.array(z.enum(['backend', 'api', 'mobile', 'web', 'saas', 'infra', 'data'])),
        metrics: z
          .array(z.object({ value: z.string(), label: z.string() }))
          .max(4)
          .default([]),
        links: z
          .object({
            repo: z.string().url(),
            live: z.string().url(),
            googlePlay: z.string().url(),
            appStore: z.string().url(),
            caseStudyExternal: z.string().url(),
          })
          .partial()
          .default({}),
        draft: z.boolean().default(false),
      })
      .refine((p) => !p.cover || p.coverAlt, { message: 'coverAlt required when cover is set' }),
});

export const collections = { experience, education, skills, socials, projects };
