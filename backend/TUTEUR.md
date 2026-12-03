# Serveur du tuteur IA

`tutor-worker.js` est une **proposition non déployée**. Le Worker actuellement en ligne n'est pas dans ce dépôt et son comportement n'est connu que de l'extérieur : il refuse les requêtes sans connexion.

## Avant tout remplacement

1. Copie le code du Worker actuel dans un endroit sûr, **sans aucune clé**.
2. Compare : il fait peut-être des choses que cette proposition ne fait pas (autre route, crédits par utilisateur, appel au serveur de paiement, autre format de réponse).
3. Déploie d'abord sous un **autre nom de Worker**, et teste avant de changer `MATHS4_AI_ENDPOINT` dans `app.html`.

Contrat avec l'application : `POST /api/tutor` avec `{ mode, text, messages, image }` et un jeton Supabase ; réponse `{ reply }`, ou `{ error, code }` en cas de refus.

## Réglages

| Nom | Type | Rôle |
| --- | --- | --- |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | variable | Vérifier la connexion |
| `SUPABASE_SERVICE_ROLE_KEY` | secret | Lire l'abonnement |
| `OPENAI_API_KEY` | secret | Appeler le modèle |
| `OPENAI_MODEL` | variable | Modèle choisi (il doit lire les images pour les photos) |
| `ALLOWED_ORIGIN` | variable | Origine du site, par exemple `https://fabien102007.github.io` |
| `USAGE` | liaison KV | Compteurs journaliers |
| `PREMIUM_DAILY_LIMIT` | variable, 40 | Messages par jour et par abonné |
| `FREE_DAILY_LIMIT` | variable, **0** | 0 : réservé à Premium. Une valeur positive ouvre un essai gratuit (texte seulement) |
| `GLOBAL_DAILY_LIMIT` | variable, 300 | Plafond pour l'ensemble du service |
| `MAX_OUTPUT_TOKENS` | variable, 2000 | Longueur maximale d'une réponse |

Les valeurs par défaut sont des points de départ, pas une étude de coût.

## Coûts

- Chaque message accepté est un appel payant à OpenAI. Le pire cas quotidien est environ `GLOBAL_DAILY_LIMIT` × coût d'un long message.
- Fixe aussi un **budget ou plafond chez OpenAI** et désactive la recharge automatique : les compteurs KV ne sont pas atomiques.
- Cloudflare KV a une offre gratuite limitée, notamment en écritures par jour. Ce Worker écrit deux compteurs par message : vérifie les limites en vigueur avant d'ouvrir le service.

## Ce que cette proposition ne fait pas

Pas de journal de conversations, pas de modération dédiée, pas de crédits achetés à l'unité, pas de plafond de dépense en euros.

## Vérification

`node --test tests/tutor.test.cjs` simule Supabase, KV et OpenAI. **Cela ne prouve pas que le vrai service fonctionne.**
