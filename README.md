# dsbs-site

Site de **Digital Systems Builder Solutions** (DSBS).

Site statique : HTML et CSS, un fichier JavaScript minimal, aucune dépendance externe.

## Structure

- `index.html` accueil
- `services.html`, `methode.html`, `realisations.html`, `express.html`, `a-propos.html`, `contact.html`
- `mentions-legales.html`, `confidentialite.html`, `404.html`
- `assets/` feuille de style, script, images de partage et icônes
- `robots.txt`, `sitemap.xml`

## Points en attente avant publication

1. Nom de domaine et hébergeur non choisis.
2. `sitemap.xml` contient l'URL de base `DOMAINE-A-DEFINIR` à remplacer.
3. `og:image` est un chemin relatif, à rendre absolu une fois le domaine connu.
4. Mentions légales : immatriculation et hébergeur à compléter.
5. Aucun client, témoignage ou chiffre non vérifiable n'est publié.

## Développement local

    python3 -m http.server 8080

Puis ouvrir http://localhost:8080
