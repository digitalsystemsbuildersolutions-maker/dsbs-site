# Diagnostic client DSBS — documentation d'exploitation

## Environnement Supabase

Projet : dsbs-diagnostic-dev, référence nzorjnnqivpaijybfepx, région eu-west-3 (Paris), offre gratuite.
Organisation : digitalsystemsbuildersolutions-maker's Org.
Migration 0001 : huit tables, RLS sur les huit, fonction submit_diagnostic.
Migration 0002 : retrait de tous les privilèges de anon sur les tables, séquences et fonctions, puis autorisation de la seule fonction.

## Modèle

business_profiles, diagnostic_submissions, diagnostic_answers, diagnostic_results, consent_records, prospects, lead_activities, service_recommendations.
Clés étrangères en cascade depuis business_profiles et diagnostic_submissions.

## Sécurité vérifiée

Lecture anonyme : refusée, code 42501. Écriture anonyme : refusée, code 42501. Consentement absent : rejet, code P0001. Donnée invalide : erreur 22P02 et aucune ligne partielle. Clé présente dans le navigateur : la clé anonyme uniquement, protégée par le durcissement. La clé service_role n'est nulle part dans le dépôt.

## Variables

assets/config.js contient SUPABASE_URL et SUPABASE_ANON_KEY. Ce sont des valeurs publiques par conception. Aucune autre variable n'est nécessaire côté navigateur.

## Sauvegarde

Supabase réalise des sauvegardes quotidiennes sur l'offre gratuite avec rétention courte. Export manuel possible via l'API de gestion. Recommandation : export hebdomadaire des huit tables avant toute mise en production réelle.

## Maintenance

Appliquer les migrations dans l'ordre depuis supabase/migrations. Ne jamais accorder de privilège direct à anon : passer par une fonction security definer.
