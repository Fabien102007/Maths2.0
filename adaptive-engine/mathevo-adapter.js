/* Adaptateur entre l'état local de MathEvo et le moteur adaptatif.
   Fonctions sans DOM ni réseau, testées par adaptive-engine/tests.js. */
(function (root) {
  "use strict";

  const engine = root.MathEvoAdaptiveEngine || (typeof require === "function" ? require("./engine.js") : null);
  const PARAMS = root.MathEvoAdaptiveParams || (typeof require === "function" ? require("./params.js") : null);
  const GRAPH = root.MathEvoGraph || (typeof require === "function" ? require("./graph.js") : null);
  const DAY = 86400000;
  const MAX_GOALS = 5;
  const MAX_EVENTS = 3000;
  const LEARNER_LEVELS = ["Terminale", "L1", "L2", "Sup", "Spé"];
  const DIFFICULTIES = ["Facile", "Intermédiaire", "Avancé"];
  const MASTERY_LABELS = {
    unassessed: "Non évaluée",
    emerging: "Fragile",
    developing: "En cours",
    proficient: "Acquise",
    secure: "Maîtrisée durablement"
  };
  const ERROR_LABELS = {
    calcul: "Erreur de calcul",
    raisonnement: "Erreur de logique",
    cours: "Cours mal compris",
    definition: "Définition mal maîtrisée",
    hypothese: "Hypothèse oubliée",
    rigueur: "Manque de rigueur",
    redaction: "Difficulté de rédaction"
  };
  const CONFIDENCE_LABELS = { none: "aucune donnée", low: "faible", moderate: "moyenne", higher: "plus solide" };
  const SUPPORT = {
    guided: { label: "Accompagnement guidé", text: "Relis d'abord la méthode, cherche, puis prends les indices un par un si tu bloques.", confirmHint: false },
    onDemand: { label: "Indices à la demande", text: "Cherche seul quelques minutes avant de demander un indice.", confirmHint: false },
    autonomy: { label: "En autonomie", text: "Vise une résolution sans indice. MathEvo te demandera de confirmer avant d'en afficher un.", confirmHint: true },
    transfer: { label: "Conditions d'examen", text: "Sans indice ni cours : rédige comme sur une copie.", confirmHint: true }
  };
  const QUESTION_TYPES = {
    "diagnostic": "Diagnostic court",
    "prerequisite-repair": "Remise à niveau d'un prérequis",
    "spaced-review": "Révision de mémoire",
    "retention-check": "Vérification dans la durée",
    "practice": "Entraînement"
  };
  const PROOF_PATTERN = /(d[ée]montr|montre[rz]?\b|prouv|justifi)/i;
  const isProofExercise = exercise => PROOF_PATTERN.test(exercise.questionFr || exercise.question || "");

  const topicCompetencies = topics => GRAPH.enrich(topics);

  function scopeForLevel(topics, level) {
    const wanted = {
      Terminale: ["Terminale", "Lycée"],
      L1: ["L1"],
      L2: ["L2"],
      Sup: ["L1", "Prépa"],
      "Spé": ["L2", "Prépa"]
    }[level];
    return topics.filter(t => !wanted || wanted.includes(t.level)).map(t => t.id);
  }

  const emptyAdaptive = () => ({ version: 1, enabled: true, level: "", goals: { topics: [], date: "" }, events: [], migratedAt: 0 });

  function sanitizeGoals(value, topics) {
    const known = new Set(topics.map(t => t.id));
    const list = value && Array.isArray(value.topics) ? value.topics : [];
    const date = value && typeof value.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.date) && !Number.isNaN(Date.parse(value.date)) ? value.date : "";
    return { topics: [...new Set(list.filter(id => known.has(id)))].slice(0, MAX_GOALS), date };
  }

  // N'accepte que des évènements bien formés : l'état peut venir d'une sauvegarde importée.
  function sanitizeAdaptive(value, topics) {
    const clean = emptyAdaptive();
    if (!value || typeof value !== "object") return clean;
    clean.enabled = value.enabled !== false;
    clean.level = LEARNER_LEVELS.includes(value.level) ? value.level : "";
    clean.goals = sanitizeGoals(value.goals, topics);
    clean.migratedAt = Number.isFinite(value.migratedAt) ? value.migratedAt : 0;
    const competencies = topicCompetencies(topics);
    (Array.isArray(value.events) ? value.events : []).forEach(event => {
      try {
        engine.validateAttempt(event, competencies);
        const normalized = engine.normalizeAttempt({
          ...event,
          errorTags: (Array.isArray(event.errorTags) ? event.errorTags : []).filter(tag => engine.ERROR_TYPES.includes(tag))
        });
        if (!DIFFICULTIES.includes(normalized.difficulty)) delete normalized.difficulty;
        clean.events.push(normalized);
      } catch (error) { /* évènement ignoré */ }
    });
    clean.events = clean.events.slice(-MAX_EVENTS);
    return clean;
  }

  // score : 1 = réussi seul, 0.5 = réussi avec aide ou partiellement, 0 = à reprendre.
  function makeEvent(input) {
    const score = input.score;
    return {
      competencyId: input.topic,
      itemId: String(input.itemId),
      correct: score > 0,
      independent: score === 1 ? !input.hintLevel && !input.assisted : score === 0 && !input.hintLevel && !input.assisted,
      hintLevel: input.hintLevel || 0,
      transfer: ["proof", "exam", "colle"].includes(input.source),
      errorTags: score === 1 ? [] : (input.errorTags || []),
      source: input.source,
      difficulty: input.difficulty,
      verifiedBy: input.verifiedBy,
      durationSec: input.durationSec,
      timestamp: new Date(input.at || Date.now()).toISOString()
    };
  }

  const profileOf = (adaptive, reviews) => ({
    attempts: adaptive.events,
    reviews: Object.fromEntries(Object.entries(reviews || {})
      .filter(([, r]) => r && Number.isFinite(r.due))
      .map(([id, r]) => [id, { dueAt: new Date(r.due).toISOString() }]))
  });

  /* Quand un exercice change de notion, ses tentatives déjà enregistrées le suivent.
     Les rappels et les résultats d'examens ou de colles ne portent pas l'identifiant d'un exercice. */
  function relabel(adaptive, exercises) {
    const topicOf = new Map(exercises.map(e => [e.id, e.topic]));
    const affected = new Set();
    const events = adaptive.events.map(event => {
      const topic = ["exercise", "diagnostic", "legacy", "proof"].includes(event.source) && topicOf.get(event.itemId);
      if (!topic || topic === event.competencyId) return event;
      affected.add(event.competencyId).add(topic);
      return { ...event, competencyId: topic };
    });
    return { adaptive: affected.size ? { ...adaptive, events } : adaptive, affected: [...affected] };
  }

  // Reprend l'historique réel déjà enregistré, une seule fois, sans modifier les anciennes données.
  function migrate(state, topics, exercises, diagnosticItems, now) {
    const adaptive = sanitizeAdaptive(state.adaptive, topics);
    if (adaptive.migratedAt || !adaptive.enabled) return adaptive;
    const known = new Set(topics.map(t => t.id));
    const exerciseById = new Map(exercises.map(e => [e.id, e]));
    const migrated = [];
    Object.entries(state.attempts || {}).forEach(([topic, record]) => {
      if (!known.has(topic) || !Array.isArray(record && record.history)) return;
      record.history.forEach(entry => {
        if (!entry || ![0, 0.5, 1].includes(entry.score) || !Number.isFinite(entry.at) || !entry.exerciseId) return;
        migrated.push(makeEvent({
          topic: exerciseById.get(entry.exerciseId)?.topic || topic, itemId: entry.exerciseId, score: entry.score, source: "legacy",
          difficulty: exerciseById.get(entry.exerciseId)?.difficulty, at: entry.at
        }));
      });
    });
    const diagnostic = state.diagnostic;
    if (diagnostic && Number.isFinite(diagnostic.completedAt)) {
      (diagnosticItems || []).forEach(item => {
        const value = diagnostic.scores?.[item.topic.id];
        if (![0, 1, 2].includes(value)) return;
        migrated.push(makeEvent({
          topic: item.topic.id, itemId: item.exercise.id, score: value / 2, source: "diagnostic",
          difficulty: item.exercise.difficulty, at: diagnostic.completedAt
        }));
      });
    }
    adaptive.events = migrated.concat(adaptive.events).sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp)).slice(-MAX_EVENTS);
    adaptive.migratedAt = now || Date.now();
    return adaptive;
  }

  /* Ajoute une preuve. Pour les examens, colles et bilans Proof, « replace » évite
     qu'un même résultat saisi deux fois compte deux fois. */
  function addEvent(adaptive, input, topics, options) {
    const event = makeEvent(input);
    engine.validateAttempt(event, topicCompetencies(topics));
    const kept = options?.replace
      ? adaptive.events.filter(e => !(e.itemId === event.itemId && e.competencyId === event.competencyId && e.source === event.source))
      : adaptive.events;
    return { ...adaptive, events: [...kept, engine.normalizeAttempt(event)].slice(-MAX_EVENTS) };
  }

  function reviewFor(adaptive, topic) {
    const review = engine.computeReview({ attempts: adaptive.events }, topic);
    return review && { due: Date.parse(review.dueAt), interval: review.interval, repetitions: review.repetitions, lastQuality: review.lastQuality, stability: review.stability, lapses: review.lapses };
  }

  const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();

  /* Difficulté visée. Une erreur isolée ne simplifie pas : on garde le niveau et on accompagne davantage.
     Il faut deux échecs de suite pour baisser, deux réussites autonomes pour monter. */
  function targetDifficulty(level, history, params) {
    const rules = (params ? PARAMS.create(params) : PARAMS.defaults).difficulty;
    const ranked = history.filter(e => DIFFICULTIES.includes(e.difficulty));
    const rankOf = e => DIFFICULTIES.indexOf(e.difficulty);
    let target = { unassessed: 0, emerging: 0, developing: 1, proficient: 1, secure: 2 }[level] ?? 0;
    let adjustment = "";
    const last = ranked[ranked.length - 1];
    const failures = ranked.slice(-rules.failuresToLower), wins = ranked.slice(-rules.successesToRaise);
    if (failures.length === rules.failuresToLower && failures.every(e => !e.correct)) {
      const next = Math.max(0, Math.max(...failures.map(rankOf)) - 1);
      adjustment = next < Math.max(...failures.map(rankOf)) ? "down" : "";
      target = next;
    } else if (wins.length === rules.successesToRaise && wins.every(e => e.correct && e.independent)) {
      const next = Math.min(2, Math.min(...wins.map(rankOf)) + 1);
      if (next > target) { target = next; adjustment = "up"; }
    } else if (last && !last.correct && rankOf(last) > target) {
      target = rankOf(last);
      adjustment = "hold";
    }
    return { target, adjustment };
  }

  // Niveau d'aide, nombre d'indices conseillé et exigence sur les démonstrations.
  function supportFor(level, history) {
    const last = history[history.length - 1];
    const key = level === "unassessed" ? "onDemand"
      : level === "emerging" || (last && !last.correct) ? "guided"
        : level === "developing" ? "onDemand"
          : level === "proficient" ? "autonomy" : "transfer";
    return { key, ...SUPPORT[key] };
  }

  /* Exercice suivant : difficulté adaptée, exercices jamais tentés d'abord, jamais un exercice déjà fait
     aujourd'hui. Les « Avancé » restent réservés à Premium et, dans les recommandations, aux notions dont
     les prérequis sont acquis. À difficulté égale, les démonstrations viennent quand la notion se consolide. */
  function selectExercise(topicId, level, adaptive, exercises, options) {
    const now = options?.now || Date.now();
    const advancedAllowed = !!options?.premium && options?.advancedReady !== false;
    const pool = exercises.filter(e => e.topic === topicId && (advancedAllowed || e.difficulty !== "Avancé"));
    const history = adaptive.events.filter(e => e.competencyId === topicId && e.source !== "recall")
      .slice().sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
    const plan = targetDifficulty(level, history, options?.params);
    let target = plan.target, adjustment = plan.adjustment;
    if (!advancedAllowed && target > 1) {
      target = 1;
      if (options?.premium && options?.advancedReady === false) adjustment = "prerequisites";
    }
    const wantsProof = level === "proficient" || level === "secure" ? true : level === "emerging" ? false : null;
    const proofGap = e => wantsProof === null || isProofExercise(e) === wantsProof ? 0 : 1;
    const lastSeen = id => history.reduce((latest, e) => e.itemId === id ? Math.max(latest, Date.parse(e.timestamp)) : latest, 0);
    const candidates = pool
      .map(exercise => ({ exercise, seen: lastSeen(exercise.id), gap: Math.abs(DIFFICULTIES.indexOf(exercise.difficulty) - target) }))
      // « Avancé » seulement quand les réussites le justifient : sinon, mieux vaut revoir un exercice.
      .filter(c => (!c.seen || !sameDay(c.seen, now)) && (c.exercise.difficulty !== "Avancé" || target === 2))
      // Après une baisse décidée, la difficulté passe avant la nouveauté.
      .sort((a, b) => (adjustment === "down" ? a.gap - b.gap : 0) || (a.seen ? 1 : 0) - (b.seen ? 1 : 0) || a.gap - b.gap || proofGap(a.exercise) - proofGap(b.exercise) || a.seen - b.seen);
    // Un ajustement n'est annoncé que si l'exercice proposé le respecte vraiment.
    const rank = candidates.length ? DIFFICULTIES.indexOf(candidates[0].exercise.difficulty) : -1;
    if ((adjustment === "down" || adjustment === "hold") && (adjustment === "down" ? rank > target : rank !== target)) adjustment = "";
    if (adjustment === "up" && rank < target) adjustment = "";
    return candidates.length
      ? { exercise: candidates[0].exercise, adjustment, repeated: !!candidates[0].seen, support: supportFor(level, history), isProof: isProofExercise(candidates[0].exercise) }
      : null;
  }

  function describeEvidence(mastery) {
    const e = mastery.evidence;
    if (!e.total) return "Aucune tentative évaluée.";
    return e.total + " tentative(s) évaluée(s), dont " + e.independentCorrect + " réussite(s) autonome(s) sur " +
      e.independentItems + " exercice(s) différent(s)" + (e.verifiedByAi ? ", " + e.verifiedByAi + " bilan(s) IA confirmé(s) par toi" : "") + "." +
      (mastery.isolatedSuccess ? " Une seule réussite autonome ne suffit pas à conclure." : "");
  }

  function nextStep(mastery) {
    const e = mastery.evidence;
    if (mastery.level === "unassessed") return "Fais un premier exercice et évalue-le honnêtement.";
    if (mastery.level === "emerging") return "Reprends le cours et la méthode, puis refais un exercice sans aide.";
    if (mastery.level === "developing") {
      return e.independentItems < 2
        ? "Pour la notion « acquise » : " + (2 - e.independentItems) + " réussite(s) autonome(s) sur un autre exercice."
        : "Termine par une réussite pour stabiliser la notion.";
    }
    if (mastery.level === "proficient") return "Pour la maîtrise durable : une nouvelle réussite autonome au moins " + PARAMS.defaults.retentionGapDays + " jours après les premières, sur un exercice intermédiaire ou plus, un examen ou une colle.";
    return "Entretiens la notion à la date de révision prévue.";
  }

  const rankFor = (adaptive, reviews, topics, options) => engine.rankRecommendations(profileOf(adaptive, reviews), topicCompetencies(topics), {
    now: options?.now || Date.now(), scope: scopeForLevel(topics, adaptive.level), goals: adaptive.goals, params: options?.params
  });

  // Premiers conseils réalisables : on saute les notions qui n'ont plus d'exercice disponible aujourd'hui.
  function recommendations(adaptive, reviews, topics, exercises, options, limit) {
    const now = options?.now || Date.now();
    const topicById = new Map(topics.map(t => [t.id, t]));
    const out = [];
    for (const entry of rankFor(adaptive, reviews, topics, { ...options, now })) {
      if (out.length >= (limit || 1)) break;
      const picked = selectExercise(entry.competencyId, entry.mastery.level, adaptive, exercises, {
        now, premium: options?.premium, advancedReady: entry.readiness.advancedReady, params: options?.params
      });
      if (!picked) continue;
      out.push({
        ...entry,
        topic: topicById.get(entry.competencyId),
        target: entry.targetCompetencyId ? topicById.get(entry.targetCompetencyId) : null,
        exercise: picked.exercise,
        adjustment: picked.adjustment,
        repeated: picked.repeated,
        support: picked.support,
        isProof: picked.isProof,
        questionType: QUESTION_TYPES[entry.type] || "Entraînement",
        evidenceText: describeEvidence(entry.mastery),
        nextStep: nextStep(entry.mastery)
      });
    }
    return out;
  }

  const recommend = (adaptive, reviews, topics, exercises, options) => recommendations(adaptive, reviews, topics, exercises, options, 1)[0] || null;

  // Avancement de chaque objectif : la notion visée et tous ses prérequis essentiels.
  function goalProgress(adaptive, topics) {
    const nodes = topicCompetencies(topics);
    const rows = new Map(overview(adaptive, topics).map(x => [x.topic.id, x]));
    return (adaptive.goals?.topics || []).filter(id => rows.has(id)).map(id => {
      const path = [...GRAPH.ancestors(nodes, id), id].map(step => rows.get(step));
      const done = path.filter(x => x.mastery.level === "proficient" || x.mastery.level === "secure");
      return { topic: rows.get(id).topic, mastery: rows.get(id).mastery, total: path.length, done: done.length, next: path.find(x => !done.includes(x))?.topic || null };
    });
  }

  // Lacunes classées : les notions fragiles qui bloquent le plus de suites d'abord.
  function priorityGaps(adaptive, topics) {
    const counts = GRAPH.dependentCounts(topicCompetencies(topics));
    return overview(adaptive, topics).filter(x => x.mastery.level === "emerging")
      .map(x => ({ ...x, blocks: counts[x.topic.id] }))
      .sort((a, b) => b.blocks - a.blocks || a.mastery.score - b.mastery.score);
  }

  // Révisions échues maintenant, puis prévues dans les prochains jours.
  function reviewPlan(reviews, topics, now, days) {
    const horizon = now + (days || 7) * DAY;
    const rows = topics.map(topic => ({ topic, review: reviews?.[topic.id] }))
      .filter(x => x.review && Number.isFinite(x.review.due) && x.review.due <= horizon)
      .sort((a, b) => a.review.due - b.review.due);
    return { due: rows.filter(x => x.review.due <= now), upcoming: rows.filter(x => x.review.due > now) };
  }

  function recurringErrors(adaptive, now, windowDays) {
    const since = now - (windowDays || 60) * DAY;
    const counts = {};
    adaptive.events.forEach(event => {
      if (Date.parse(event.timestamp) < since) return;
      event.errorTags.forEach(type => {
        counts[type] = counts[type] || { type, count: 0, topics: {} };
        counts[type].count++;
        counts[type].topics[event.competencyId] = (counts[type].topics[event.competencyId] || 0) + 1;
      });
    });
    return Object.values(counts).filter(item => item.count >= 2).sort((a, b) => b.count - a.count);
  }

  // Résultats hebdomadaires (hors rappels), du plus ancien au plus récent.
  function weeklyResults(adaptive, now, weeks) {
    const total = weeks || 8;
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    const buckets = Array.from({ length: total }, (_, i) => ({
      start: end.getTime() - (total - i) * 7 * DAY + 1, attempts: 0, autonomous: 0
    }));
    adaptive.events.forEach(event => {
      if (event.source === "recall") return;
      const at = Date.parse(event.timestamp);
      const bucket = buckets.find(b => at >= b.start && at < b.start + 7 * DAY);
      if (!bucket) return;
      bucket.attempts++;
      if (event.correct && event.independent) bucket.autonomous++;
    });
    return buckets.map(b => ({ ...b, rate: b.attempts ? b.autonomous / b.attempts : null }));
  }

  // Rétention : tentatives faites au moins 3 jours après la précédente sur la même notion.
  function retention(adaptive, minimumGapDays) {
    const gap = (minimumGapDays || 3) * DAY;
    const last = {};
    let attempts = 0, autonomous = 0;
    adaptive.events.filter(e => e.source !== "recall")
      .slice().sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp))
      .forEach(event => {
        const at = Date.parse(event.timestamp);
        if (last[event.competencyId] && at - last[event.competencyId] >= gap) {
          attempts++;
          if (event.correct && event.independent) autonomous++;
        }
        last[event.competencyId] = at;
      });
    return { attempts, autonomous, rate: attempts ? autonomous / attempts : null };
  }

  function overview(adaptive, topics) {
    const profile = { attempts: adaptive.events };
    return topics.map(topic => ({ topic, mastery: engine.estimateMastery(profile, topic.id) }));
  }

  const api = Object.freeze({
    LEARNER_LEVELS, MASTERY_LABELS, ERROR_LABELS, CONFIDENCE_LABELS, SUPPORT, MAX_GOALS,
    sanitizeGoals, isProofExercise, targetDifficulty, supportFor, recommendations, goalProgress, priorityGaps, reviewPlan,
    emptyAdaptive, sanitizeAdaptive, scopeForLevel, makeEvent, relabel, migrate, addEvent, reviewFor,
    selectExercise, recommend, describeEvidence, nextStep, recurringErrors, weeklyResults, retention, overview,
    estimate: (adaptive, topicId) => engine.estimateMastery({ attempts: adaptive.events }, topicId)
  });
  root.MathEvoAdapter = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
