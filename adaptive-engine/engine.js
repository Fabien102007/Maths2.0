/* MathEvo Adaptive Engine v0.3 — fonctions pures, sans réseau, interface ni IA.
   Les règles et leurs limites sont décrites dans adaptive-engine/README.md. */
(function (root) {
  "use strict";

  const load = (name, file) => root[name] || (typeof require === "function" ? require(file) : null);
  const PARAMS = load("MathEvoAdaptiveParams", "./params.js");
  const GRAPH = load("MathEvoGraph", "./graph.js");

  const DAY = 86400000;
  const VALID_LEVELS = ["unassessed", "emerging", "developing", "proficient", "secure"];
  // « raisonnement » désigne les erreurs de logique ; l'identifiant est conservé pour les anciennes données.
  const ERROR_TYPES = ["calcul", "raisonnement", "cours", "definition", "hypothese", "rigueur", "redaction"];
  // « recall » : flashcards et automatismes. Ils pilotent les révisions mais ne prouvent pas la maîtrise.
  const SOURCES = ["exercise", "diagnostic", "proof", "exam", "colle", "recall", "legacy"];
  const MIN_DURATION = 5, MAX_DURATION = 7200;

  const settingsOf = params => params ? PARAMS.create(params) : PARAMS.defaults;
  const isMastered = level => level === "proficient" || level === "secure";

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
    if (Number.isFinite(attempt.durationSec) && attempt.durationSec >= MIN_DURATION && attempt.durationSec <= MAX_DURATION) {
      normalized.durationSec = Math.round(attempt.durationSec);
    }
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
  const median = values => {
    if (!values.length) return null;
    const sorted = [...values].sort((a, b) => a - b), half = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[half] : Math.round((sorted[half - 1] + sorted[half]) / 2);
  };

  // Types d'erreur qui se répètent et que des réussites autonomes n'ont pas encore levés.
  function recurringFrom(graded, params) {
    const rules = params.errors;
    let streak = 0;
    for (let i = graded.length - 1; i >= 0 && graded[i].correct && graded[i].independent; i--) streak++;
    if (streak >= rules.clearedAfter) return [];
    const counts = {};
    graded.slice(-rules.window).forEach(item => (item.errorTags || []).forEach(tag => { counts[tag] = (counts[tag] || 0) + 1; }));
    return Object.entries(counts).filter(([, n]) => n >= rules.minimum).sort((a, b) => b[1] - a[1]).map(([tag]) => tag);
  }

  function getEvidence(profile, competencyId, params) {
    const settings = settingsOf(params);
    const all = profile.attempts.filter(item => item.competencyId === competencyId).slice().sort(byTime);
    const attempts = all.filter(item => item.source !== "recall");
    const correct = attempts.filter(item => item.correct);
    const independentCorrect = correct.filter(item => item.independent);
    const errorCounts = {};
    attempts.forEach(item => (item.errorTags || []).forEach(tag => { errorCounts[tag] = (errorCounts[tag] || 0) + 1; }));
    const durations = attempts.filter(item => Number.isFinite(item.durationSec));
    return {
      attempts,
      recallCount: all.length - attempts.length,
      total: attempts.length,
      correct: correct.length,
      failures: attempts.length - correct.length,
      assisted: correct.length - independentCorrect.length,
      independentCorrect: independentCorrect.length,
      transferCorrect: correct.filter(item => item.transfer).length,
      distinctItems: distinct(correct.map(item => item.itemId)),
      independentItems: distinct(independentCorrect.map(item => item.itemId)),
      distinctDays: distinct(correct.map(item => dayKey(item.timestamp))),
      latest: attempts.length ? attempts[attempts.length - 1] : null,
      lastWorkedAt: all.length ? all[all.length - 1].timestamp : null,
      verifiedByAi: attempts.filter(item => item.verifiedBy === "ai-confirmed").length,
      errorTags: Object.keys(errorCounts),
      errorCounts,
      recurringErrors: recurringFrom(attempts, settings),
      timedCount: durations.length,
      medianDurationSec: median(durations.map(item => item.durationSec))
    };
  }

  // Rétention différée : réussites autonomes sans échec intercalé, espacées d'au moins retentionGapDays.
  function hasDurableEvidence(attempts, params) {
    let lastFailure = -1;
    attempts.forEach((item, index) => { if (!item.correct) lastFailure = index; });
    const wins = attempts.slice(lastFailure + 1).filter(item => item.correct && item.independent);
    if (wins.length < 2 || distinct(wins.map(item => item.itemId)) < 2) return false;
    const first = Date.parse(wins[0].timestamp);
    return wins.some(item => Date.parse(item.timestamp) - first >= params.retentionGapDays * DAY &&
      (item.transfer || item.difficulty === "Intermédiaire" || item.difficulty === "Avancé"));
  }

  /* Estimation indicative entre 0 et 1 : moyenne pondérée (récence, difficulté, source), tirée vers 0,5
     tant que les preuves sont peu nombreuses. Ce n'est pas une probabilité de réussite calibrée. */
  function estimateScore(attempts, params) {
    if (!attempts.length) return null;
    const rules = params.estimate;
    let total = rules.priorWeight, sum = rules.priorWeight * 0.5;
    attempts.slice().reverse().forEach((item, age) => {
      const weight = Math.pow(rules.recencyDecay, age) * (rules.difficultyWeight[item.difficulty] || 1) * (rules.sourceWeight[item.source] || 1);
      total += weight;
      sum += weight * (item.correct ? (item.independent ? 1 : 0.5) : 0);
    });
    return sum / total;
  }

  function estimateMastery(profile, competencyId, params) {
    const settings = settingsOf(params);
    const evidence = getEvidence(profile, competencyId, params);
    let level = "unassessed";
    if (evidence.total) {
      const recent = evidence.attempts.slice(-settings.masteryWindow);
      const rate = recent.filter(item => item.correct).length / recent.length;
      const autonomous = distinct(recent.filter(item => item.correct && item.independent).map(item => item.itemId));
      // Un échec récent, avec ou sans aide, rend la notion fragile.
      if (rate < 0.5 || !evidence.latest.correct) level = "emerging";
      else if (autonomous >= 2) level = "proficient";
      else level = "developing";
      if (level === "proficient" && hasDurableEvidence(evidence.attempts, settings)) level = "secure";
    }
    return {
      competencyId,
      level,
      evidence,
      score: estimateScore(evidence.attempts, settings),
      // Une seule réussite autonome : encourageant, mais insuffisant pour conclure.
      isolatedSuccess: level !== "secure" && evidence.independentItems === 1,
      confidence: evidence.total === 0 ? "none" :
        evidence.total < 3 || evidence.distinctItems < 2 && evidence.correct ? "low" :
        evidence.total < 5 ? "moderate" : "higher"
    };
  }

  /* Répétition espacée fondée sur une « stabilité » en jours. Une journée de travail compte une seule fois.
     Réussite à l'échéance : l'intervalle s'allonge. Oubli : il se raccourcit, et revient à 1 jour pour
     réapprendre. Réussite très en avance : rien ne change, la révision n'apportait pas de preuve. */
  function computeReview(profile, competencyId, params) {
    const settings = settingsOf(params), rules = settings.review;
    const attempts = profile.attempts.filter(item => item.competencyId === competencyId).slice().sort(byTime);
    if (!attempts.length) return null;
    const days = new Map();
    attempts.forEach(item => {
      const key = dayKey(item.timestamp);
      if (!days.has(key)) days.set(key, []);
      days.get(key).push(item);
    });
    let stability = 0, interval = 0, due = 0, repetitions = 0, lapses = 0, quality = 1, last = 0;
    const graded = [];
    for (const items of days.values()) {
      const at = Date.parse(items[items.length - 1].timestamp);
      const marked = items.filter(item => item.source !== "recall");
      graded.push(...marked);
      let outcome;
      if (marked.length) {
        outcome = marked.some(item => !item.correct) ? "fail" : marked.some(item => !item.independent) ? "assisted" : "success";
      } else {
        const mean = items.reduce((sum, item) => sum + (item.correct ? (item.independent ? 1 : 0.5) : 0), 0) / items.length;
        outcome = mean < 0.5 ? "fail" : mean < 0.85 ? "assisted" : "success";
      }
      const shorten = recurringFrom(graded, settings).length ? rules.recurringErrorFactor : 1;
      const planned = value => Math.max(1, Math.min(rules.maxInterval, Math.round(value * shorten)));
      if (outcome === "fail") {
        if (stability >= rules.secondInterval) lapses++;
        stability = Math.max(rules.firstInterval, stability * rules.lapseFactor);
        repetitions = 0; quality = 1; interval = 1; due = at + DAY; last = at;
      } else if (outcome === "assisted") {
        stability = Math.max(rules.firstInterval, stability * rules.assistedFactor);
        quality = 2; interval = planned(Math.min(rules.assistedMaxInterval, Math.max(rules.secondInterval, stability)));
        due = at + interval * DAY; last = at;
      } else {
        quality = 3;
        if (due && at < due - Math.max(DAY / 2, interval * DAY * rules.earlyTolerance)) continue;
        const growth = Math.max(rules.minGrowth, rules.growth * (1 - rules.lapsePenalty * lapses));
        let next = !stability ? rules.firstInterval : stability < rules.secondInterval ? rules.secondInterval : stability * growth;
        // Réussir bien après l'échéance montre que le souvenir a tenu au moins ce temps-là.
        if (last && repetitions) next = Math.max(next, (at - last) / DAY);
        stability = Math.min(rules.maxInterval, next);
        repetitions++; interval = planned(stability); due = at + interval * DAY; last = at;
      }
    }
    return {
      dueAt: new Date(due).toISOString(), interval, repetitions, lastQuality: quality,
      stability: Math.round(stability * 10) / 10, lapses,
      lastReviewedAt: attempts[attempts.length - 1].timestamp
    };
  }

  function getPrerequisiteBlockers(profile, competency, competencies) {
    const byId = Object.fromEntries(competencies.map(item => [item.id, item]));
    return (competency.prerequisites || [])
      .map(id => byId[id])
      .filter(Boolean)
      .map(item => estimateMastery(profile, item.id))
      .filter(result => !isMastered(result.level));
  }

  /* Peut-on recommander un exercice avancé ? Il faut que chaque prérequis essentiel, direct ou indirect,
     soit au moins acquis. « fragile » signale un prérequis (essentiel ou utile) en difficulté. */
  function readiness(mastery, competencies, id) {
    const node = competencies.find(item => item.id === id) || {};
    const chain = GRAPH.ancestors(competencies, id);
    const missing = chain.filter(p => !isMastered(mastery[p] && mastery[p].level));
    const fragile = [...new Set([...chain, ...(node.useful || [])])].filter(p => mastery[p] && mastery[p].level === "emerging");
    return { advancedReady: missing.length === 0 && fragile.length === 0, missing, fragile };
  }

  const DAYS_FR = n => n + (n > 1 ? " jours" : " jour");

  /* Classe les actions utiles par un score additif. Chaque point ajouté a une raison affichable :
     révision échue, lacune, prérequis bloquant, erreur répétée, ancienneté, objectif, progression récente. */
  function rankRecommendations(profile, competencies, options) {
    const settings = options || {};
    const params = settingsOf(settings.params), weights = params.priority;
    const now = settings.now ? new Date(settings.now).getTime() : Date.now();
    const scope = settings.scope ? new Set(settings.scope) : new Set(competencies.map(item => item.id));
    const byId = Object.fromEntries(competencies.map(item => [item.id, item]));
    const mastery = Object.fromEntries(competencies.map(item => [item.id, estimateMastery(profile, item.id, settings.params)]));
    const dependents = GRAPH.dependentCounts(competencies);

    const goals = settings.goals || {};
    const goalIds = (goals.topics || []).filter(id => byId[id]);
    const goalPath = new Map();
    goalIds.forEach(goal => [goal, ...GRAPH.ancestors(competencies, goal)].forEach(id => { if (!goalPath.has(id)) goalPath.set(id, goal); }));
    const deadline = goals.date ? Date.parse(goals.date + "T23:59:59") : NaN;
    const daysLeft = Number.isNaN(deadline) ? null : Math.ceil((deadline - now) / DAY);
    const today = profile.attempts.filter(item => item.source !== "recall" && dayKey(item.timestamp) === dayKey(now));

    // Un prérequis essentiel bloque s'il est fragile, ou s'il n'est pas évalué alors que la cible
    // est fragile ou fait partie d'un départ de zéro. Un prérequis « utile » ne bloque que fragile.
    const blockerOf = (competency, targetLevel) => {
      const essential = (competency.prerequisites || []).find(id => {
        const level = mastery[id] && mastery[id].level;
        if (level === "emerging") return true;
        return level === "unassessed" && (targetLevel === "emerging" || scope.has(id));
      });
      if (essential) return essential;
      return targetLevel === "emerging" ? (competency.useful || []).find(id => mastery[id] && mastery[id].level === "emerging") : undefined;
    };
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

    const entries = new Map();
    const propose = (competencyId, type, factors, extra) => {
      const score = factors.reduce((sum, f) => sum + f.points, 0);
      const current = entries.get(competencyId);
      if (current && current.score >= score) return;
      entries.set(competencyId, { type, competencyId, score, factors, reason: factors[0].label, ...extra });
    };

    // Facteurs communs à toutes les actions sur une notion.
    const context = id => {
      const m = mastery[id], factors = [];
      if (goalPath.has(id)) {
        const goal = goalPath.get(id);
        factors.push({
          code: "goal", points: weights.goal,
          label: goal === id ? "C'est l'un de tes objectifs." : "Elle prépare ton objectif « " + (byId[goal].title || goal) + " »."
        });
        if (daysLeft !== null && daysLeft >= 0 && daysLeft <= weights.deadlineDays) {
          factors.push({ code: "deadline", points: weights.goalDeadline, label: "Ton échéance est dans " + DAYS_FR(daysLeft) + "." });
        }
      }
      if (m.evidence.recurringErrors.length) {
        factors.push({ code: "recurring", points: weights.recurringError, label: "Une même erreur revient dans tes dernières tentatives.", errorTags: m.evidence.recurringErrors });
      }
      if (today.length >= weights.sameTopicToday && today.slice(-weights.sameTopicToday).every(item => item.competencyId === id)) {
        factors.push({ code: "variety", points: -weights.variety, label: "Tu viens d'y consacrer plusieurs exercices : varier aide à retenir." });
      }
      return factors;
    };

    competencies.forEach(item => {
      const id = item.id, m = mastery[id];
      const review = profile.reviews && profile.reviews[id];
      if (review && Date.parse(review.dueAt) <= now) {
        const late = Math.floor((now - Date.parse(review.dueAt)) / DAY);
        propose(id, "spaced-review", [
          { code: "due", points: weights.due + Math.min(weights.overdueMax, late), label: "Cette compétence doit être réactivée : sa révision est arrivée à échéance" + (late > 0 ? " depuis " + DAYS_FR(late) : "") + "." },
          ...context(id)
        ]);
      }

      if (m.level === "emerging" || m.level === "developing") {
        const factors = [m.level === "emerging"
          ? { code: "fragile", points: weights.fragile, label: "Tes dernières tentatives montrent que cette compétence est fragile." }
          : { code: "developing", points: weights.developing, label: "La maîtrise n'est pas encore stable : il manque des réussites autonomes sur des exercices différents." }];
        if (dependents[id]) {
          factors.push({ code: "blocking", points: Math.min(weights.blockedMax, weights.perBlocked * dependents[id]), label: dependents[id] + " notion(s) du programme s'appuient sur elle." });
        }
        const idle = Math.floor((now - Date.parse(m.evidence.lastWorkedAt)) / DAY);
        if (idle >= weights.oldGapDays) factors.push({ code: "old", points: weights.oldGap, label: "Lacune ancienne : pas retravaillée depuis " + DAYS_FR(idle) + "." });
        if (m.level === "developing" && m.evidence.independentItems === 1 && m.evidence.latest.correct) {
          factors.push({ code: "momentum", points: weights.nearlyThere, label: "Progression récente : une autre réussite autonome peut la faire passer à « acquise »." });
        }
        factors.push(...context(id));
        const blocker = m.level === "emerging" ? rootBlocker(id) : id;
        if (blocker !== id) {
          // La réparation du prérequis hérite de l'urgence de la notion visée, et passe devant elle.
          const urgency = factors.reduce((sum, f) => sum + f.points, 0);
          propose(blocker, "prerequisite-repair", [
            { code: "repair", points: urgency + weights.repair, label: "« " + (byId[id].title || id) + " » dépend de ce prérequis, qui n'est pas encore suffisamment maîtrisé." }
          ], { targetCompetencyId: id });
          // La notion bloquée reste visible, mais loin derrière son prérequis.
          propose(id, "practice", factors.concat({ code: "blocked", points: -weights.developing, label: "Un prérequis est à consolider d'abord." }));
        } else propose(id, "practice", factors);
      } else if (m.level === "unassessed" && scope.has(id) && !blockerOf(item, "unassessed")) {
        propose(id, "diagnostic", [
          { code: "diagnostic", points: weights.diagnostic, label: "Il manque des preuves pour estimer cette compétence : commencer par un diagnostic court." },
          ...context(id)
        ]);
      } else if (m.level === "proficient") {
        // Vérifier la rétention le jour même n'apprendrait rien : on attend le délai minimal.
        const waited = (now - Date.parse(m.evidence.lastWorkedAt)) / DAY;
        if (waited >= params.retentionGapDays) {
          propose(id, "retention-check", [
            { code: "retention", points: weights.retention, label: "Compétence acquise : une réussite autonome quelques jours plus tard montrera qu'elle est durable." },
            ...context(id)
          ]);
        }
      }
    });

    const order = new Map(competencies.map((item, i) => [item.id, i]));
    return [...entries.values()]
      .sort((a, b) => b.score - a.score || order.get(a.competencyId) - order.get(b.competencyId))
      .map(entry => ({ ...entry, mastery: mastery[entry.competencyId], readiness: readiness(mastery, competencies, entry.competencyId) }));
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
    version: "0.3.0",
    VALID_LEVELS,
    ERROR_TYPES,
    SOURCES,
    createProfile,
    validateAttempt,
    normalizeAttempt,
    recordAttempt,
    getEvidence,
    estimateMastery,
    computeReview,
    getPrerequisiteBlockers,
    readiness,
    rankRecommendations,
    recommendNext,
    setReviewDue,
    getLearnerOverview
  });
  root.MathEvoAdaptiveEngine = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
