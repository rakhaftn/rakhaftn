import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    category: z.string(),
    summary: z.string(),
    stack: z.array(z.string()),
    repository: z.url({protocol:/^https$/,hostname:/^github[.]com$/}).optional(),
    caseStudy: z.boolean().default(false),
  }),
});
export const collections = { projects };
