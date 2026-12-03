/* Titres et énoncés des exercices dans la langue choisie. Le français d'origine est conservé dans
   titleFr / questionFr. Seul l'affichage change : identifiants, thèmes et progression restent identiques. */
(function (root) {
  "use strict";
  const WORD = { en: "Exercise", es: "Ejercicio", pt: "Exercício", de: "Aufgabe", it: "Esercizio" };
  const GENERATED = /^(.*) — (Facile|Intermédiaire|Avancé) · Exercice (\d+)$/;

  // Une ligne = identifiant | titre (vide si généré) | énoncé.
  function parse(source) {
    const out = new Map();
    for (const line of String(source || "").split("\n")) {
      const first = line.indexOf(" | ");
      if (first < 0) continue;
      const rest = line.slice(first + 3);
      const second = rest.indexOf("| ");
      if (second < 0) continue;
      out.set(line.slice(0, first).trim(), { title: rest.slice(0, second).trim(), question: rest.slice(second + 2).trim() });
    }
    return out;
  }

  function apply(exercises, language, content, translate) {
    const rows = language === "fr" ? new Map() : parse(content && content[language]);
    for (const exercise of exercises) {
      if (exercise.questionFr === undefined) { exercise.questionFr = exercise.question; exercise.titleFr = exercise.title; }
      const row = rows.get(exercise.id);
      exercise.question = row ? row.question : exercise.questionFr;
      const generated = language !== "fr" && WORD[language] ? GENERATED.exec(exercise.titleFr) : null;
      exercise.title = generated
        ? translate(generated[1]) + " — " + translate(generated[2]) + " · " + WORD[language] + " " + generated[3]
        : (row && row.title) || exercise.titleFr;
    }
  }

  const api = { parse, apply, GENERATED };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  const P = root.MathEvoPrefs, i18n = root.MathEvoI18n;
  if (!root.document || !P || !i18n || !root.EXERCISES) return;

  const index = i18n.buildIndex(root.MathEvoLocales || []);
  let language = null;
  function update() {
    const next = P.get().language;
    if (next === language) return;
    const first = language === null;
    language = next;
    apply(root.EXERCISES, language, root.MathEvoContent, text => i18n.translate(text, language, index));
    if (!first) root.document.dispatchEvent(new root.CustomEvent("maths2:content-language"));
  }
  P.onChange(update);
  update();
})(typeof globalThis !== "undefined" ? globalThis : this);
