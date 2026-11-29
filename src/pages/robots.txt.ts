import { BASE, NEWS, absolute } from '../lib/site';

export function GET() {
  const maps = [`${BASE}/sitemap-index.xml`, ...(NEWS ? [`${BASE}/sitemap-news.xml`] : [])];
  return new Response(`User-agent: *\nAllow: /\n\n${maps.map((m) => `Sitemap: ${absolute(m)}\n`).join('')}`,
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
