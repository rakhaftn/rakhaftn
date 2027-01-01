import { getCollection, getEntry, type CollectionKey } from 'astro:content';

export async function published<T extends CollectionKey>(name:T) {
  const entries=(await getCollection(name)).filter(entry=>entry.data.status === 'published');
  return entries.sort((a,b)=>('order' in a.data && 'order' in b.data) ? a.data.order-b.data.order : 0);
}

export async function profile() {
  const entry = await getEntry('profile','kir');
  if (!entry || entry.data.status !== 'published') throw Error('A published profile is required');
  return entry;
}
export function projectPath(id:string, study:boolean) {
  return import.meta.env.BASE_URL+'projects/'+(study ? id+'/' : '#'+id);
}

export async function records<T extends 'architecture'|'knowledge'|'journey'>(name:T) {
  const projects = new Map((await published('projects')).map(p=>[p.id,p]));
  return (await published(name)).map(entry=>{
    const id=entry.data.project;
    const project=projects.get(id);
    if (!project && id!=='portfolio') throw Error('Missing published project for '+entry.id);
    return {entry, title:project?.data.title ?? 'Portfolio', href:project ? projectPath(id,project.data.caseStudy) : import.meta.env.BASE_URL};
  });
}
