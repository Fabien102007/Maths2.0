# MathEvo — Learning Studio

## Présentation
MathEvo est une application web progressive (PWA) en français pour apprendre, pratiquer et visualiser les mathématiques du lycée à l'université.

- La racine du site (\`index.html\`) présente le produit.
- \`app.html\` ouvre directement l'espace de travail.
- \`landing.html\` est la copie de la page de présentation.
- Le manifeste PWA ouvre l'espace de travail lorsqu'un utilisateur lance l'application installée.

## Contenu pédagogique actuel
- **26 notions** réparties en Analyse et Algèbre, du lycée à L2 et avec des prolongements d'approfondissement.
- **121 exercices** classés par thème et difficulté, avec énoncés, indices et corrections affichées en étapes.
- **64 flashcards** pour le rappel actif.
- **14 visualisations interactives** : suites, limites, continuité, dérivation, intégrales, développements limités, injectivité, déterminants, Gram–Schmidt, Fourier, trigonométrie, valeurs propres, surfaces 3D et exponentielle complexe.
- **7 vidéos Manim** placées dans les cours concernés et sous les expériences du labo (description dans `videos.js`).
- Parcours de révision espacée, suivi de progression, sauvegarde locale, import et export JSON, tuteur IA facultatif.

Les corrections sont structurées dans l'interface à partir des réponses rédigées ; leur exactitude mathématique et leur niveau de détail doivent encore faire l'objet d'une relecture pédagogique indépendante avant une commercialisation.

## Navigation et expérience
- Les cours sont organisés par domaine, niveau et notion.
- Chaque fiche de cours distingue définitions, propriétés, théorèmes/démonstrations, exemple, méthodes et erreurs classiques.
- Les prérequis permettent de naviguer directement vers les notions nécessaires.
- Les exercices proposent deux indices ou plus et une correction découpée en étapes.
- Les niveaux Terminale, L1, L2 et approfondissement sont accessibles dans les sélecteurs lorsqu'ils contiennent du contenu.

## Déploiement GitHub Pages
1. Publier la branche principale à la racine du dépôt.
2. Conserver à la racine les ressources \`data.js\`, \`curriculum.js\`, \`app.js\`, \`style.css\`, \`config.js\` et \`sw.js\`.
3. Après déploiement, recharger avec Ctrl+F5 si une ancienne version reste en cache.
4. Vérifier le workflow GitHub Actions et tester les parcours sur ordinateur et mobile.

## Comptes, synchronisation et paiements
L'interface de compte et le pont Supabase/Cloudflare sont préparés dans le dépôt, mais les comptes et la synchronisation restent désactivés dans \`config.js\`. Aucun paiement ni abonnement n'est actif. Les offres et tarifs visibles sont des propositions, pas une vente disponible.

Ne jamais placer une clé service-role Supabase, une clé secrète Stripe ou un secret webhook dans le code client ou dans le dépôt.

## Données et confidentialité
La progression, les tentatives, les révisions et les brouillons sont stockés dans le navigateur via \`localStorage\`. Ils ne sont pas synchronisés entre appareils et peuvent être perdus si le stockage du navigateur est effacé.

Le tuteur IA transmet les messages et, le cas échéant, les images au Worker Cloudflare configuré. Le fournisseur de modèle, les durées de conservation et les modalités de traitement doivent être confirmés dans la configuration réelle et dans les conditions des prestataires.

Consulter :
- [Politique de confidentialité](privacy.html)
- [Mentions légales](legal.html)

## Conditions à satisfaire avant commercialisation
- Tester chaque parcours et chaque bouton dans les navigateurs et appareils cibles.
- Faire relire les cours, exercices, corrections et animations par un enseignant ou un spécialiste.
- Vérifier les quatre fichiers vidéo avec ffprobe (résolution, fréquence d'images, durée, poids) avant toute mention de qualité 4K/60 FPS.
- Compléter les mentions légales, la politique de confidentialité, les coordonnées de contact et les informations relatives aux sous-traitants.
- Définir le support utilisateur, les conditions d'utilisation et les modalités de traitement des demandes de suppression.
- Configurer et tester comptes/synchronisation si ces fonctions sont proposées au lancement.
- Définir les offres et le paiement seulement après validation du produit et de ses obligations.

Cette version est une bêta technique avancée, mais pas encore prête pour une ouverture publique large ni une commercialisation. Suivre la [checklist de préparation à la bêta](BETA_LAUNCH_CHECKLIST.md). Le déploiement technique ne vaut pas validation pédagogique, juridique ou commerciale.

## Organisation du code

| Fichier | Responsabilité |
| --- | --- |
| `app.js` | Vues, navigation, cours, exercices, révisions, tuteur. |
| `math-render.js` | Rendu des textes et des formules. |
| `lab-loader.js`, `lab/` | Labo visuel chargé à la demande : calculs (`math.js`), moteur 2D/3D (`plot.js`), interface (`shell.js`), expériences. |
| `store.js` | Sauvegarde locale, copies de secours, règle de synchronisation. |
| `account.js` | Comptes, abonnement, synchronisation. |
| `adaptive-engine/`, `adaptive-ui.js` | Parcours adaptatif et bilans Proof. |
| `backend/` | Worker de paiement et schéma SQL (déploiement séparé). |

`app-notebook.html` et `landing.html` ne sont plus que des redirections. Après toute modification d'un fichier, mettre à jour son numéro de version dans `app.html` et `sw.js` (le contrôle qualité vérifie leur cohérence).

## Tests

```bash
node scripts/validate-content.cjs
node adaptive-engine/tests.js
node adaptive-engine/integration-tests.js
node --test tests/unit.test.cjs tests/account.test.cjs tests/proof.test.cjs tests/lab.test.cjs
```

Parcours navigateur : servir le dépôt sur `localhost`, puis ouvrir `/tests/e2e.html` (refuse tout autre hôte ; l'IA est simulée). Ils ne sont pas lancés par la CI.

## Contenus et MathEvo Proof

`course-revisions.js` et `exercise-revisions.js` contiennent la version de référence des démonstrations, contre-exemples, difficultés et nouveaux exercices ; ils sont chargés après les données d’origine. `proof-flow.js` gère la retranscription et sa confirmation, `tutor.js` les consignes du tuteur. MathEvo Proof reste en **bêta non validée** : voir `tests/proof-cases/README.md`.

## Tuteur, diagnostic et langues

- **Diagnostic ciblé** (`skills.js`, `skills-ui.js`) : six chapitres découpés en étapes, 38 questions corrigées automatiquement. Une bonne réponse ne vaut pas maîtrise. À faire relire par un enseignant.
- **Tuteur** (`tutor.js`, `tutor-tools.js`) : messages d'erreur, verdict « résultat / raisonnement », contrôle numérique des calculs annoncés par l'IA (ce n'est pas une preuve). Le serveur en ligne n'est pas dans ce dépôt ; une proposition non déployée est décrite dans `backend/TUTEUR.md`.
- **Langues** : seule la langue des explications du tuteur se choisit (français ou anglais, `state.prefs.tutorLanguage`). Pour la suite, garder quatre réglages indépendants : langue de l'interface, langue des explications, langue des contenus, programme (`state.adaptive.level`). L'interface et les contenus sont encore écrits en français dans le code ; les identifiants de notions, d'exercices et de questions sont indépendants de la langue et doivent le rester.

```bash
node --test tests/unit.test.cjs tests/account.test.cjs tests/proof.test.cjs tests/lab.test.cjs tests/profiles.test.cjs tests/tutor.test.cjs
```
