# Diagnostic client DSBS — documentation technique

## État

Interface livrée et testée en local. Base Supabase : **non créée**, migration écrite mais **non appliquée**. Aucune donnée réelle collectée.

## Parcours

`diagnostic.html` : cinq étapes, validation par étape, brouillon de session, calcul de score côté navigateur, synthèse et envoi WhatsApp prérempli.

Le score (0-100) est explicable et repose uniquement sur les réponses : présence en ligne 30, organisation 20, clarté du projet 30, suivi 20. Ce n'est pas un audit technique.

## Modèle de données

Huit tables dans `supabase/migrations/0001_diagnostic.sql` : business_profiles, diagnostic_submissions, diagnostic_answers, diagnostic_results, consent_records, prospects, lead_activities, service_recommendations.

## Sécurité

RLS activée sur les huit tables. Aucune politique pour `anon` : lecture et écriture directes refusées. Seule la fonction `submit_diagnostic(jsonb)` est exécutable par `anon`, en `security definer`, avec vérification du consentement et écriture atomique. Les utilisateurs authentifiés disposent d'une politique complète pour l'espace interne.

## Reste à faire avant collecte réelle

1. Créer le projet Supabase (gratuit) et choisir la région.
2. Appliquer la migration.
3. Brancher `diagnostic.html` sur `submit_diagnostic` via la clé anon.
4. Protéger l'administration par authentification Supabase.
5. Ajouter une limitation de débit côté Edge Function.

## Sauvegarde

Supabase fournit des sauvegardes quotidiennes sur les offres payantes ; sur l'offre gratuite, exporter régulièrement avec `pg_dump` via la chaîne de connexion, et conserver les exports hors du projet.
