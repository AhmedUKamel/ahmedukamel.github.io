import { z } from 'astro/zod';

/** `YYYY-MM` with a valid month; shared by the content collection schemas. */
export const yearMonth = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use YYYY-MM');
