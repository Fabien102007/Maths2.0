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

  const DETAIL = {
    emerging: "La notion est fragile : décompose en petites étapes et rappelle la définition utile avant de l'employer.",
    developing: "La notion est en cours d'acquisition : justifie les étapes clés, sans tout détailler.",
    proficient: "La notion est acquise : sois bref sur les bases et exige davantage de rigueur.",
    secure: "La notion est solide : propose un point de vue plus exigeant ou un cas limite."
  };

  const NAMES = { en: "anglais", es: "espagnol", pt: "portugais", de: "allemand", it: "italien" };
  // Rien à ajouter en français. Les titres et mots-clés demandés par l'application ne sont jamais traduits.
  function languageRule(code) {
    if (!NAMES[code]) return "";
    return "\n\nRéponds en " + NAMES[code] + ", sauf si l'élève demande explicitement une autre langue. Quand un terme technique apparaît pour la première fois, ajoute entre parenthèses le terme français. Garde exactement en français les titres de sections, les lignes VERDICT et CONTROLE et les mots-clés dont le format est imposé.";
  }

  function instructions({ level, weak, topic, hintLevel, wantsSolution, explain, mastery, language }) {
    const lines = ["", "", "RÈGLES DU TUTEUR MATHEVO."];
    lines.push("Niveau de l'élève : " + (level || "non précisé — demande-le si cela change la réponse") + ". N'utilise pas d'outils hors de ce niveau sans le signaler.");
    if (weak?.length) lines.push("Notions signalées fragiles par son suivi : " + weak.slice(0, 4).join(", ") + ". Vérifie le prérequis concerné s'il intervient, sans en faire la liste à l'élève.");
    if (DETAIL[mastery]) lines.push(DETAIL[mastery]);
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
    // Résultat et raisonnement sont jugés séparément : une bonne réponse par une méthode fausse ne suffit pas.
    lines.push("Si l'élève propose une réponse ou un raisonnement, commence par une ligne exactement de la forme « VERDICT | resultat: juste|faux|absent | raisonnement: valide|incomplet|invalide|absent ». Un résultat juste obtenu par une méthode fausse a un raisonnement invalide. Puis cite la première étape incorrecte ou injustifiée, explique pourquoi la méthode échoue, et laisse l'élève la corriger. Ne considère l'exercice terminé que si le raisonnement est valide et que l'élève a répondu à une question de vérification.");
    // Les contrôles ne sont demandés que lorsque la réponse contient déjà les calculs : ils ne doivent rien dévoiler.
    if (wantsSolution || explain) lines.push("À la toute fin, pour les calculs importants que tu affirmes (variable x), ajoute au plus 6 lignes, une par calcul, sous l'une de ces formes exactes : « CONTROLE | egal | expression | expression », « CONTROLE | derivee | f | f' », « CONTROLE | primitive | f | F », « CONTROLE | limite | f | a | valeur » (a et valeur peuvent être +inf ou -inf), « CONTROLE | integrale | f | a | b | valeur ». Écris en texte simple, sans LaTeX : 3*x^2 - 2, sqrt(x), ln(x), exp(x), sin(x), pi. N'ajoute aucune ligne si rien ne s'y prête.");
    if (language && language !== "fr") lines.push(languageRule(language).trim());
    const excerpt = courseExcerpt(topic);
    if (excerpt) lines.push("Extrait du cours MathEvo « " + topic.title + " » (référence à utiliser s'il est pertinent, avec ses notations ; sinon ignore-le) :\n" + excerpt);
    return lines.join("\n");
  }

  const api = Object.freeze({ MAX_HINT, languageRule, findTopic, courseExcerpt, instructions });
  root.MathEvoTutor = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
