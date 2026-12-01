"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const engine = require("./engine.js");
const A = require("./mathevo-adapter.js");
const P = require("./proof.js");

const root = path.resolve(__dirname, "..");
const context = vm.createContext({ window: {}, console });
for (const file of ["data.js", "curriculum.js"]) vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), context, { filename: file });
const TOPICS = JSON.parse(JSON.stringify(context.window.TOPICS));
const EXERCISES = JSON.parse(JSON.stringify(context.window.EXERCISES));

let count = 0;
function test(name, fn) {
  try { fn(); count++; }
  catch (error) { console.error("ÉCHEC : " + name); throw error; }
}

const T0 = new Date(2026, 10, 1, 10, 0, 0).getTime();
const DAY = 86400000;
const limits = EXERCISES.filter(e => e.topic === "limits");
const easy = limits.filter(e => e.difficulty === "Facile");
const medium = limits.filter(e => e.difficulty === "Intermédiaire");
const add = (adaptive, exercise, score, day, extra) => A.addEvent(adaptive, {
  topic: exercise.topic, itemId: exercise.id, score, difficulty: exercise.difficulty, source: "exercise", at: T0 + day * DAY, ...extra
}, TOPICS);
const level = (adaptive, id = "limits") => A.estimate(adaptive, id).level;

test("répéter le même exercice ne donne pas « acquise »", () => {
  let a = A.emptyAdaptive();
  for (let i = 0; i < 5; i++) a = add(a, easy[0], 1, i * 3);
  assert.equal(level(a), "developing");
});

test("deux exercices différents réussis seul : acquise, mais pas durable le même jour", () => {
  let a = add(add(A.emptyAdaptive(), easy[0], 1, 0), medium[0], 1, 0);
  assert.equal(level(a), "proficient");
  a = add(a, medium[1], 1, 3);
  assert.equal(level(a), "secure");
});

test("la maîtrise durable est accessible sans exercice Premium sur chaque notion qui a deux exercices gratuits", () => {
  for (const t of TOPICS) {
    const free = EXERCISES.filter(e => e.topic === t.id && e.difficulty !== "Avancé");
    if (free.length < 2) continue;
    const hard = free.find(e => e.difficulty === "Intermédiaire");
    if (!hard) continue;
    let a = A.emptyAdaptive();
    a = add(a, free.find(e => e.id !== hard.id), 1, 0);
    a = add(a, hard, 1, 4);
    assert.equal(level(a, t.id), "secure", t.id);
  }
});

test("une réussite aidée n'est pas autonome", () => {
  let a = add(A.emptyAdaptive(), easy[0], 1, 0, { hintLevel: 1 });
  a = add(a, medium[0], 1, 0, { assisted: true });
  assert.equal(level(a), "developing");
});

test("un échec récent retire la maîtrise durable et il faut la reconstruire", () => {
  let a = add(add(A.emptyAdaptive(), easy[0], 1, 0), medium[0], 1, 4);
  a = add(a, medium[1], 0, 5);
  assert.equal(level(a), "emerging");
  a = add(a, medium[2], 1, 6);
  assert.equal(level(a), "proficient");
});

test("un échec après un indice rend aussi la notion fragile", () => {
  let a = add(add(A.emptyAdaptive(), easy[0], 1, 0), medium[0], 1, 0);
  a = add(a, medium[1], 0, 1, { hintLevel: 2 });
  assert.equal(level(a), "emerging");
});

test("les rappels ne prouvent pas la maîtrise", () => {
  let a = A.emptyAdaptive();
  for (let i = 0; i < 8; i++) a = A.addEvent(a, { topic: "limits", itemId: "card:" + i, score: 1, source: "recall", at: T0 }, TOPICS);
  assert.equal(level(a), "unassessed");
});

test("des flashcards réussies le même jour ne comptent qu'une fois dans l'espacement", () => {
  let a = A.emptyAdaptive();
  for (let i = 0; i < 15; i++) a = A.addEvent(a, { topic: "limits", itemId: "card:" + i, score: 1, source: "recall", at: T0 + i * 1000 }, TOPICS);
  assert.equal(A.reviewFor(a, "limits").interval, 1);
});

test("l'espacement suit 1, 3, 7 jours puis revient à 1 après un échec", () => {
  let a = A.emptyAdaptive();
  const intervals = [];
  for (const [day, score] of [[0, 1], [1, 1], [4, 1], [11, 0]]) {
    a = add(a, medium[0], score, day);
    intervals.push(A.reviewFor(a, "limits").interval);
  }
  assert.deepEqual(intervals, [1, 3, 7, 1]);
});

test("une réussite très en avance ne repousse pas l'échéance", () => {
  let a = add(add(add(A.emptyAdaptive(), easy[0], 1, 0), easy[1], 1, 1), easy[2], 1, 4);
  const before = A.reviewFor(a, "limits");
  a = add(a, medium[0], 1, 5);
  assert.deepEqual(A.reviewFor(a, "limits"), before);
});

test("une révision échue passe en premier, même pour une notion maîtrisée", () => {
  const a = add(add(A.emptyAdaptive(), easy[0], 1, 0), medium[0], 1, 4);
  const reviews = { limits: A.reviewFor(a, "limits") };
  const rec = A.recommend({ ...a, level: "L1" }, reviews, TOPICS, EXERCISES, { now: reviews.limits.due + DAY });
  assert.equal(rec.type, "spaced-review");
  assert.equal(rec.competencyId, "limits");
});

test("une notion fragile renvoie vers son prérequis non évalué", () => {
  const derivative = EXERCISES.filter(e => e.topic === "derivative");
  const a = add(add({ ...A.emptyAdaptive(), level: "L1" }, derivative[0], 0, 0), derivative[1], 0, 0);
  const rec = A.recommend(a, {}, TOPICS, EXERCISES, { now: T0 + 1000 });
  assert.equal(rec.type, "prerequisite-repair");
  assert.equal(rec.competencyId, "limits");
  assert.equal(rec.target.id, "derivative");
});

test("un débutant reçoit un diagnostic sans prérequis, dans son niveau", () => {
  for (const learner of A.LEARNER_LEVELS) {
    const rec = A.recommend({ ...A.emptyAdaptive(), level: learner }, {}, TOPICS, EXERCISES, { now: T0 });
    assert.ok(rec, learner);
    assert.equal(rec.type, "diagnostic", learner);
    assert.ok(A.scopeForLevel(TOPICS, learner).includes(rec.competencyId), learner);
    assert.notEqual(rec.exercise.difficulty, "Avancé", learner);
  }
});

test("sans Premium, aucun exercice avancé n'est proposé", () => {
  let a = add(add(A.emptyAdaptive(), medium[0], 1, 0), medium[1], 1, 0);
  assert.notEqual(A.selectExercise("limits", "secure", a, EXERCISES, { now: T0 + DAY }).exercise.difficulty, "Avancé");
  const premium = A.selectExercise("limits", "secure", a, EXERCISES, { now: T0 + DAY, premium: true });
  assert.equal(premium.exercise.difficulty, "Avancé");
});

test("la difficulté baisse après deux échecs et l'exercice du jour n'est pas reproposé", () => {
  const a = add(add(A.emptyAdaptive(), medium[0], 0, 0), medium[1], 0, 0);
  const next = A.selectExercise("limits", "developing", a, EXERCISES, { now: T0 + 1000 });
  assert.equal(next.exercise.difficulty, "Facile");
  assert.equal(next.adjustment, "down");
  assert.ok(![medium[0].id, medium[1].id].includes(next.exercise.id));
});

test("la migration reprend l'historique réel une seule fois sans toucher aux anciennes données", () => {
  const state = {
    attempts: { limits: { total: 2, lastScore: 1, independent: 2, history: [{ score: 1, at: T0, exerciseId: easy[0].id }, { score: 0.5, at: T0 + 1, exerciseId: easy[1].id }, { score: 7, at: T0, exerciseId: "x" }] }, inconnue: { history: [{ score: 1, at: T0, exerciseId: "x" }] } },
    diagnostic: { completedAt: T0 + 2, scores: { continuity: 0 } }
  };
  const before = JSON.stringify(state);
  const items = [{ topic: TOPICS.find(t => t.id === "continuity"), exercise: EXERCISES.find(e => e.topic === "continuity") }];
  const first = A.migrate(state, TOPICS, EXERCISES, items, T0 + 10);
  assert.equal(first.events.length, 3);
  assert.equal(JSON.stringify(state), before);
  const second = A.migrate({ ...state, adaptive: first }, TOPICS, EXERCISES, items, T0 + 20);
  assert.equal(second.events.length, 3);
});

test("un profil désactivé n'est pas migré", () => {
  const out = A.migrate({ adaptive: { enabled: false }, attempts: { limits: { history: [{ score: 1, at: T0, exerciseId: easy[0].id }] } } }, TOPICS, EXERCISES, [], T0);
  assert.equal(out.events.length, 0);
});

test("une sauvegarde importée malveillante est nettoyée", () => {
  const clean = A.sanitizeAdaptive({
    level: "<img>", events: [
      null, { competencyId: "<script>", itemId: "a", correct: true, independent: true },
      { competencyId: "limits", itemId: "a", correct: true, independent: true, source: "exercise", difficulty: "<b>", errorTags: ["<i>", "calcul"], timestamp: new Date(T0).toISOString() }
    ]
  }, TOPICS);
  assert.equal(clean.level, "");
  assert.equal(clean.events.length, 1);
  assert.deepEqual(clean.events[0].errorTags, ["calcul"]);
  assert.equal(clean.events[0].difficulty, undefined);
});

test("saisir deux fois le même résultat d'examen ne le compte qu'une fois", () => {
  let a = A.emptyAdaptive();
  const input = { topic: "limits", itemId: "exam-1", score: 0, source: "exam", errorTags: ["rigueur"], at: T0 };
  a = A.addEvent(a, input, TOPICS, { replace: true });
  a = A.addEvent(a, { ...input, score: 1 }, TOPICS, { replace: true });
  assert.equal(a.events.length, 1);
  assert.equal(a.events[0].correct, true);
  assert.deepEqual(a.events[0].errorTags, []);
});

test("une erreur n'est récurrente qu'à partir de deux occurrences", () => {
  let a = add(A.emptyAdaptive(), easy[0], 0, 0, { errorTags: ["calcul"] });
  assert.equal(A.recurringErrors(a, T0 + DAY).length, 0);
  a = add(a, easy[1], 0, 1, { errorTags: ["calcul"] });
  assert.equal(A.recurringErrors(a, T0 + 2 * DAY)[0].count, 2);
});

test("les indicateurs de progression viennent des tentatives", () => {
  const a = add(add(add(A.emptyAdaptive(), easy[0], 0, 0), easy[1], 1, 10), medium[0], 1, 11);
  const weeks = A.weeklyResults(a, T0 + 11 * DAY, 8);
  assert.equal(weeks.reduce((s, w) => s + w.attempts, 0), 3);
  assert.deepEqual(A.retention(a), { attempts: 1, autonomous: 1, rate: 1 });
  assert.equal(A.retention(A.emptyAdaptive()).rate, null);
});

const report = (profile, firstError = "Ligne 2 : la limite est utilisée avant d'être justifiée.") => [
  "## TRANSCRIPTION", "u_n tend vers 0", "## ANALYSE", "Étape 1 juste.", "## PREMIÈRE_ERREUR", firstError, "## EXPLICATION", "Hypothèse manquante.",
  "## INDICE_1", "Quelle définition ?", "## INDICE_2", "Choisis N.", "## CORRECTION", "Soit ε>0.", "## RÉDACTION", "Quantificateurs absents.",
  "## PROFIL", JSON.stringify(profile)
].join("\n");
const good = { verdict: "erronee", lisibilite: "bonne", confiance: "haute", types_erreur: ["rigueur", "inconnu"] };

test("un bilan structuré est lu, avec ou sans accents dans les titres", () => {
  const parsed = P.parseReport(report(good));
  assert.equal(parsed.structured, true);
  const verdict = P.assess(parsed);
  assert.equal(verdict.usable, true);
  assert.equal(verdict.score, 0);
  assert.deepEqual(verdict.errorTypes, ["rigueur"]);
});

test("une réponse libre ou un JSON invalide n'alimente pas le profil", () => {
  for (const reply of ["Ta preuve est fausse.", report({ verdict: "nul" }), ""]) {
    assert.equal(P.assess(P.parseReport(reply)).usable, false);
  }
});

test("illisible, indéterminé ou peu fiable : aucune écriture proposée", () => {
  for (const patch of [{ lisibilite: "illisible" }, { verdict: "indeterminee" }, { confiance: "faible" }]) {
    assert.equal(P.assess(P.parseReport(report({ ...good, ...patch }))).usable, false, JSON.stringify(patch));
  }
});

test("un verdict d'erreur sans erreur précise est refusé", () => {
  assert.equal(P.assess(P.parseReport(report(good, "AUCUNE"))).usable, false);
  assert.equal(P.assess(P.parseReport(report({ ...good, verdict: "valide" }, "AUCUNE"))).score, 1);
});

test("les tentatives suivent un exercice reclassé, sans toucher aux rappels ni aux examens", () => {
  const dot = EXERCISES.find(e => e.id === "m4-26");
  assert.equal(dot.topic, "euclidean");
  const old = { competencyId: "vector-spaces", itemId: "m4-26", correct: true, independent: true, errorTags: [], source: "exercise", timestamp: new Date(T0).toISOString() };
  const input = { ...A.emptyAdaptive(), events: [old, { ...old, source: "exam", itemId: "exam-1" }, { ...old, source: "recall", itemId: "auto:m4-26" }] };
  const out = A.relabel(input, EXERCISES);
  assert.deepEqual(out.adaptive.events.map(e => e.competencyId), ["euclidean", "vector-spaces", "vector-spaces"]);
  assert.deepEqual(out.affected.sort(), ["euclidean", "vector-spaces"]);
  assert.equal(input.events[0].competencyId, "vector-spaces");
  assert.deepEqual(A.relabel(out.adaptive, EXERCISES).affected, []);
});

test("une ancienne tentative est migrée vers la notion actuelle de son exercice", () => {
  const out = A.migrate({ attempts: { "vector-spaces": { history: [{ score: 1, at: T0, exerciseId: "m4-26" }] } } }, TOPICS, EXERCISES, [], T0);
  assert.equal(out.events[0].competencyId, "euclidean");
});

test("les graphes de prérequis du catalogue sont cohérents", () => {
  const ids = new Set(TOPICS.map(t => t.id));
  for (const t of TOPICS) for (const p of t.prerequisites || []) assert.ok(ids.has(p));
  assert.equal(engine.version, "0.2.0");
});

console.log("MathEvo intégration adaptative : " + count + " tests réussis.");
