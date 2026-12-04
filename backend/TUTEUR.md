# Serveur du tuteur IA

`tutor-worker.js` est la version corrigée du Worker `shiny-credit-68ac`. **La modifier ici ne la déploie pas.**

- Secrets : `OPENAI_API_KEY`, `TUTOR_INTERNAL_SECRET`. Variables : `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `ALLOWED_ORIGIN`, `OPENAI_MODEL` (facultatif).
- Liaison de service `BILLING` vers `mathevo-billing`.
- Compte gratuit : 20 messages (compteur dans Supabase). MathEvo Proof : Premium.
- `ALLOWED_ORIGIN` est **obligatoire** (origine du site, sans chemin) : sans elle, le navigateur est bloqué par CORS.
- Les fonctions SQL `reserve_ai_message` / `release_ai_message` et la table `ai_message_usage` sont dans `schema.sql` (réservées à `service_role`). Exécuter ce fichier dans Supabase, puis vérifier qu'un compte connecté ne peut pas appeler `rpc/reserve_ai_message`.
- Limite de débit : créer une liaison « Rate Limiting » nommée `TUTOR_RATE_LIMITER` (ex. 10 requêtes / 60 s par utilisateur) dans la configuration Cloudflare du Worker. Sans liaison, aucune limite supplémentaire n'est appliquée.
