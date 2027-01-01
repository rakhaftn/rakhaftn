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
