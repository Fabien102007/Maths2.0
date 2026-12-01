/* Réglages du moteur adaptatif. Ce sont des valeurs de départ, NON calibrées sur de vrais étudiants.
   Chaque fonction du moteur accepte un objet de réglages différent, ce qui permet de les tester. */
(function (root) {
  "use strict";

  const DEFAULTS = {
    // Maîtrise
    masteryWindow: 8,        // tentatives récentes prises en compte pour le niveau
    retentionGapDays: 2,     // délai minimal pour parler de maîtrise durable
    // Estimation indicative du niveau (entre 0 et 1)
    estimate: {
      recencyDecay: 0.82,    // poids multiplié à chaque tentative plus ancienne
      priorWeight: 1.5,      // poids d'un a priori à 0,5 : une réussite isolée reste prudente
      difficultyWeight: { "Facile": 0.8, "Intermédiaire": 1, "Avancé": 1.2 },
      sourceWeight: { exercise: 1, diagnostic: 0.8, legacy: 0.7, proof: 1.2, exam: 1.2, colle: 1.2 }
    },
    // Répétition espacée (en jours)
    review: {
      firstInterval: 1,
      secondInterval: 3,
      growth: 2.3,               // allongement après une réussite autonome à l'échéance
      maxInterval: 120,
      lapseFactor: 0.35,         // part de stabilité conservée après un oubli
      lapsePenalty: 0.15,        // chaque oubli passé ralentit l'allongement
      minGrowth: 1.3,
      assistedMaxInterval: 3,
      assistedFactor: 0.8,
      earlyTolerance: 0.25,      // part de l'intervalle : avant cela, la réussite est « en avance »
      recurringErrorFactor: 0.7  // intervalle raccourci tant qu'une erreur se répète
    },
    // Erreurs récurrentes
    errors: {
      window: 6,                 // dernières tentatives notées d'une notion
      minimum: 2,                // occurrences à partir desquelles une erreur est récurrente
      clearedAfter: 2            // réussites autonomes consécutives qui la lèvent
    },
    // Priorités des recommandations
    priority: {
      due: 100,
      overdueMax: 25,
      fragile: 70,
      developing: 50,
      diagnostic: 30,
      retention: 22,
      repair: 12,
      perBlocked: 5,
      blockedMax: 25,
      recurringError: 15,
      oldGap: 10,
      oldGapDays: 21,
      goal: 30,
      goalDeadline: 15,
      deadlineDays: 30,
      nearlyThere: 8,
      sameTopicToday: 3,         // au-delà, on varie les notions
      variety: 55
    },
    // Difficulté
    difficulty: { successesToRaise: 2, failuresToLower: 2 }
  };

  const isObject = value => !!value && typeof value === "object" && !Array.isArray(value);
  const merge = (base, override) => Object.fromEntries(Object.keys(base).map(key => {
    const value = override ? override[key] : undefined;
    if (isObject(base[key])) return [key, merge(base[key], value)];
    return [key, Number.isFinite(value) ? value : base[key]];
  }));

  const api = Object.freeze({ create: override => merge(DEFAULTS, override), defaults: merge(DEFAULTS) });
  root.MathEvoAdaptiveParams = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
