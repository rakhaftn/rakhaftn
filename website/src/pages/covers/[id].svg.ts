import type { APIRoute } from 'astro';
import { readFile } from 'node:fs/promises';
import { published } from '../../catalog';

// Public files bypass content status. Emit only illustrations used by published entries.
export async function getStaticPaths() {
  return (await published('projects')).filter(p=>p.data.cover).map(({id})=>({
    params:{id}
  }));
}

export const GET: APIRoute = async ({params}) => {
  const svg=await readFile('src/covers/'+params.id+'.svg','utf8');
  return new Response(svg,{headers:{'Content-Type':'image/svg+xml'}});
};
