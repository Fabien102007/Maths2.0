/* Moteur adaptatif : règles de la phase 5 et simulations de cinq étudiants fictifs.
   Les simulations suivent réellement les recommandations, jour après jour, sur le vrai catalogue. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const engine = require("../adaptive-engine/engine.js");
const GRAPH = require("../adaptive-engine/graph.js");
const PARAMS = require("../adaptive-engine/params.js");
const A = require("../adaptive-engine/mathevo-adapter.js");
const P = require("../adaptive-engine/proof.js");
const STORE = require("../store.js");

const root = path.resolve(__dirname, "..");
const context = vm.createContext({ window: {}, console });
for (const file of ["data.js", "curriculum.js", "course-revisions.js", "exercise-revisions.js"]) vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), context, { filename: file });
const TOPICS = JSON.parse(JSON.stringify(context.window.TOPICS));
const EXERCISES = JSON.parse(JSON.stringify(context.window.EXERCISES));
const NODES = GRAPH.enrich(TOPICS);

const DAY = 86400000;
const T0 = new Date(2026, 0, 5, 18, 0, 0).getTime();
const at = (day, minute = 0) => T0 + day * DAY + minute * 60000;
const of = (topic, difficulty) => EXERCISES.filter(e => e.topic === topic && (!difficulty || e.difficulty === difficulty));
const blank = level => ({ adaptive: { ...A.emptyAdaptive(), level: level || "L1" }, reviews: {} });
const ready = mastery => mastery.level === "proficient" || mastery.level === "secure";

function answer(student, exercise, score, time, extra) {
  student.adaptive = A.addEvent(student.adaptive, { topic: exercise.topic, itemId: exercise.id, score, difficulty: exercise.difficulty, source: "exercise", at: time, ...extra }, TOPICS);
  student.reviews[exercise.topic] = A.reviewFor(student.adaptive, exercise.topic);
}

// Une séance : l'étudiant suit les recommandations ; « outcome » décide de son résultat.
function session(student, day, count, outcome, premium = true) {
  const done = [];
  for (let i = 0; i < count; i++) {
    const now = at(day, i * 10);
    const rec = A.recommend(student.adaptive, student.reviews, TOPICS, EXERCISES, { now, premium });
    if (!rec) break;
    check(student, rec, now);
    const result = outcome(rec, day, i);
    answer(student, rec.exercise, result.score, now, { errorTags: result.errorTags, durationSec: 300 });
    done.push({ day, rec, score: result.score });
  }
  return done;
}

// Garanties vérifiées sur CHAQUE recommandation de chaque simulation.
function check(student, rec, now) {
  assert.ok(rec.reason && rec.factors.length, "recommandation sans explication");
  assert.equal(rec.score, rec.factors.reduce((s, f) => s + f.points, 0), "score non expliqué");
  assert.ok(rec.factors.every(f => f.label), "facteur sans libellé");
  assert.equal(rec.exercise.topic, rec.competencyId);
  if (rec.exercise.difficulty === "Avancé") {
    for (const id of GRAPH.ancestors(NODES, rec.competencyId)) {
      assert.ok(ready(A.estimate(student.adaptive, id)), "exercice avancé de " + rec.competencyId + " sans le prérequis " + id);
    }
  }
  if (rec.type === "spaced-review") assert.ok(student.reviews[rec.competencyId].due <= now, "révision non échue");
  const sameToday = student.adaptive.events.some(e => e.itemId === rec.exercise.id && new Date(e.timestamp).toDateString() === new Date(now).toDateString());
  assert.ok(!sameToday, "même exercice deux fois le même jour");
}

const success = () => ({ score: 1 });
const levels = student => Object.fromEntries(A.overview(student.adaptive, TOPICS).map(x => [x.topic.id, x.mastery.level]));
const count = (student, wanted) => Object.values(levels(student)).filter(l => wanted.includes(l)).length;

test("graphe : sans cycle, sans lien inconnu, et cohérent avec l'ordre des niveaux", () => {
  assert.equal(GRAPH.findCycle(NODES), null);
  const byId = new Map(NODES.map(n => [n.id, n]));
  for (const [id, list] of Object.entries({ ...GRAPH.USEFUL })) {
    assert.ok(byId.has(id), id);
    list.forEach(p => assert.ok(byId.has(p), p));
  }
  for (const node of NODES) for (const p of node.prerequisites) {
    assert.ok(GRAPH.LEVEL_RANK[byId.get(p).level] <= GRAPH.LEVEL_RANK[node.level], node.id + " exige " + p + " d'un niveau plus avancé");
  }
  assert.deepEqual(GRAPH.findCycle([{ id: "a", prerequisites: ["b"] }, { id: "b", prerequisites: ["a"] }]), ["a", "b", "a"]);
});

test("graphe : chaque parcours contient les prérequis essentiels de ses notions ou les niveaux antérieurs", () => {
  for (const learner of A.LEARNER_LEVELS) {
    const scope = A.scopeForLevel(TOPICS, learner);
    assert.ok(scope.length, learner);
    for (const id of scope) for (const p of GRAPH.ancestors(NODES, id)) {
      const target = NODES.find(n => n.id === id), source = NODES.find(n => n.id === p);
      assert.ok(scope.includes(p) || GRAPH.LEVEL_RANK[source.level] <= GRAPH.LEVEL_RANK[target.level], learner + " : " + p);
    }
  }
});

test("profil de compétence : décomptes, erreurs, temps, confiance et réussite isolée", () => {
  const s = blank(), list = of("limits");
  answer(s, list[0], 1, at(0), { durationSec: 200 });
  let m = A.estimate(s.adaptive, "limits");
  assert.equal(m.isolatedSuccess, true);
  assert.equal(m.confidence, "low");
  assert.ok(m.score > 0.5 && m.score < 0.75, "une réussite isolée reste prudente : " + m.score);
  assert.equal(s.reviews.limits.stability, 1);
  answer(s, list[1], 0, at(1), { errorTags: ["hypothese"], durationSec: 400 });
  answer(s, list[2], 0.5, at(2), { errorTags: ["hypothese"], durationSec: 2 });
  m = A.estimate(s.adaptive, "limits");
  assert.deepEqual([m.evidence.correct, m.evidence.failures, m.evidence.assisted], [2, 1, 1]);
  assert.deepEqual(m.evidence.recurringErrors, ["hypothese"]);
  assert.equal(m.evidence.medianDurationSec, 300);
  assert.equal(m.evidence.timedCount, 2, "une durée de 2 s n'est pas retenue");
  answer(s, list[3], 1, at(3));
  answer(s, list[4], 1, at(4));
  assert.deepEqual(A.estimate(s.adaptive, "limits").evidence.recurringErrors, [], "deux réussites autonomes lèvent l'erreur");
});

test("une seule erreur ne simplifie pas : même difficulté, plus d'accompagnement", () => {
  const s = blank(), [m1, m2] = of("limits", "Intermédiaire");
  answer(s, m1, 0, at(0));
  let picked = A.selectExercise("limits", "emerging", s.adaptive, EXERCISES, { now: at(1) });
  assert.equal(picked.exercise.difficulty, "Intermédiaire");
  assert.equal(picked.adjustment, "hold");
  assert.equal(picked.support.key, "guided");
  answer(s, m2, 0, at(1));
  picked = A.selectExercise("limits", "emerging", s.adaptive, EXERCISES, { now: at(2) });
  assert.equal(picked.exercise.difficulty, "Facile");
  assert.equal(picked.adjustment, "down");
});

test("une baisse annoncée est réellement appliquée, quitte à revoir un exercice ancien", () => {
  const s = blank(), easy = of("basis", "Facile")[0], medium = of("basis", "Intermédiaire");
  answer(s, easy, 0, at(0)); answer(s, medium[0], 0, at(1));
  const picked = A.selectExercise("basis", "emerging", s.adaptive, EXERCISES, { now: at(20) });
  assert.equal(picked.exercise.difficulty, "Facile");
  assert.equal(picked.adjustment, "down");
  const sameDay = A.selectExercise("basis", "emerging", s.adaptive, EXERCISES.filter(e => e.id !== easy.id), { now: at(20) });
  assert.equal(sameDay.adjustment, "", "aucun exercice plus facile : rien n'est annoncé");
});

test("accompagnement et démonstrations évoluent avec le niveau", () => {
  assert.deepEqual(["emerging", "developing", "proficient", "secure"].map(l => A.supportFor(l, []).key), ["guided", "onDemand", "autonomy", "transfer"]);
  assert.equal(A.supportFor("secure", []).confirmHint, true);
  assert.equal(A.supportFor("emerging", []).confirmHint, false);
  const pool = [
    { id: "calc", topic: "limits", difficulty: "Intermédiaire", question: "Calculer la limite." },
    { id: "preuve", topic: "limits", difficulty: "Intermédiaire", question: "Démontrer que la suite converge." }
  ];
  assert.equal(A.selectExercise("limits", "proficient", blank().adaptive, pool, { now: T0 }).exercise.id, "preuve");
  assert.equal(A.selectExercise("limits", "emerging", blank().adaptive, pool, { now: T0 }).exercise.id, "calc");
});

test("répétition espacée : allongement, oubli qui raccourcit, reprise et paramètres ajustables", () => {
  const profile = days => ({ attempts: days.map(([day, correct], i) => ({ competencyId: "limits", itemId: "i" + i, correct, independent: true, errorTags: [], source: "exercise", timestamp: new Date(at(day)).toISOString() })) });
  const stable = [[0, true], [1, true], [4, true], [11, true], [27, true]];
  assert.deepEqual(stable.map((_, i) => engine.computeReview(profile(stable.slice(0, i + 1)), "limits").interval), [1, 3, 7, 16, 37]);
  const lapse = engine.computeReview(profile([...stable, [64, false]]), "limits");
  assert.equal(lapse.interval, 1);
  assert.equal(lapse.lapses, 1);
  assert.ok(lapse.stability > 1 && lapse.stability < 37);
  const recovered = engine.computeReview(profile([...stable, [64, false], [65, true]]), "limits");
  assert.ok(recovered.interval > 3 && recovered.interval < 37, "après un oubli : plus court qu'avant, plus long qu'un débutant : " + recovered.interval);
  const long = [...stable]; let day = 27, review;
  for (let i = 0; i < 6; i++) { review = engine.computeReview(profile(long), "limits"); day += review.interval; long.push([day, true]); }
  assert.equal(engine.computeReview(profile(long), "limits").interval, 120);
  assert.equal(engine.computeReview(profile([[0, true], [1, true], [6, true]]), "limits", { review: { growth: 4, secondInterval: 5 } }).interval, 20);
  assert.equal(PARAMS.create({ review: { growth: "x" } }).review.growth, 2.3);
  assert.equal(PARAMS.defaults.review.growth, 2.3, "les réglages par défaut ne sont pas modifiés");
});

test("une erreur qui se répète raccourcit l'intervalle", () => {
  const build = tags => ({ attempts: [[0, 0.5], [1, 1], [4, 0.5], [7, 1]].map(([day, score], i) => ({ competencyId: "limits", itemId: "i" + i, correct: true, independent: score === 1, errorTags: score === 1 ? [] : tags, source: "exercise", timestamp: new Date(at(day)).toISOString() })) });
  assert.ok(engine.computeReview(build(["calcul"]), "limits").interval < engine.computeReview(build([]), "limits").interval);
});

test("pas de révision inutile : ni avant l'échéance, ni vérification le jour même", () => {
  const s = blank(), list = of("limits");
  answer(s, list.find(e => e.difficulty === "Facile"), 1, at(0));
  answer(s, list.find(e => e.difficulty === "Intermédiaire"), 1, at(0, 5));
  const same = A.recommendations(s.adaptive, s.reviews, TOPICS, EXERCISES, { now: at(0, 10) }, 99);
  assert.ok(!same.some(r => r.competencyId === "limits"));
});

test("objectifs : la recommandation suit le chemin de prérequis et l'explique", () => {
  const s = blank();
  s.adaptive.goals = A.sanitizeGoals({ topics: ["eigenvalues", "inconnue", "eigenvalues"], date: "2026-01-20" }, TOPICS);
  assert.deepEqual(s.adaptive.goals.topics, ["eigenvalues"]);
  const rec = A.recommend(s.adaptive, s.reviews, TOPICS, EXERCISES, { now: T0 });
  assert.equal(rec.competencyId, "vector-spaces", "le premier prérequis de l'objectif");
  assert.deepEqual(rec.factors.map(f => f.code), ["diagnostic", "goal", "deadline"]);
  assert.match(rec.factors[1].label, /Valeurs propres/);
  const progress = A.goalProgress(s.adaptive, TOPICS)[0];
  assert.equal(progress.done, 0);
  assert.equal(progress.next.id, "vector-spaces");
  assert.deepEqual(A.sanitizeGoals({ topics: "x", date: "demain" }, TOPICS), { topics: [], date: "" });
});

test("sauvegarde : objectifs et durées survivent à l'import, les anciennes données restent lisibles", () => {
  const s = blank();
  s.adaptive.goals = { topics: ["integrals"], date: "2026-03-01" };
  answer(s, of("limits")[0], 1, at(0), { durationSec: 250 });
  const again = A.sanitizeAdaptive(JSON.parse(JSON.stringify(s.adaptive)), TOPICS);
  assert.deepEqual(again.goals, s.adaptive.goals);
  assert.equal(again.events[0].durationSec, 250);
  const old = { version: 1, enabled: true, level: "L1", migratedAt: 1, events: [{ competencyId: "limits", itemId: "a", correct: false, independent: true, errorTags: ["raisonnement", "rigueur"], timestamp: new Date(T0).toISOString() }] };
  assert.deepEqual(A.sanitizeAdaptive(old, TOPICS).events[0].errorTags, ["raisonnement", "rigueur"]);
  assert.notEqual(STORE.fingerprint({ adaptive: A.emptyAdaptive() }), STORE.fingerprint({ adaptive: s.adaptive }));
  assert.equal(STORE.hasContent({ adaptive: A.emptyAdaptive() }), false);
  assert.equal(STORE.hasContent({ adaptive: { ...A.emptyAdaptive(), goals: { topics: ["limits"], date: "" } } }), true);
});

test("la synchronisation cloud reste désactivée", () => {
  assert.match(fs.readFileSync(path.join(root, "config.js"), "utf8"), /progressSyncEnabled:false/);
});

test("MathEvo Proof : les critères des lignes fautives deviennent des causes d'erreur du profil", () => {
  const reply = ["## LIGNES", "L1 | injustifiee | hypothese | La continuité sur le segment n'est pas vérifiée.", "L2 | fausse | definition | La définition de l'injectivité est inversée ici.", "L3 | injustifiee | redaction | Le quantificateur et la variable ne sont pas introduits.", "L4 | fausse | calcul | Le signe est faux dans ce développement.", "L5 | fausse | equivalence | La réciproque est fausse, par exemple pour x = -1.", "## PREMIERE_ERREUR", "L1", "## EXPLICATION", "Fictif.", "## CORRECTION", "Fictif.", "## PROFIL", '{"verdict":"erronee","confiance":"haute","types_erreur":["cours"]}'].join("\n");
  const verdict = P.assess(P.parseReport(reply), 5);
  assert.equal(verdict.usable, true, verdict.reason);
  assert.deepEqual(verdict.errorTypes, ["hypothese", "definition", "redaction", "calcul", "raisonnement", "cours"]);
  assert.ok(verdict.errorTypes.every(type => engine.ERROR_TYPES.includes(type) && A.ERROR_LABELS[type]));
});

test("MathEvo Proof : une erreur confirmée change la recommandation suivante", () => {
  const s = blank();
  for (const [i, e] of of("limits").slice(0, 2).entries()) answer(s, e, 1, at(i * 4));
  const before = A.recommendations(s.adaptive, s.reviews, TOPICS, EXERCISES, { now: at(4, 5) }, 99);
  assert.ok(!before.some(r => r.competencyId === "limits"));
  const e = of("limits")[3];
  answer(s, e, 0, at(5), { source: "proof", errorTags: ["hypothese"], verifiedBy: "ai-confirmed" });
  answer(s, of("limits")[4], 0, at(6), { source: "proof", errorTags: ["hypothese"], verifiedBy: "ai-confirmed" });
  const rec = A.recommend(s.adaptive, s.reviews, TOPICS, EXERCISES, { now: at(7, 5) });
  assert.equal(rec.competencyId, "limits");
  assert.ok(rec.factors.some(f => f.code === "recurring" && f.errorTags.includes("hypothese")));
});

test("profil 1, débutant : diagnostics sans prérequis, aucun exercice avancé, progression par la base", () => {
  const s = blank();
  const first = A.recommend(s.adaptive, s.reviews, TOPICS, EXERCISES, { now: T0, premium: true });
  assert.equal(first.type, "diagnostic");
  assert.equal(GRAPH.ancestors(NODES, first.competencyId).length, 0);
  assert.equal(first.exercise.difficulty, "Facile");
  const log = [];
  // Il réussit un exercice sur deux, parfois avec aide.
  let n = 0;
  for (let day = 0; day < 21; day++) log.push(...session(s, day, 3, rec => rec.exercise.difficulty === "Facile" && n++ % 3 ? { score: 1 } : { score: n % 2 ? 0.5 : 0, errorTags: ["cours"] }));
  assert.ok(log.length >= 50);
  assert.ok(log.slice(0, 10).every(x => x.rec.exercise.difficulty !== "Avancé"));
  assert.ok(log.some(x => x.rec.type === "spaced-review") && log.some(x => x.rec.type === "practice"));
});

test("profil 2, irrégulier : après trois semaines d'absence, les révisions passent d'abord, sans tout remettre à zéro", () => {
  const s = blank();
  for (let day = 0; day < 6; day++) session(s, day, 3, success);
  const acquired = count(s, ["proficient", "secure"]);
  assert.ok(acquired > 0);
  const due = A.reviewPlan(s.reviews, TOPICS, at(30), 7).due.length;
  assert.ok(due > 0);
  const back = A.recommend(s.adaptive, s.reviews, TOPICS, EXERCISES, { now: at(30), premium: true });
  assert.equal(back.type, "spaced-review");
  assert.match(back.reason, /échéance depuis \d+ jour/);
  assert.equal(count(s, ["proficient", "secure"]), acquired, "l'absence seule n'efface pas les acquis");
  const log = session(s, 30, 3, success);
  assert.ok(log.every(x => x.rec.type === "spaced-review"));
  assert.ok(s.reviews[log[0].rec.competencyId].interval >= 7, "un souvenir qui a tenu allonge l'intervalle");
});

test("profil 3, progression rapide : la difficulté monte, le durable arrive, les révisions se raréfient", () => {
  const s = blank(), log = [];
  for (let day = 0; day < 40; day++) log.push(...session(s, day, 4, success));
  assert.ok(count(s, ["secure"]) >= 8, "notions durables : " + count(s, ["secure"]));
  assert.ok(log.some(x => x.rec.exercise.difficulty === "Avancé"));
  assert.equal(count(s, ["emerging"]), 0);
  const early = log.filter(x => x.day < 20).filter(x => x.rec.type === "spaced-review").length;
  assert.ok(Math.max(...Object.values(s.reviews).map(r => r.interval)) >= 16);
  assert.ok(log.filter(x => x.day >= 20 && x.rec.type === "spaced-review").length <= early * 2);
  for (const id of Object.keys(s.reviews)) {
    const events = s.adaptive.events.filter(e => e.competencyId === id);
    assert.ok(events.length < 25, "révisions excessives sur " + id + " : " + events.length);
  }
});

test("profil 4, lacunes anciennes : le travail est redirigé vers le prérequis le plus profond", () => {
  const s = blank();
  const fail = (topic, day) => of(topic).slice(0, 2).forEach((e, i) => answer(s, e, 0, at(day, i), { errorTags: ["cours"] }));
  fail("limits", -60); fail("continuity", -59); fail("derivative", -3);
  const now = at(0);
  const reviewsCleared = {}; // sans les échéances, pour isoler la logique du graphe
  const rec = A.recommend(s.adaptive, reviewsCleared, TOPICS, EXERCISES, { now, premium: true });
  assert.equal(rec.competencyId, "limits");
  assert.equal(rec.type, "prerequisite-repair");
  const gaps = A.priorityGaps(s.adaptive, TOPICS);
  assert.equal(gaps[0].topic.id, "limits");
  assert.ok(gaps[0].blocks > gaps.at(-1).blocks);
  const withReviews = A.recommend(s.adaptive, s.reviews, TOPICS, EXERCISES, { now, premium: true });
  assert.equal(withReviews.competencyId, "limits");
  const limitsEntry = A.recommendations(s.adaptive, reviewsCleared, TOPICS, EXERCISES, { now, premium: true }, 99).find(r => r.competencyId === "derivative");
  assert.ok(!limitsEntry || limitsEntry.exercise.difficulty !== "Avancé");
  // Une fois la base reconstruite, la recommandation avance dans le graphe.
  for (let day = 0; day < 6; day++) session(s, day, 2, success);
  assert.ok(ready(A.estimate(s.adaptive, "limits")));
  assert.ok(ready(A.estimate(s.adaptive, "continuity")));
});

test("profil 5, maîtrise puis oublis réguliers : intervalles raccourcis, plus courts que sans oubli", () => {
  const run = forgetful => {
    const s = blank(); let reviews = 0, longest = 0;
    for (let day = 0; day < 90; day++) {
      session(s, day, 3, rec => {
        if (rec.type !== "spaced-review") return { score: 1 };
        reviews++;
        return forgetful && reviews % 3 === 0 ? { score: 0, errorTags: ["definition"] } : { score: 1 };
      });
    }
    const all = Object.values(s.reviews);
    longest = all.reduce((sum, r) => sum + r.interval, 0) / all.length;
    return { s, longest, lapses: all.reduce((sum, r) => sum + r.lapses, 0) };
  };
  const steady = run(false), forgetful = run(true);
  assert.ok(forgetful.lapses > 0);
  assert.equal(steady.lapses, 0);
  assert.ok(forgetful.longest < steady.longest, forgetful.longest + " >= " + steady.longest);
});
