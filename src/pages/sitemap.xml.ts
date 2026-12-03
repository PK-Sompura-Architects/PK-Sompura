// The sitemap for search engines (Google Search Console): every indexable page, at its canonical address. The 404
// page is left out (it is noindex). Listed in public/robots.txt.
//
// <lastmod> is the date the page's content last changed, from src/data/lastmod.json (tools/sitemap/lastmod.mjs). A
// page without a date there gets no <lastmod>: never the build date, which would tell Google every page changed on
// every deploy and teach it to ignore the field.
import type { APIRoute } from 'astro';
import { sortedProjects } from '../lib/projects';
import lastmod from '../data/lastmod.json';

const dates: Record<string, string | undefined> = lastmod;

export const GET: APIRoute = async ({ site }) => {
  const paths = ['/', '/projects', '/contact', ...(await sortedProjects()).map((p) => `/projects/${p.id}`)];
  const urls = paths.map((p) => {
    const mod = dates[p] ? `<lastmod>${dates[p]}</lastmod>` : '';
    return `  <url><loc>${new URL(p, site).href}</loc>${mod}</url>`;
  }).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
