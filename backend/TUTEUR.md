# Serveur du tuteur IA

`tutor-worker.js` est la version corrigée du Worker `shiny-credit-68ac`. **La modifier ici ne la déploie pas.**

- Secrets : `OPENAI_API_KEY`, `TUTOR_INTERNAL_SECRET`. Variables : `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `ALLOWED_ORIGIN`, `OPENAI_MODEL` (facultatif).
- Liaison de service `BILLING` vers `mathevo-billing`.
- Compte gratuit : 20 messages (compteur dans Supabase). MathEvo Proof : Premium.
- Les fonctions SQL `reserve_ai_message` et `release_ai_message` ne sont pas dans ce dépôt.
