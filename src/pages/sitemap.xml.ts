// The sitemap for search engines (Google Search Console): every indexable page, at its canonical address. The 404
// page is left out (it is noindex). Listed in public/robots.txt.
import type { APIRoute } from 'astro';
import { sortedProjects } from '../lib/projects';

export const GET: APIRoute = async ({ site }) => {
  const paths = ['/', '/projects', '/contact', ...(await sortedProjects()).map((p) => `/projects/${p.id}`)];
  const urls = paths.map((p) => `  <url><loc>${new URL(p, site).href}</loc></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
