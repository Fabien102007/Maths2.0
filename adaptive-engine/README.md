# MathEvo Adaptive Learning — v0.2

Le moteur estime la maîtrise de chaque notion à partir de preuves datées et explique chaque recommandation. Il n'est pas un chatbot et n'appelle aucune IA.

## Architecture

| Fichier | Rôle |
| --- | --- |
| `engine.js` | Fonctions pures : preuves, niveaux de maîtrise, révisions espacées, priorités. |
| `mathevo-adapter.js` | Lien avec le catalogue et l'état local : migration, choix de l'exercice, indicateurs. |
| `proof.js` | Format du bilan MathEvo Proof demandé à l'IA et lecture prudente de la réponse. |
| `../adaptive-ui.js` | Affichage : tableau de bord, maîtrise, causes d'erreur, résultats d'examens et de colles, bilan progressif. |
| `competencies.js` | Graphe fin du pilote « applications linéaires ». **Non branché** : les exercices ne sont pas encore étiquetés par sous-compétence. |

La granularité actuelle est la notion du catalogue (`TOPICS`), avec ses prérequis.

## Données

`state.adaptive` (dans `maths4_studio_v1`, donc inclus dans l'export et l'import) :

```json
{ "version": 1, "enabled": true, "level": "L1", "migratedAt": 0, "events": [] }
```

Un évènement contient : notion, exercice ou activité, réussite, autonomie, nombre d'indices, causes d'erreur (`calcul`, `raisonnement`, `cours`, `rigueur`), source (`exercise`, `diagnostic`, `proof`, `exam`, `colle`, `recall`, `legacy`), difficulté, date. Au maximum 3000 évènements sont conservés. `state.assist` mémorise les indices et corrections consultés avant l'auto-évaluation.

La migration reprend une seule fois `attempts[...].history` et le diagnostic existant. Les anciennes données ne sont ni supprimées ni réécrites. La migration d'anciennes tentatives ne sait pas si un indice avait été utilisé.

## Règles de maîtrise (seuils initiaux, à calibrer avec des étudiants)

- **Non évaluée** : aucune tentative notée.
- **Fragile** : moins de 50 % de réussite sur les 8 dernières tentatives, ou dernière tentative échouée.
- **En cours** : des réussites, mais pas encore assez d'autonomie.
- **Acquise** : au moins deux exercices différents réussis seul parmi les 8 dernières tentatives, et dernière tentative réussie.
- **Maîtrisée durablement** : acquise, avec depuis le dernier échec des réussites autonomes sur deux exercices différents, dont une au moins 48 h après la première, sur un exercice intermédiaire ou avancé, ou via un examen, une colle ou un bilan Proof.

Une réussite après indice n'est pas autonome. Une correction consultée compte comme une aide, sauf si l'étudiant déclare avoir terminé sa démarche avant de l'ouvrir. Les flashcards et automatismes (`recall`) pilotent les révisions mais ne prouvent pas la maîtrise.

## Révisions

Échelle : 1, 3, 7, 16, 35, 75 jours. Une journée compte une seule fois. Un échec remet à 1 jour ; une réussite aidée donne au plus 3 jours ; une réussite très en avance ne repousse pas l'échéance.

## Priorités

1. Révisions échues, y compris les notions maîtrisées.
2. Notions fragiles, en remontant d'abord à un prérequis fragile ou non évalué.
3. Notions en cours.
4. Nouvelles notions du niveau choisi dont les prérequis sont prêts.
5. Vérification de la rétention des notions acquises.

L'exercice proposé adapte la difficulté (deux réussites autonomes : plus difficile ; deux échecs : plus facile), évite les exercices faits le jour même et respecte la règle Premium sur les exercices avancés.

## MathEvo Proof

1. **Retranscription seule** de la photo, avec `[illisible]` et `[ambigu : a ou b]`.
2. **Confirmation par l’étudiant** : aucune analyse tant qu’un marqueur subsiste ; toute modification redemande la confirmation.
3. **Analyse du texte confirmé**, sans la photo, avec un statut et un critère par ligne (`LIGNES`), puis `PREMIERE_ERREUR`, `EXPLICATION`, `INDICE_1`, `INDICE_2`, `CORRECTION`, `REDACTION`, `PROFIL`.

L’application refuse une réponse qui ne couvre pas chaque ligne, se contredit (première erreur, verdict), conteste sans justification ou repose sur un doute de lecture. Ces contrôles ne vérifient pas la justesse mathématique de l’IA. Le profil n’est modifié qu’après confirmation de l’étudiant.
## Limites

- La plupart des niveaux reposent sur l'auto-évaluation de l'étudiant.
- Les seuils ne sont pas validés pédagogiquement.
- Le profil reste sur l'appareil tant que la synchronisation cloud est désactivée.
- Le respect du format Proof par le Worker IA réel n'a pas été testé (le code de ce Worker n'est pas dans le dépôt).

## Tests

```bash
node adaptive-engine/tests.js
node adaptive-engine/integration-tests.js
node --test tests/proof.test.cjs
node scripts/validate-content.cjs
```
