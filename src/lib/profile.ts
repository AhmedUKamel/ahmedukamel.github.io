import { z } from 'astro/zod';
import raw from '../data/profile.json';

const schema = z.object({
  name: z.string(),
  role: z.string(),
  headline: z.string(),
  location: z.string(),
  timezone: z.string(),
  availability: z.object({ open: z.boolean(), label: z.string() }),
  email: z.email(),
  resume: z.string().startsWith('/'),
  about: z.array(z.string()).min(1),
  currently: z
    .object({ reading: z.string().optional(), learning: z.string().optional() })
    .optional(),
  keywords: z.array(z.string()),
});

// Parsed at import time: invalid data fails the build instead of shipping a broken page.
export const profile = schema.parse(raw);
