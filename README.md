# dsbs-site

Site de **Digital Systems Builder Solutions** (DSBS), Ouagadougou, Burkina Faso.

Site statique : HTML, CSS, un fichier JavaScript minimal, une PWA. Aucune dependance, aucun backend.

## Structure

- `index.html` accueil
- `services.html`, `methode.html`, `express.html`, `realisations.html`
- `a-propos.html`, `contact.html`, `mentions-legales.html`, `confidentialite.html`
- `404.html`, `offline.html`
- `assets/` feuille de style, script, images, icones
- `manifest.webmanifest`, `sw.js` PWA
- `site.config.json` configuration du domaine
- `tools/` scripts de controle et d'injection du domaine
- `.github/workflows/ci.yml` controles automatiques

## Developpement local

    python3 -m http.server 8080
    # http://127.0.0.1:8080

## Controles

    node tools/check.mjs

Verifie les titres, descriptions, h1, langue, liens internes, manifest, service worker,
sitemap, robots et l'absence de secret.

## Domaine

`site.config.json` contient `baseUrl: null`. Tant qu'il vaut null :

- aucune balise canonical n'est ecrite ;
- aucun `og:url` absolu n'est ecrit ;
- `sitemap.xml` reste volontairement vide.

Une fois le domaine choisi, renseigner `baseUrl` (par exemple `https://dsbs.bf`, sans slash final)
puis lancer :

    node tools/apply-domain.mjs

Le script ajoute canonical et og:url sur les 9 pages indexables et regenere le sitemap.

## Branches

- `main` : production, protegee, aucune poussee directe.
- `feat/web-factory-v2` : refonte du site.
- `fix/dsbs-production-readiness` : corrections d'accessibilite, SEO, PWA et responsive.

## Licence et credits

Aucune ressource tierce. Les polices utilisees sont celles du systeme du visiteur.
Les visuels sont generes localement (SVG, FFmpeg, Remotion), sans service payant.
