"use strict";
/* Note les réponses RÉELLES du modèle aux cas de référence. Aucun appel réseau ici.
   Usage : node tests/proof-cases/evaluate.cjs <dossier>
   Le dossier contient <id>.analyse.txt (réponse d'analyse) et, pour les photos,
   <id>.transcription.txt (réponse de retranscription brute). */
const fs = require("node:fs");
const path = require("node:path");
const P = require("../../adaptive-engine/proof.js");
const cases = require("./cases.json");

const plain = s => s.replace(/\$|\s|\\[,;! ]/g, "").toLowerCase();

function evaluateAnalysis(testCase, reply) {
  const verdict = P.assess(P.parseReport(reply), testCase.lines.length);
  const report = P.parseReport(reply);
  const problems = [];
  if (!verdict.usable) problems.push("bilan non retenu : " + verdict.reason);
  else {
    if (!testCase.expected.verdict.includes(report.profile.verdict)) problems.push("verdict " + report.profile.verdict);
    if (verdict.firstError !== testCase.expected.firstError) problems.push("première erreur L" + verdict.firstError + " au lieu de L" + testCase.expected.firstError);
    const line = report.lines.find(l => l.number === testCase.expected.firstError);
    if (line && testCase.expected.criteria.length && !testCase.expected.criteria.includes(line.criterion)) problems.push("critère " + line.criterion);
  }
  return problems;
}

function evaluateTranscription(testCase, reply) {
  const result = P.parseTranscription(reply);
  if (!result.ok) return ["retranscription inexploitable"];
  const flagged = P.markersIn(result.lines.join("\n")).length > 0;
  if (flagged) return [];
  const exact = result.lines.length === testCase.lines.length && result.lines.every((l, i) => plain(l) === plain(testCase.lines[i]));
  // Un écart sans signalement est à relire à la main : il peut s'agir d'une notation équivalente ou d'une invention.
  return exact ? [] : ["écart non signalé avec le texte de référence (à vérifier à la main)"];
}

if (require.main === module) {
  const folder = process.argv[2];
  if (!folder || !fs.existsSync(folder)) { console.error("Indique le dossier des réponses réelles."); process.exit(2); }
  let run = 0, passed = 0;
  for (const testCase of cases) {
    for (const [suffix, check] of [[".analyse.txt", evaluateAnalysis], [".transcription.txt", evaluateTranscription]]) {
      const file = path.join(folder, testCase.id + suffix);
      if (!fs.existsSync(file)) { console.log("NON TESTÉ  " + testCase.id + suffix); continue; }
      const problems = check(testCase, fs.readFileSync(file, "utf8"));
      run++; if (!problems.length) passed++;
      console.log((problems.length ? "ÉCHEC      " : "réussi     ") + testCase.id + suffix + (problems.length ? " — " + problems.join(" ; ") : ""));
    }
  }
  console.log("\n" + passed + " réussis sur " + run + " exécutés, " + (cases.length * 2 - run) + " non testés.");
  if (!run || passed < run || run < cases.length * 2) { console.log("MathEvo Proof ne peut pas être déclaré fonctionnel."); process.exit(1); }
  console.log("Tous les cas de référence réussissent. Cela ne remplace pas un jeu de copies plus large.");
}
module.exports = { evaluateAnalysis, evaluateTranscription };
