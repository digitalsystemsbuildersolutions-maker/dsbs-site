#!/usr/bin/env node
/*
 * Injecte le domaine reel dans le site quand il est connu.
 * Usage : node tools/apply-domain.mjs
 * Tant que site.config.json contient "baseUrl": null, le script ne fait rien.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const cfg = JSON.parse(readFileSync(new URL('../site.config.json', import.meta.url)));
const base = cfg.baseUrl;

if (!base) {
  console.log('baseUrl est null : aucune balise canonical, aucun og:url absolu, sitemap vide.');
  console.log('Renseignez baseUrl dans site.config.json puis relancez ce script.');
  process.exit(0);
}
if (!/^https:\/\/[^/]+$/.test(base)) {
  console.error('baseUrl doit ressembler a https://exemple.bf sans slash final.');
  process.exit(1);
}

for (const p of cfg.pages) {
  const file = new URL('../' + p.path, import.meta.url);
  let html = readFileSync(file, 'utf8');
  const abs = `${base}/${p.path === 'index.html' ? '' : p.path}`;

  html = html.replace(/<link rel="canonical"[^>]*>\s*/g, '');
  html = html.replace(/<meta property="og:url"[^>]*>\s*/g, '');
  html = html.replace(/<meta property="og:image"[^>]*>/g, `<meta property="og:image" content="${base}/assets/og-image.png">`);
  html = html.replace(/<meta name="twitter:image"[^>]*>/g, `<meta name="twitter:image" content="${base}/assets/og-image.png">`);
  html = html.replace('</head>', `<link rel="canonical" href="${abs}">\n<meta property="og:url" content="${abs}">\n</head>`);
  writeFileSync(file, html);
  console.log('canonical + og:url :', p.path);
}

const urls = cfg.pages.map((p) => `  <url><loc>${base}/${p.path === 'index.html' ? '' : p.path}</loc>` +
  `<changefreq>${p.changefreq}</changefreq><priority>${p.priority}</priority></url>`).join('\n');

writeFileSync(new URL('../sitemap.xml', import.meta.url),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
console.log('sitemap.xml genere :', cfg.pages.length, 'URL');
