"use strict";
/* Réponses d'IA SIMULÉES : ces tests portent sur les contrôles de l'application, pas sur la qualité d'un modèle. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const P = require("../adaptive-engine/proof.js");
const T = require("../tutor.js");
const cases = require("./proof-cases/cases.json");
const { evaluateAnalysis, evaluateTranscription } = require("./proof-cases/evaluate.cjs");

function reply(count, { first = null, status = "fausse", criterion = "implication", verdict = first ? "erronee" : "valide", confidence = "haute", announced, lines, explanation = "Justification détaillée du problème." } = {}) {
  const rows = lines || Array.from({ length: count }, (_, i) => i + 1 === first ? `L${i + 1} | ${status} | ${criterion} | Le signe du facteur n'est pas connu ici.` : `L${i + 1} | juste | aucun | `);
  return ["## LIGNES", ...rows, "## PREMIÈRE_ERREUR", announced ?? (first ? "L" + first : "AUCUNE"), "## EXPLICATION", explanation, "## INDICE_1", "Question ?", "## INDICE_2", "Précision.",
    "## CORRECTION", "Démonstration.", "## RÉDACTION", "Remarques.", "## PROFIL", JSON.stringify({ verdict, confiance: confidence, types_erreur: first ? ["raisonnement", "inconnu"] : [] })].join("\n");
}
const judge = (text, count) => P.assess(P.parseReport(text), count);

test("retranscription : lignes numérotées, sans évaluation ajoutée", () => {
  const result = P.parseTranscription("## TRANSCRIPTION\nL1 : Soit $x>0$.\nL2: [illisible]\n## COMMENTAIRE\nL3 : intrus");
  assert.deepEqual(result.lines, ["Soit $x>0$.", "[illisible]"]);
  assert.equal(P.parseTranscription("Voici ma lecture : x>0").ok, false);
});

test("aucune analyse tant qu'un doute de lecture subsiste", () => {
  for (const text of ["x = [illisible]", "[ambigu : u ou v] > 0", "ok\n[ Ambigu: 1 ou l ]"]) assert.equal(P.checkConfirmed(text).ok, false, text);
  assert.equal(P.checkConfirmed("Soit $u>0$.\nDonc $2u>0$.").ok, true);
  assert.equal(P.checkConfirmed("   ").ok, false);
  assert.equal(P.checkConfirmed(Array(61).fill("a").join("\n")).ok, false);
});

test("la consigne d'analyse contient exactement le texte confirmé et les critères demandés", () => {
  const text = P.analysisInstructions(["ligne A", "ligne B"]);
  assert.ok(text.includes("L1 : ligne A\nL2 : ligne B"));
  for (const word of ["équivalences", "hypothèses", "quantificateurs", "ensembles", "calculs", "justifications", "circulaire", "doute_lecture"]) assert.ok(text.includes(word), word);
});

for (const testCase of cases) {
  test("pipeline simulé — " + testCase.type, () => {
    const first = testCase.expected.firstError;
    const out = judge(reply(testCase.lines.length, { first, criterion: testCase.expected.criteria[0] || "aucun", verdict: testCase.expected.verdict[0] }), testCase.lines.length);
    assert.equal(out.usable, true, out.reason);
    assert.equal(out.firstError, first);
    assert.equal(out.score, first ? 0 : 1);
    assert.deepEqual(evaluateAnalysis(testCase, reply(testCase.lines.length, { first, criterion: testCase.expected.criteria[0] || "aucun", verdict: testCase.expected.verdict[0] })), []);
  });
}

test("l'évaluateur signale une mauvaise ligne et une retranscription inventée", () => {
  const circular = cases.find(c => c.id === "05-circulaire");
  assert.notDeepEqual(evaluateAnalysis(circular, reply(4, { first: 3, criterion: "coherence" })), []);
  const ambiguous = cases.find(c => c.id === "07-ecriture-ambigue");
  assert.notDeepEqual(evaluateTranscription(ambiguous, "## TRANSCRIPTION\nL1 : On pose $w=uv$.\nL2 : $w'=u'u+uu'$."), []);
  assert.deepEqual(evaluateTranscription(ambiguous, "## TRANSCRIPTION\nL1 : On pose $w=uv$.\nL2 : $w'=u'[ambigu : v ou u]+uv'$."), []);
});

test("réponses incomplètes ou contradictoires refusées", () => {
  const refused = {
    "ligne manquante": judge(reply(3), 4),
    "ligne en double": judge(reply(2, { lines: ["L1 | juste | aucun |", "L1 | juste | aucun |"] }), 2),
    "mauvaise première erreur": judge(reply(4, { first: 2, announced: "L3" }), 4),
    "première erreur sans numéro": judge(reply(4, { first: 2, announced: "la deuxième" }), 4),
    "valide avec une faute": judge(reply(4, { first: 2, verdict: "valide" }), 4),
    "erronée sans ligne fausse": judge(reply(3, { verdict: "erronee" }), 3),
    "faute sans critère": judge(reply(3, { first: 2, criterion: "aucun" }), 3),
    "faute sans justification": judge(reply(2, { first: 2, lines: ["L1 | juste | aucun |", "L2 | fausse | calcul | non"] }), 2),
    "statut inconnu": judge(reply(1, { lines: ["L1 | bof | aucun |"] }), 1),
    "indéterminée": judge(reply(2, { verdict: "indeterminee" }), 2),
    "confiance faible": judge(reply(2, { confidence: "faible" }), 2),
    "incomplète sans explication": judge(reply(2, { verdict: "incomplete", explanation: "" }), 2),
    "texte libre": judge("Ta preuve est fausse.", 2),
    "vide": judge("", 1)
  };
  for (const [name, out] of Object.entries(refused)) assert.equal(out.usable, false, name);
});

test("un doute de lecture n'est jamais compté comme une erreur mathématique", () => {
  const out = judge(reply(3, { first: 2, status: "doute_lecture", criterion: "aucun", verdict: "erronee" }), 3);
  assert.equal(out.usable, false);
  assert.match(out.reason, /pas une erreur mathématique/);
});

test("preuve incomplète sans ligne fautive : acceptée avec explication", () => {
  const out = judge(reply(2, { verdict: "incomplete", explanation: "La réciproque n'est pas traitée." }), 2);
  assert.equal(out.usable, true, out.reason);
  assert.equal(out.score, 0.5);
});

test("rendu des exercices : un « < » dans une formule reste du texte", () => {
  const ctx = vm.createContext({ window: {} });
  vm.runInContext(fs.readFileSync(path.resolve(__dirname, "..", "math-render.js"), "utf8"), ctx);
  const html = ctx.window.MathEvoRender.exerciseRichText("Pour $0<c<x$ et $a>b$ <img src=x>");
  assert.ok(html.includes("0&lt;c&lt;x") && html.includes("a&gt;b"), html);
  assert.ok(!html.includes("<img"), html);
});

/* ---- Tuteur ---- */
const root = path.resolve(__dirname, "..");
const context = vm.createContext({ window: {}, console });
for (const f of ["data.js", "curriculum.js", "course-revisions.js"]) vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), context);
const TOPICS = context.window.TOPICS;

test("tuteur : paliers gradués, solution seulement sur demande explicite", () => {
  const texts = [0, 1, 2, 3].map(hintLevel => T.instructions({ hintLevel }));
  assert.equal(new Set(texts).size, 4);
  for (const text of texts) assert.ok(text.includes("Ne donne pas la solution complète"));
  const solution = T.instructions({ hintLevel: 3, wantsSolution: true });
  assert.ok(!solution.includes("Ne donne pas la solution complète") && solution.includes("demande explicitement"));
});

test("tuteur : niveau, notions fragiles et extrait du bon cours", () => {
  const topic = T.findTopic(TOPICS, null, "je ne comprends pas la continuité");
  assert.equal(topic.id, "continuity");
  assert.equal(T.findTopic(TOPICS, { topic: "linear-maps" }, "aide").id, "linear-maps");
  assert.equal(T.findTopic(TOPICS, null, "bonjour"), null);
  const text = T.instructions({ level: "L1", weak: ["Limites et convergence"], topic, hintLevel: 1 });
  assert.ok(text.includes("L1") && text.includes("Limites et convergence") && text.includes("Extrait du cours MathEvo « Continuité »"));
  assert.ok(T.courseExcerpt(topic).length <= 2200);
});
