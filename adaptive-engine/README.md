# MathEvo Adaptive Learning — v0.3

Le moteur estime la maîtrise de chaque notion à partir de preuves datées, décide du travail suivant et explique pourquoi. Il n'est pas un chatbot et n'appelle aucune IA. **Ses réglages ne sont pas calibrés sur de vrais étudiants.**

## Architecture

| Fichier | Rôle |
| --- | --- |
| `params.js` | Tous les seuils, poids et intervalles ; chaque fonction accepte d'autres réglages (pour les tests). |
| `graph.js` | Graphe des prérequis : liens essentiels et utiles, détection de cycle, prérequis indirects. |
| `engine.js` | Fonctions pures : profil de compétence, maîtrise, répétition espacée, priorités. |
| `mathevo-adapter.js` | Catalogue et état local : exercice, difficulté, accompagnement, objectifs, indicateurs. |
| `proof.js` | Format du bilan MathEvo Proof et lecture prudente de la réponse. |
| `../adaptive-ui.js` | Tableau de bord, fiches de compétence, saisie de résultats et bilans. |
| `competencies.js` | Graphe fin du pilote « applications linéaires ». **Non branché** : les exercices ne sont pas étiquetés par sous-compétence. |

La granularité est la notion du catalogue (`TOPICS`).

## Données

`state.adaptive` (dans `maths4_studio_v1`, inclus dans l'export et l'import) :

```json
{ "version": 1, "enabled": true, "level": "L1", "goals": { "topics": [], "date": "" }, "migratedAt": 0, "events": [] }
```

Un évènement contient : notion, exercice ou activité, réussite, autonomie, indices, causes d'erreur (`calcul`, `raisonnement` = logique, `cours`, `definition`, `hypothese`, `rigueur`, `redaction`), source, difficulté, date et, pour les exercices, `durationSec` (affichage à l'écran avec une activité dans les 10 dernières minutes ; de 5 s à 2 h). Au maximum 3000 évènements. La durée est informative : elle n'abaisse jamais le niveau. Les anciens évènements restent valides.

## Profil et niveaux

Pour chaque notion : niveau, estimation indicative, réussites, erreurs et leurs types, erreurs récurrentes, temps médian, confiance dans l'estimation (quantité de preuves, pas la confiance ressentie par l'étudiant), dernier travail, stabilité.

- **Non évaluée** : aucune tentative notée.
- **Fragile** : moins de 50 % de réussite sur les 8 dernières tentatives, ou dernière tentative échouée.
- **En cours** : des réussites, pas encore assez d'autonomie.
- **Acquise** : deux exercices différents réussis seul parmi les 8 dernières tentatives, dernière réussie.
- **Maîtrisée durablement** : acquise, avec depuis le dernier échec deux exercices différents réussis seul, dont un au moins 48 h après le premier, intermédiaire ou plus (ou examen, colle, Proof).

Une seule réussite autonome est signalée comme **isolée**. L'estimation est une moyenne pondérée (récence ×0,82 par tentative, difficulté, source ; réussite aidée = 0,5), tirée vers 0,5 par un a priori. Ce n'est pas une probabilité calibrée. Les rappels (`recall`) pilotent les révisions mais ne prouvent pas la maîtrise.

## Graphe des prérequis

- **Essentiel** : prérequis du catalogue, plus `differential-equations → integrals`. Fragile, il redirige vers la lacune la plus profonde. Un exercice **avancé** n'est recommandé que si tous les prérequis essentiels, directs et indirects, sont au moins acquis.
- **Utile** : passerelles (surtout Terminale → supérieur). Elles ne comptent que fragiles.

Les tests vérifient l'absence de cycle et qu'aucun prérequis essentiel ne vient d'un niveau plus avancé. Le catalogue ne couvre **pas** les programmes officiels Sup et Spé. Ces liens sont à faire relire par un enseignant. En navigation libre, l'étudiant garde l'accès à tous les exercices permis par son offre.

## Difficulté et accompagnement

- Une erreur isolée **ne fait pas baisser** la difficulté : même niveau, accompagnement guidé.
- Deux échecs de suite : un cran de moins. Deux réussites autonomes : un cran de plus.
- « Avancé » exige que les réussites le justifient, Premium, et les prérequis acquis.
- Accompagnement : guidé (méthode rappelée), indices à la demande, autonomie ou conditions d'examen (confirmation avant le premier indice). Le nombre d'indices n'est pas plafonné.
- Démonstrations : à difficulté égale, évitées sur une notion fragile, préférées sur une notion acquise. Elles sont repérées par les mots de l'énoncé (heuristique).

## Répétition espacée

Une « stabilité » en jours par notion. Réussites autonomes à l'échéance : 1, 3, puis ×2,3 (7, 16, 37…), au plus 120 jours. Une journée compte une fois. Oubli : retour à 1 jour pour réapprendre, la stabilité garde 35 % et les allongements suivants ralentissent. Réussite aidée : au plus 3 jours. Réussite très en avance : sans effet. Réussite bien après l'échéance : le délai tenu est pris en compte. Erreur récurrente (2 fois sur les 6 dernières, non levée par 2 réussites autonomes) : intervalle ×0,7.

## Priorités

Score additif ; chaque terme est affiché à l'étudiant. Révision échue (100 + retard), lacune (70) ou notion en cours (50), notions bloquées en aval, erreur récurrente, lacune ancienne, progression proche d'« acquise », objectif et échéance, diagnostic dans le niveau (30), vérification de rétention après 48 h (22), pénalité de variété après trois exercices de suite sur une notion. Un prérequis à réparer passe devant la notion qu'il bloque. Un exercice n'est pas reproposé le jour même.

## MathEvo Proof

1. Retranscription seule de la photo, avec `[illisible]` et `[ambigu : a ou b]`.
2. Confirmation par l'étudiant.
3. Analyse du texte confirmé, ligne par ligne, avec un critère par ligne.

Après confirmation du bilan, les critères des lignes fautives deviennent des causes d'erreur (implication, équivalence, quantificateur, circularité → logique ; hypothèse ; définition ; calcul ; rédaction ; justification et ensemble → rigueur). L'étudiant peut les décocher. Le profil n'est jamais modifié sans confirmation.

## Synchronisation

**Désactivée** (`progressSyncEnabled:false`) tant que le SQL et les règles RLS ne sont pas validés en réel. La règle locale de comparaison tient compte des objectifs.

## Limites

- Réglages et liens du graphe non validés pédagogiquement ; les simulations vérifient le comportement, pas l'efficacité sur l'apprentissage.
- La plupart des preuves viennent de l'auto-évaluation.
- Le temps mesuré ignore le travail fait hors écran au-delà de 10 minutes sans activité.
- Le respect du format Proof par le Worker IA réel n'a pas été testé.

## Tests

```bash
node adaptive-engine/tests.js
node adaptive-engine/integration-tests.js
node --test tests/profiles.test.cjs tests/proof.test.cjs
node scripts/validate-content.cjs
```
