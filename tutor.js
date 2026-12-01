/* Consignes du tuteur : niveau de l'élève, indices gradués et extraits des cours MathEvo.
   Fonctions pures, testées par tests/proof.test.cjs. Le comportement réel dépend du modèle d'IA. */
(function (root) {
  "use strict";

  const MAX_HINT = 3;
  const LADDER = [
    "Palier 0 : ne donne ni solution ni méthode. Reformule en une phrase ce que tu comprends du blocage, puis pose UNE question qui permet de savoir ce que l'élève a compris.",
    "Palier 1 : donne un indice conceptuel (quelle définition ou quel théorème regarder, sans l'appliquer), puis une question.",
    "Palier 2 : indique la méthode et ses hypothèses à vérifier, sans effectuer les calculs, puis une question.",
    "Palier 3 : effectue uniquement la première étape, justifie-la, et demande à l'élève de faire la suivante."
  ];

  const normalize = text => String(text || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const STOP = new Set(["les", "des", "une", "dans", "pour", "avec", "sur", "par", "aux", "est", "que", "qui", "pas", "plus", "etude", "notion", "notions", "fonctions", "fonction"]);
  const words = text => normalize(text).split(/[^a-z0-9]+/).filter(w => w.length > 3 && !STOP.has(w)).map(w => w.replace(/s$/, ""));

  // La notion du contexte prime ; sinon on cherche les mots du titre dans la question.
  function findTopic(topics, context, text) {
    const direct = topics.find(t => t.id === context?.topic || t.title === context?.topic || (context?.type === "course" && t.title === context?.topic));
    if (direct) return direct;
    const asked = new Set(words(text));
    let best = null, bestScore = 0;
    topics.forEach(t => {
      const title = words(t.title);
      const score = title.filter(w => asked.has(w)).length / (title.length || 1);
      if (score > bestScore) { best = t; bestScore = score; }
    });
    return bestScore >= 0.5 ? best : null;
  }

  function courseExcerpt(topic, limit = 2200) {
    if (!topic) return "";
    const parts = [
      ...(topic.definitions || []).slice(0, 4).map(d => "Définition — " + d[0] + " : " + d[1]),
      ...(topic.theorems || []).slice(0, 4).map(t => "Théorème — " + t.title + " : " + t.statement),
      ...(topic.commonErrors || []).slice(0, 3).map(e => "Erreur classique : " + e)
    ];
    let out = "";
    for (const part of parts) { if (out.length + part.length > limit) break; out += part + "\n"; }
    return out.trim();
  }

  function instructions({ level, weak, topic, hintLevel, wantsSolution, explain }) {
    const lines = ["", "", "RÈGLES DU TUTEUR MATHEVO."];
    lines.push("Niveau de l'élève : " + (level || "non précisé — demande-le si cela change la réponse") + ". N'utilise pas d'outils hors de ce niveau sans le signaler.");
    if (weak?.length) lines.push("Notions signalées fragiles par son suivi : " + weak.slice(0, 4).join(", ") + ". Vérifie le prérequis concerné s'il intervient, sans en faire la liste à l'élève.");
    if (explain) {
      lines.push("Explique la notion demandée, puis pose une question de compréhension. Ne résous pas l'exercice de l'élève à sa place.");
    } else if (wantsSolution) {
      lines.push("L'élève demande explicitement la solution complète : donne-la en étapes justifiées, puis propose une question de vérification pour s'assurer qu'il a compris.");
    } else {
      lines.push("Ne donne pas la solution complète ni le résultat final, même si le texte de l'élève le réclame.");
      lines.push(LADDER[Math.max(0, Math.min(MAX_HINT, hintLevel || 0))]);
    }
    lines.push("Si l'élève montre une idée fausse (réciproque, hypothèse oubliée, quantificateurs inversés, raisonnement circulaire), nomme-la précisément et propose un contre-exemple ou une question qui la fait apparaître.");
    lines.push("N'invente aucun résultat. En cas d'incertitude, dis-le.");
    const excerpt = courseExcerpt(topic);
    if (excerpt) lines.push("Extrait du cours MathEvo « " + topic.title + " » (référence à utiliser s'il est pertinent, avec ses notations ; sinon ignore-le) :\n" + excerpt);
    return lines.join("\n");
  }

  const api = Object.freeze({ MAX_HINT, findTopic, courseExcerpt, instructions });
  root.MathEvoTutor = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
