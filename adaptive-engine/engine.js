/* MathEvo Adaptive Engine v0.2 — fonctions pures, sans réseau, interface ni IA.
   Les règles et leurs limites sont décrites dans adaptive-engine/README.md. */
(function (root) {
  "use strict";

  const DAY = 86400000;
  const VALID_LEVELS = ["unassessed", "emerging", "developing", "proficient", "secure"];
  const ERROR_TYPES = ["calcul", "raisonnement", "cours", "rigueur"];
  // « recall » : flashcards et automatismes. Ils pilotent les révisions mais ne prouvent pas la maîtrise.
  const SOURCES = ["exercise", "diagnostic", "proof", "exam", "colle", "recall", "legacy"];
  const REVIEW_LADDER = [1, 3, 7, 16, 35, 75];
  const MASTERY_WINDOW = 8;
  const RETENTION_GAP_DAYS = 2;

  function createProfile(options) {
    const input = options || {};
    return {
      schemaVersion: 1,
      curriculumVersion: input.curriculumVersion || "linear-maps-l1-v0.1",
      createdAt: input.createdAt || new Date().toISOString(),
      attempts: [],
      reviews: {},
      metadata: { locale: "fr-FR" }
    };
  }

  function validateAttempt(attempt, competencies) {
    if (!attempt || typeof attempt !== "object") throw new TypeError("Une tentative structurée est requise.");
    if (!competencies.some(item => item.id === attempt.competencyId)) {
      throw new Error("Compétence inconnue : " + String(attempt.competencyId));
    }
    if (typeof attempt.itemId !== "string" || !attempt.itemId.trim()) throw new TypeError("itemId doit être une chaîne non vide.");
    if (typeof attempt.correct !== "boolean") throw new TypeError("correct doit être un booléen.");
    if (typeof attempt.independent !== "boolean") throw new TypeError("independent doit être un booléen.");
    const hintLevel = attempt.hintLevel == null ? 0 : attempt.hintLevel;
    if (!Number.isInteger(hintLevel) || hintLevel < 0) throw new TypeError("hintLevel doit être un entier positif ou nul.");
    if (attempt.transfer != null && typeof attempt.transfer !== "boolean") throw new TypeError("transfer doit être un booléen.");
    if (attempt.errorTags != null && (!Array.isArray(attempt.errorTags) || !attempt.errorTags.every(tag => typeof tag === "string"))) {
      throw new TypeError("errorTags doit être un tableau de chaînes.");
    }
    if (attempt.source != null && !SOURCES.includes(attempt.source)) throw new TypeError("source inconnue : " + String(attempt.source));
  }

  function normalizeAttempt(attempt) {
    const hintLevel = attempt.hintLevel == null ? 0 : attempt.hintLevel;
    const normalized = {
      competencyId: attempt.competencyId,
      itemId: attempt.itemId.trim(),
      correct: attempt.correct,
      independent: attempt.independent && hintLevel === 0,
      hintLevel,
      transfer: attempt.transfer === true,
      errorTags: [...new Set(attempt.errorTags || [])],
      timestamp: attempt.timestamp || new Date().toISOString()
    };
    if (Number.isNaN(Date.parse(normalized.timestamp))) throw new TypeError("timestamp doit être une date ISO valide.");
    if (attempt.source) normalized.source = attempt.source;
    if (typeof attempt.difficulty === "string") normalized.difficulty = attempt.difficulty;
    if (attempt.verifiedBy === "ai-confirmed") normalized.verifiedBy = "ai-confirmed";
    return normalized;
  }

  function recordAttempt(profile, attempt, competencies) {
    if (!profile || !Array.isArray(profile.attempts)) throw new TypeError("Profil MathEvo invalide.");
    validateAttempt(attempt, competencies);
    return { ...profile, attempts: [...profile.attempts, normalizeAttempt(attempt)] };
  }

  const byTime = (a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp);
  const dayKey = timestamp => {
    const d = new Date(timestamp);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  };
  const distinct = values => new Set(values).size;

  function getEvidence(profile, competencyId) {
    const all = profile.attempts.filter(item => item.competencyId === competencyId).slice().sort(byTime);
    const attempts = all.filter(item => item.source !== "recall");
    const correct = attempts.filter(item => item.correct);
    const independentCorrect = correct.filter(item => item.independent);
    return {
      attempts,
      recallCount: all.length - attempts.length,
      total: attempts.length,
      correct: correct.length,
      independentCorrect: independentCorrect.length,
      transferCorrect: correct.filter(item => item.transfer).length,
      distinctItems: distinct(correct.map(item => item.itemId)),
      independentItems: distinct(independentCorrect.map(item => item.itemId)),
      distinctDays: distinct(correct.map(item => dayKey(item.timestamp))),
      latest: attempts.length ? attempts[attempts.length - 1] : null,
      verifiedByAi: attempts.filter(item => item.verifiedBy === "ai-confirmed").length,
      errorTags: [...new Set(attempts.flatMap(item => item.errorTags || []))]
    };
  }

  // Rétention différée : réussites autonomes sans échec intercalé, espacées d'au moins RETENTION_GAP_DAYS.
  function hasDurableEvidence(attempts) {
    let lastFailure = -1;
    attempts.forEach((item, index) => { if (!item.correct) lastFailure = index; });
    const wins = attempts.slice(lastFailure + 1).filter(item => item.correct && item.independent);
    if (wins.length < 2 || distinct(wins.map(item => item.itemId)) < 2) return false;
    const first = Date.parse(wins[0].timestamp);
    return wins.some(item => Date.parse(item.timestamp) - first >= RETENTION_GAP_DAYS * DAY &&
      (item.transfer || item.difficulty === "Intermédiaire" || item.difficulty === "Avancé"));
  }

  function estimateMastery(profile, competencyId) {
    const evidence = getEvidence(profile, competencyId);
    let level = "unassessed";
    if (evidence.total) {
      const recent = evidence.attempts.slice(-MASTERY_WINDOW);
      const rate = recent.filter(item => item.correct).length / recent.length;
      const autonomous = distinct(recent.filter(item => item.correct && item.independent).map(item => item.itemId));
      // Un échec récent, avec ou sans aide, rend la notion fragile.
      if (rate < 0.5 || !evidence.latest.correct) level = "emerging";
      else if (autonomous >= 2 && evidence.latest.correct) level = "proficient";
      else level = "developing";
      if (level === "proficient" && hasDurableEvidence(evidence.attempts)) level = "secure";
    }
    return {
      competencyId,
      level,
      evidence,
      confidence: evidence.total === 0 ? "none" :
        evidence.total < 3 ? "low" :
        evidence.total < 5 ? "moderate" : "higher"
    };
  }

  /* Une journée de travail compte une seule fois : dix cartes réussies à la suite
     ne doivent pas repousser la révision de la notion de plusieurs mois. */
  function computeReview(profile, competencyId) {
    const attempts = profile.attempts.filter(item => item.competencyId === competencyId).slice().sort(byTime);
    if (!attempts.length) return null;
    const days = new Map();
    attempts.forEach(item => {
      const key = dayKey(item.timestamp);
      if (!days.has(key)) days.set(key, []);
      days.get(key).push(item);
    });
    let step = 0, due = 0, interval = 0, quality = 1;
    for (const items of days.values()) {
      const at = Date.parse(items[items.length - 1].timestamp);
      const graded = items.filter(item => item.source !== "recall");
      let outcome;
      if (graded.length) {
        outcome = graded.some(item => !item.correct) ? "fail" : graded.some(item => !item.independent) ? "assisted" : "success";
      } else {
        const mean = items.reduce((sum, item) => sum + (item.correct ? (item.independent ? 1 : 0.5) : 0), 0) / items.length;
        outcome = mean < 0.5 ? "fail" : mean < 0.85 ? "assisted" : "success";
      }
      if (outcome === "fail") { step = 0; interval = 1; quality = 1; due = at + DAY; }
      else if (outcome === "assisted") { interval = Math.min(3, REVIEW_LADDER[Math.max(1, step)]); quality = 2; due = at + interval * DAY; }
      else {
        quality = 3;
        // Une réussite très en avance sur l'échéance ne fait pas progresser l'espacement.
        const early = due && at < due - Math.max(DAY / 2, interval * DAY * 0.25);
        if (!early) {
          step = Math.min(REVIEW_LADDER.length, step + 1);
          interval = REVIEW_LADDER[step - 1];
          due = at + interval * DAY;
        }
      }
    }
    return { dueAt: new Date(due).toISOString(), interval, repetitions: step, lastQuality: quality };
  }

  function getPrerequisiteBlockers(profile, competency, competencies) {
    const byId = Object.fromEntries(competencies.map(item => [item.id, item]));
    return (competency.prerequisites || [])
      .map(id => byId[id])
      .filter(Boolean)
      .map(item => estimateMastery(profile, item.id))
      .filter(result => !["proficient", "secure"].includes(result.level));
  }

  /* Liste ordonnée des actions utiles : révisions échues, notions fragiles, notions en cours,
     notions nouvelles du niveau choisi, puis consolidation des notions acquises. */
  function rankRecommendations(profile, competencies, options) {
    const settings = options || {};
    const now = settings.now ? new Date(settings.now).getTime() : Date.now();
    const scope = settings.scope ? new Set(settings.scope) : new Set(competencies.map(item => item.id));
    const byId = Object.fromEntries(competencies.map(item => [item.id, item]));
    const mastery = Object.fromEntries(competencies.map(item => [item.id, estimateMastery(profile, item.id)]));
    const ranked = [], seen = new Set();
    const push = entry => {
      if (seen.has(entry.competencyId)) return;
      seen.add(entry.competencyId);
      ranked.push({ ...entry, mastery: mastery[entry.competencyId] });
    };

    competencies
      .map(item => ({ id: item.id, review: profile.reviews && profile.reviews[item.id] }))
      .filter(item => item.review && Date.parse(item.review.dueAt) <= now)
      .sort((a, b) => Date.parse(a.review.dueAt) - Date.parse(b.review.dueAt))
      .forEach(item => push({
        type: "spaced-review",
        competencyId: item.id,
        reason: "Cette compétence doit être réactivée : sa révision est arrivée à échéance."
      }));

    // Un prérequis bloque s'il est fragile, ou s'il n'est pas évalué alors que la cible est fragile ou fait partie d'un départ de zéro.
    const blockerOf = (competency, targetLevel) => (competency.prerequisites || []).find(id => {
      const level = mastery[id] && mastery[id].level;
      if (level === "emerging") return true;
      return level === "unassessed" && (targetLevel === "emerging" || scope.has(id));
    });
    const rootBlocker = id => {
      let current = id;
      const visited = new Set([id]);
      for (;;) {
        const next = blockerOf(byId[current], mastery[current].level);
        if (!next || visited.has(next)) return current;
        visited.add(next);
        current = next;
      }
    };

    ["emerging", "developing"].forEach(level => {
      competencies.filter(item => mastery[item.id].level === level).forEach(item => {
        const blocker = level === "emerging" ? rootBlocker(item.id) : item.id;
        if (blocker !== item.id) {
          push({
            type: "prerequisite-repair",
            competencyId: blocker,
            targetCompetencyId: item.id,
            reason: "La compétence cible dépend d'un prérequis qui n'est pas encore suffisamment maîtrisé."
          });
        }
        push({
          type: "practice",
          competencyId: item.id,
          reason: level === "emerging"
            ? "Tes dernières tentatives montrent que cette compétence est fragile."
            : "La maîtrise n'est pas encore stable : il manque des réussites autonomes sur des exercices différents."
        });
      });
    });

    competencies
      .filter(item => scope.has(item.id) && mastery[item.id].level === "unassessed" && !blockerOf(item, "unassessed"))
      .forEach(item => push({
        type: "diagnostic",
        competencyId: item.id,
        reason: "Il manque des preuves pour estimer cette compétence : commencer par un diagnostic court."
      }));

    competencies
      .filter(item => mastery[item.id].level === "proficient")
      .forEach(item => push({
        type: "retention-check",
        competencyId: item.id,
        reason: "Compétence acquise : une réussite autonome quelques jours plus tard montrera qu'elle est durable."
      }));

    return ranked;
  }

  function recommendNext(profile, competencies, options) {
    return rankRecommendations(profile, competencies, options)[0] || {
      type: "consolidation",
      competencyId: null,
      reason: "Aucune action prioritaire pour le moment. Proposer un problème de synthèse inédit."
    };
  }

  function setReviewDue(profile, competencyId, dueAt, competencies) {
    if (!competencies.some(item => item.id === competencyId)) throw new Error("Compétence inconnue : " + competencyId);
    if (Number.isNaN(Date.parse(dueAt))) throw new TypeError("dueAt doit être une date valide.");
    return {
      ...profile,
      reviews: { ...(profile.reviews || {}), [competencyId]: { dueAt: new Date(dueAt).toISOString() } }
    };
  }

  function getLearnerOverview(profile, competencies) {
    return competencies.map(competency => estimateMastery(profile, competency.id));
  }

  const api = Object.freeze({
    version: "0.2.0",
    VALID_LEVELS,
    ERROR_TYPES,
    SOURCES,
    REVIEW_LADDER,
    RETENTION_GAP_DAYS,
    createProfile,
    validateAttempt,
    normalizeAttempt,
    recordAttempt,
    getEvidence,
    estimateMastery,
    computeReview,
    getPrerequisiteBlockers,
    rankRecommendations,
    recommendNext,
    setReviewDue,
    getLearnerOverview
  });
  root.MathEvoAdaptiveEngine = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
