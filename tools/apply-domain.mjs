#!/usr/bin/env node
/*
 * Gere le domaine officiel du site.
 * baseUrl null    : retire tout canonical et og:url absolu, sitemap vide, robots sans Sitemap.
 * baseUrl defini  : injecte canonical, og:url, og:image absolu et sitemap complet.
 * Usage : node tools/apply-domain.mjs
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const cfg = JSON.parse(readFileSync(new URL('../site.config.json', import.meta.url)));
const base = cfg.baseUrl || null;

if (base && !/^https:\/\/[^/]+$/.test(base)) {
  console.error('baseUrl doit ressembler a https://exemple.bf sans slash final.');
  process.exit(1);
}

const NOINDEX = new Set(['404.html', 'offline.html']);
const pages = readdirSync(new URL('../', import.meta.url)).filter((f) => f.endsWith('.html'));

for (const file of pages) {
  const url = new URL('../' + file, import.meta.url);
  let html = readFileSync(url, 'utf8');
  const before = html;

  html = html.replace(/[ \t]*<link rel="canonical"[^>]*>\s*\n?/g, '');
  html = html.replace(/[ \t]*<meta property="og:url"[^>]*>\s*\n?/g, '');

  const abs = `${base}/${file === 'index.html' ? '' : file}`;
  const img = base ? `${base}/assets/og-image.png` : 'assets/og-image.png';
  html = html.replace(/<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${img}">`);
  html = html.replace(/<meta name="twitter:image" content="[^"]*">/, `<meta name="twitter:image" content="${img}">`);

  if (NOINDEX.has(file)) {
    html = html.replace(/[ \t]*<meta name="robots"[^>]*>\s*\n?/g, '');
    html = html.replace('</head>', '  <meta name="robots" content="noindex, follow">\n</head>');
  } else if (base) {
    html = html.replace('</head>', `  <link rel="canonical" href="${abs}">\n  <meta property="og:url" content="${abs}">\n</head>`);
  }

  if (html !== before) { writeFileSync(url, html); console.log('traite :', file); }
}

const urls = (cfg.pages || [])
  .map((p) => `  <url><loc>${base}/${p.path === 'index.html' ? '' : p.path}</loc>` +
    `<changefreq>${p.changefreq}</changefreq><priority>${p.priority}</priority></url>`)
  .join('\n');

writeFileSync(new URL('../sitemap.xml', import.meta.url),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  (base ? urls : '  <!-- baseUrl non defini : aucune URL absolue emise -->') + '\n</urlset>\n');

writeFileSync(new URL('../robots.txt', import.meta.url),
  'User-agent: *\nAllow: /\n' + (base ? `\nSitemap: ${base}/sitemap.xml\n` : ''));

console.log(base ? `domaine applique : ${base}` : 'baseUrl null : canonical retires, sitemap vide, robots sans Sitemap');
