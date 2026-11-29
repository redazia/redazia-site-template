// @ts-check
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import site from './src/lib/config.mjs';

// The date of every article by its slug, for <lastmod> in the sitemap. The
// language versions are in the HTML (hreflang), not repeated here.
function articleDates() {
  const dates = new Map();
  const root = './src/content/articles';
  let langs = [];
  try { langs = readdirSync(root); } catch { return dates; }
  for (const lang of langs) {
    let files = [];
    try { files = readdirSync(join(root, lang)).filter((f) => f.endsWith('.md')); } catch { continue; }
    for (const f of files) {
      const head = readFileSync(join(root, lang, f), 'utf8').split(/^---\s*$/m)[1] || '';
      const field = (k) => head.match(new RegExp(`^${k}:\\s*["']?([^"'\\n]+)["']?\\s*$`, 'm'))?.[1]?.trim();
      const date = new Date(field('date') || '');
      if (!Number.isNaN(date.getTime())) dates.set(field('slug') || f.replace(/\.md$/, ''), date.toISOString());
    }
  }
  return dates;
}
const dates = articleDates();

export default defineConfig({
  site: site.url,
  base: site.base || undefined,
  // Every page ends with "/": the canonical address, and the one Vercel
  // redirects to (vercel.json, trailingSlash).
  trailingSlash: 'always',
  integrations: [
    sitemap({
      serialize(item) {
        const slug = item.url.replace(/\/+$/, '').split('/').pop();
        const lastmod = slug && dates.get(slug);
        return lastmod ? { ...item, lastmod } : item;
      },
    }),
  ],
});
