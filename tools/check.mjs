#!/usr/bin/env node
/* Controles statiques reproductibles du site DSBS. Aucune dependance. */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const PAGES = readdirSync(ROOT).filter((f) => f.endsWith('.html') && f !== 'offline.html');
let pass = 0, fail = 0;
const ok = (m) => { pass++; console.log('PASS  ' + m); };
const ko = (m) => { fail++; console.log('FAIL  ' + m); };

const SECRETS = /(gh[pousr]_[A-Za-z0-9]{20,}|sk_live_[A-Za-z0-9]{10,}|AKIA[0-9A-Z]{16}|BEGIN [A-Z ]*PRIVATE KEY|api[_-]?key\s*[:=]\s*['"][^'"]{8,})/;

for (const p of PAGES) {
  const html = readFileSync(join(ROOT, p), 'utf8');
  const t = (html.match(/<title>([^<]+)<\/title>/) || [])[1] || '';
  const d = (html.match(/<meta name="description" content="([^"]+)"/) || [])[1] || '';
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  const lang = /<html lang="fr"/.test(html);

  t.length >= 25 && t.length <= 65 ? ok(`${p} titre ${t.length} car.`) : ko(`${p} titre hors plage (${t.length})`);
  d.length >= 70 && d.length <= 170 ? ok(`${p} description ${d.length} car.`) : ko(`${p} description hors plage (${d.length})`);
  h1 === 1 ? ok(`${p} un seul h1`) : ko(`${p} ${h1} h1`);
  lang ? ok(`${p} langue fr`) : ko(`${p} langue absente`);
  /rel="manifest"/.test(html) ? ok(`${p} manifest lie`) : ko(`${p} manifest absent`);
  /twitter:card/.test(html) ? ok(`${p} twitter card`) : ko(`${p} twitter card absente`);
  /<link rel="canonical"/.test(html) ? ok(`${p} canonical present`) : console.log(`INFO  ${p} canonical absent (domaine non choisi)`);
  if (SECRETS.test(html)) ko(`${p} secret potentiel detecte`);

  const hrefs = [...html.matchAll(/href="([^"#][^"]*)"/g)].map((m) => m[1]);
  for (const h of hrefs) {
    if (/^(https?:|mailto:|tel:)/.test(h)) continue;
    const target = join(ROOT, h.split('?')[0]);
    existsSync(target) ? ok(`${p} lien ${h}`) : ko(`${p} lien casse ${h}`);
  }
  const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
  for (const s of scripts) existsSync(join(ROOT, s)) ? ok(`${p} script ${s}`) : ko(`${p} script manquant ${s}`);
}

const mf = JSON.parse(readFileSync(join(ROOT, 'manifest.webmanifest'), 'utf8'));
mf.name && mf.short_name && mf.start_url && mf.display ? ok('manifest champs obligatoires') : ko('manifest incomplet');
mf.icons.every((i) => existsSync(join(ROOT, i.src))) ? ok('manifest icones presentes') : ko('manifest icone manquante');
mf.icons.some((i) => i.sizes === '512x512' && /any/.test(i.purpose)) ? ok('icone 512 any') : ko('icone 512 any absente');
mf.icons.some((i) => /maskable/.test(i.purpose)) ? ok('icone maskable') : ko('icone maskable absente');

const sw = readFileSync(join(ROOT, 'sw.js'), 'utf8');
/CACHE\s*=/.test(sw) && /caches\.keys\(\)/.test(sw) ? ok('sw versionne et nettoie') : ko('sw sans version');
/offline\.html/.test(sw) ? ok('sw repli hors ligne') : ko('sw sans repli');

const sm = readFileSync(join(ROOT, 'sitemap.xml'), 'utf8');
/^<\?xml/.test(sm) && /<urlset/.test(sm) ? ok('sitemap XML valide') : ko('sitemap invalide');
/urlset[^>]*><\/urlset>/.test(sm.replace(/\s+/g, '')) ? console.log('INFO  sitemap vide (attendu sans domaine)') : ok('sitemap avec URLs');

const cfg = JSON.parse(readFileSync(join(ROOT, 'site.config.json'), 'utf8'));
cfg.baseUrl === null ? console.log('INFO  baseUrl null, publication SEO bloquee volontairement') : ok('baseUrl defini');

const rb = readFileSync(join(ROOT, 'robots.txt'), 'utf8');
/User-agent/.test(rb) ? ok('robots.txt present') : ko('robots.txt invalide');

console.log(`\nRESULTAT : ${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
