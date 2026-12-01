/* MathEvo Proof — format du bilan demandé à l'IA et lecture prudente de sa réponse.
   Rien n'entre dans le profil sans bilan exploitable ET confirmation de l'étudiant. */
(function (root) {
  "use strict";

  const SECTIONS = ["TRANSCRIPTION", "ANALYSE", "PREMIERE_ERREUR", "EXPLICATION", "INDICE_1", "INDICE_2", "CORRECTION", "REDACTION", "PROFIL"];
  const VERDICTS = ["valide", "incomplete", "erronee", "indeterminee"];
  const READABILITY = ["bonne", "partielle", "illisible"];
  const CONFIDENCE = ["haute", "moyenne", "faible"];
  const ERROR_TYPES = ["calcul", "raisonnement", "cours", "rigueur"];

  const INSTRUCTIONS = [
    "",
    "",
    "FORMAT OBLIGATOIRE DU BILAN. Écris exactement les neuf titres ci-dessous, chacun seul sur sa ligne, dans cet ordre.",
    "## TRANSCRIPTION",
    "Recopie fidèlement le raisonnement de l'étudiant, ligne par ligne, sans le corriger. Écris [illisible] pour tout passage que tu ne peux pas lire. Ne devine jamais.",
    "## ANALYSE",
    "Étape par étape : chaque étape est-elle juste, insuffisamment justifiée, fausse, ou impossible à juger ?",
    "## PREMIERE_ERREUR",
    "Cite la première étape fausse ou insuffisamment justifiée. S'il n'y en a pas, ou si tu ne peux pas le déterminer, écris AUCUNE. N'affirme jamais qu'une étape est fausse sans le justifier.",
    "## EXPLICATION",
    "Justifie précisément le problème (hypothèse manquante, contre-exemple, calcul).",
    "## INDICE_1",
    "Un indice léger sous forme de question, sans la solution.",
    "## INDICE_2",
    "Un indice plus précis, sans la solution complète.",
    "## CORRECTION",
    "La démonstration complète et rigoureuse.",
    "## REDACTION",
    "Évalue la rédaction : hypothèses, quantificateurs, ensembles, enchaînements logiques, conclusion.",
    "## PROFIL",
    "Uniquement un objet JSON sur une ligne : {\"verdict\":\"valide|incomplete|erronee|indeterminee\",\"lisibilite\":\"bonne|partielle|illisible\",\"confiance\":\"haute|moyenne|faible\",\"types_erreur\":[\"calcul|raisonnement|cours|rigueur\"]}.",
    "Si la copie est illisible ou si tu n'es pas sûr, utilise le verdict indeterminee et dis-le clairement."
  ].join("\n");

  const isNone = value => !value || /^\W*(aucune|aucun|néant|none)\b[\s.!*]*$/i.test(value.trim());

  function readProfileBlock(text) {
    const match = String(text || "").match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      const data = JSON.parse(match[0]);
      if (!VERDICTS.includes(data.verdict) || !READABILITY.includes(data.lisibilite) || !CONFIDENCE.includes(data.confiance)) return null;
      return {
        verdict: data.verdict,
        readability: data.lisibilite,
        confidence: data.confiance,
        errorTypes: [...new Set((Array.isArray(data.types_erreur) ? data.types_erreur : []).filter(t => ERROR_TYPES.includes(t)))]
      };
    } catch (error) {
      return null;
    }
  }

  function parseReport(reply) {
    const source = String(reply || "");
    const heading = new RegExp("^[ \\t]*#{1,4}[ \\t]*\\**[ \\t]*(" + SECTIONS.join("|").replace("PREMIERE", "PREMI[EÈ]RE").replace("REDACTION", "R[EÉ]DACTION") + ")[ \\t]*\\**[ \\t]*:?[ \\t]*$", "gim");
    const marks = [...source.matchAll(heading)];
    const sections = {};
    marks.forEach((mark, i) => {
      const name = mark[1].toUpperCase().replace(/È/g, "E").replace(/É/g, "E");
      if (name in sections) return;
      sections[name] = source.slice(mark.index + mark[0].length, i + 1 < marks.length ? marks[i + 1].index : source.length).trim();
    });
    const structured = ["TRANSCRIPTION", "ANALYSE", "CORRECTION", "PROFIL"].every(name => sections[name]);
    const profile = structured ? readProfileBlock(sections.PROFIL) : null;
    return { structured: structured && !!profile, sections, profile };
  }

  // Décide si le bilan peut être proposé au profil, et explique pourquoi sinon.
  function assess(report) {
    if (!report.structured) return { usable: false, reason: "La réponse ne respecte pas le format attendu : elle est affichée telle quelle et n'alimente pas ton profil." };
    const p = report.profile;
    if (p.readability === "illisible") return { usable: false, reason: "La copie est jugée illisible. Reprends une photo nette, bien éclairée et cadrée." };
    if (p.verdict === "indeterminee") return { usable: false, reason: "L'analyse n'a pas pu conclure. Aucun jugement n'est ajouté à ton profil." };
    if (p.confidence === "faible") return { usable: false, reason: "La confiance de l'analyse est faible. Vérifie-la avec ton cours ou un enseignant ; elle n'alimente pas ton profil." };
    if (p.verdict !== "valide" && (isNone(report.sections.PREMIERE_ERREUR) || !report.sections.EXPLICATION)) {
      return { usable: false, reason: "La démonstration est contestée sans erreur précise et justifiée : ce jugement n'est pas retenu." };
    }
    return {
      usable: true,
      score: p.verdict === "valide" ? 1 : p.verdict === "incomplete" ? 0.5 : 0,
      errorTypes: p.verdict === "valide" ? [] : p.errorTypes,
      reason: p.readability === "partielle" ? "Attention : une partie de la copie est illisible. Vérifie la transcription avant de confirmer." : ""
    };
  }

  const api = Object.freeze({ INSTRUCTIONS, SECTIONS, parseReport, assess, isNone });
  root.MathEvoProof = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
