import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

const status = z.enum(['draft', 'published']).default('draft');
const text = z.string().trim().min(1);
const item = z.object({ order:z.number().int().positive(), status, title: text, summary: text, detail: text });
const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/projects' }),
  schema: z.object({
    status, title: text, category: text, summary: text, stage: text,
    stack: z.array(text).min(1),
    featured: z.boolean().default(false),
    cover: z.boolean().default(false),
    repository: z.url({protocol:/^https$/,hostname:/^github[.]com$/}).optional(),
    caseStudy: z.boolean().default(false),
    flow: z.array(text).min(2).optional(),
    caption: text.optional(),
    related: text.optional(),
  }),
});
const profile = defineCollection({
  loader: glob({pattern:'*.md',base:'./src/content/profile'}),
  schema:z.object({
    status, intro:text, direction:text,
    github:z.url({protocol:/^https$/,hostname:/^github[.]com$/}),
    linkedin:z.url({protocol:/^https$/,hostname:/^(www\.)?linkedin\.com$/}).optional(),
    email:z.email().optional(), cv:z.string().regex(/^[\w-]+\.pdf$/).optional(),
  }),
});
const technologies = defineCollection({
  loader:file('src/content/technologies.json'),
  schema:item.extend({category:text, project:text.optional()}),
});
const focus = defineCollection({
  loader:file('src/content/focus.json'),
  schema:item.extend({icon:text, project:text, next:text}),
});
const principles = defineCollection({loader:file('src/content/principles.json'),schema:item});
const stages = defineCollection({loader:file('src/content/stages.json'),schema:item});
const record = z.object({status, title:text, category:text, summary:text, project:text});
const journey = defineCollection({
  loader:file('src/content/journey.json'),
  schema:record.extend({date:z.iso.date(), evidence:text, skills:z.array(text).min(1)}),
});
const knowledge = defineCollection({
  loader:glob({pattern:'*.md', base:'./src/content/knowledge'}),
  schema:record.extend({kind:text}),
});
const slot = z.number().int().min(0).max(5);
const architecture = defineCollection({
  loader:glob({pattern:'*.md', base:'./src/content/architecture'}),
  schema:record.extend({
    classification:z.enum(['Original verified project artifact','Reconstructed from verified implementation','Proposed architecture']),
    nodes:z.array(z.tuple([slot,text,text])).min(2).max(6),
    edges:z.array(z.tuple([slot,slot,text,text])).min(1),
  }).refine(({nodes,edges})=>{
    const ids=new Set(nodes.map(([id])=>id));
    return ids.size===nodes.length && edges.every(([a,b])=>ids.has(a)&&ids.has(b)&&
      (Math.abs(a-b)===3 || (Math.abs(a-b)===1 && Math.floor(a/3)===Math.floor(b/3))));
  }, 'Use distinct positions and connect adjacent nodes on the three-column grid'),
});
export const collections = { projects, profile, technologies, focus, principles, stages, journey, knowledge, architecture };
