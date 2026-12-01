/* Graphe des prérequis entre les notions du catalogue.
   Deux forces :
   - « essentiel » : les prérequis du catalogue et les ajouts ci-dessous. Fragile, il redirige le travail ;
     non évalué, il interdit de recommander un exercice avancé.
   - « utile » : passerelles (surtout Terminale vers supérieur). Elles ne comptent que si elles sont fragiles,
     pour ne pas obliger un étudiant de L1 à repasser tout le lycée.
   Ces liens sont un choix pédagogique à faire relire par un enseignant. */
(function (root) {
  "use strict";

  const EXTRA_ESSENTIAL = {
    "differential-equations": ["integrals"]
  };

  const USEFUL = {
    "limits": ["term-sequences", "term-functions"],
    "derivative": ["term-functions"],
    "series": ["term-sequences", "integrals"],
    "vector-spaces": ["term-vectors"],
    "euclidean": ["term-vectors"],
    "polynomials": ["term-equations"],
    "complex": ["term-complex", "trigonometry"],
    "eigenvalues": ["polynomials", "linear-systems"],
    "multivariable": ["vector-spaces"],
    "probability": ["term-probability"]
  };

  // Rang de chaque niveau : un prérequis essentiel ne doit jamais venir d'un niveau plus avancé.
  const LEVEL_RANK = { "Lycée": 0, "Terminale": 0, "L1": 1, "Prépa": 2, "L2": 2 };

  function enrich(topics) {
    const ids = new Set(topics.map(t => t.id));
    const known = list => [...new Set(list || [])].filter(id => ids.has(id));
    return topics.map(t => {
      const prerequisites = known([...(t.prerequisites || []), ...(EXTRA_ESSENTIAL[t.id] || [])]);
      return {
        id: t.id,
        title: t.title,
        level: t.level,
        prerequisites,
        useful: known([...(t.useful || []), ...(USEFUL[t.id] || [])]).filter(id => !prerequisites.includes(id))
      };
    });
  }

  const index = nodes => new Map(nodes.map(n => [n.id, n]));

  // Retourne un cycle sous forme de liste d'identifiants, ou null.
  function findCycle(nodes) {
    const byId = index(nodes), done = new Set(), path = [];
    let cycle = null;
    const visit = id => {
      if (cycle || done.has(id)) return;
      const at = path.indexOf(id);
      if (at >= 0) { cycle = path.slice(at).concat(id); return; }
      path.push(id);
      const node = byId.get(id);
      [...(node.prerequisites || []), ...(node.useful || [])].filter(p => byId.has(p)).forEach(visit);
      path.pop();
      done.add(id);
    };
    nodes.forEach(n => visit(n.id));
    return cycle;
  }

  // Tous les prérequis essentiels, directs et indirects, les plus fondamentaux d'abord.
  function ancestors(nodes, id) {
    const byId = index(nodes), seen = new Set([id]), ordered = [];
    const visit = current => {
      ((byId.get(current) || {}).prerequisites || []).forEach(p => {
        if (seen.has(p) || !byId.has(p)) return;
        seen.add(p);
        visit(p);
        ordered.push(p);
      });
    };
    visit(id);
    return ordered;
  }

  // Nombre de notions qui dépendent (directement ou non) de celle-ci.
  function dependentCounts(nodes) {
    const counts = Object.fromEntries(nodes.map(n => [n.id, 0]));
    nodes.forEach(n => ancestors(nodes, n.id).forEach(p => { counts[p]++; }));
    return counts;
  }

  const api = Object.freeze({ EXTRA_ESSENTIAL, USEFUL, LEVEL_RANK, enrich, findCycle, ancestors, dependentCounts });
  root.MathEvoGraph = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
