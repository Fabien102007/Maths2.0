# Cas de référence de MathEvo Proof

**État au 1er décembre 2026 : aucun test réel n'a été exécuté. MathEvo Proof n'est pas déclaré fonctionnel.**

Les tests automatiques (`tests/proof.test.cjs`) utilisent des réponses d'IA écrites à la main. Ils vérifient la lecture et les contrôles de cohérence de l'application, **pas** la capacité de l'IA à lire une écriture ou à juger une preuve.

## Protocole de test réel (consomme des crédits IA)

1. Pour chacun des 7 cas de `cases.json`, recopier à la main les lignes `lines` sur papier. Pour le cas 07, suivre la consigne `handwriting`.
2. Dans MathEvo, avec un compte Premium, ouvrir un exercice quelconque et utiliser le parcours Proof. L'énoncé affiché par l'exercice sera joint : pour un test fidèle, ajouter l'énoncé du cas (`question`) en première ligne de la copie, puis le retirer de la retranscription avant confirmation, ou appeler le service avec le même format que `proof-flow.js`.
3. Enregistrer la réponse brute de retranscription dans `<id>.transcription.txt`, **avant** toute correction.
4. Corriger la retranscription pour qu'elle soit identique à `lines`, lancer l'analyse et enregistrer la réponse brute dans `<id>.analyse.txt` (onglet Réseau du navigateur, champ `reply`).
5. Lancer `node tests/proof-cases/evaluate.cjs <dossier>`.
6. Relire soi-même chaque explication et chaque correction : le script ne juge que le verdict, la ligne et le critère.

Répéter au moins trois fois chaque cas (les réponses varient), avec plusieurs écritures et des photos de qualité inégale. Ne pas publier de copies contenant des données personnelles dans le dépôt.

## Critère proposé avant de retirer la mention « bêta non validée »

Tous les cas réussis à chaque répétition, aucune retranscription inventée sans signalement, puis un jeu élargi d'au moins 30 copies réelles d'étudiants (avec leur accord) relues par un enseignant.
