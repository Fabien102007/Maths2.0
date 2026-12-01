/* Expériences d'algèbre linéaire en dimension 2. Une matrice est [a, b, c, d], lignes (a b) et (c d). */
(function (root) {
  "use strict";
  const M = root.MathEvoLabMath, { COLORS: C, format } = root.MathEvoPlot, add = root.MathEvoLab.register;
  const R = String.raw;
  const f2 = (v, d = 3) => format(v, d);
  const tx = (v, d = 3) => format(v, d).replace(",", "{,}");
  const mat = m => R`\begin{pmatrix}${tx(m[0])}&${tx(m[1])}\\ ${tx(m[2])}&${tx(m[3])}\end{pmatrix}`;
  const vec = v => R`\begin{pmatrix}${tx(v[0])}\\ ${tx(v[1])}\end{pmatrix}`;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const snap = v => { const r = clamp(Math.round(v * 10) / 10, -5, 5); return Math.abs(r - Math.round(r)) <= 0.101 ? Math.round(r) : r; };
  const square = { x: [-6, 6], y: [-4.5, 4.5], equal: true };
  const view = () => square;
  const dragVector = (s, key, color, id) => ({ id: id || key, x: s[key][0], y: s[key][1], color, move: (x, y) => { s[key] = [snap(x), snap(y)]; } });

  // Quadrillage image du quadrillage unité par la matrice m : les droites restent des droites.
  function lattice(P, m, color, range = 8) {
    for (let k = -range; k <= range; k++) {
      P.line(M.apply(m, [k, -range]), M.apply(m, [k, range]), { color, width: k === 0 ? 1.6 : 1 });
      P.line(M.apply(m, [-range, k]), M.apply(m, [range, k]), { color, width: k === 0 ? 1.6 : 1 });
    }
  }
  const through = (P, direction, style) => { const u = M.unit(direction); P.line([-20 * u[0], -20 * u[1]], [20 * u[0], 20 * u[1]], style); };
  const PRESETS = [
    ["Étirement", [2, 0, 0, 0.5]], ["Cisaillement", [1, 1, 0, 1]], ["Rotation de 90°", [0, -1, 1, 0]], ["Symétrie", [0, 1, 1, 0]],
    ["Projection (rang 1)", [1, 0, 0, 0]], ["Rang 1 oblique", [1, 2, 0.5, 1]], ["Matrice nulle", [0, 0, 0, 0]], ["Homothétie", [2, 0, 0, 2]], ["Symétrique", [2, 1, 1, 2]], ["Triangulaire", [2, 1, 0, 1]]
  ];
  const matrixControl = value => ({ key: "A", type: "matrix", label: "Matrice A", value, presets: PRESETS });

  /* ---------- Vecteurs et sous-espaces ---------- */
  add({
    id: "vectors", category: "Algèbre", level: "Terminale", chapter: "Vecteurs et espaces vectoriels", title: "Combinaisons linéaires et sous-espace engendré",
    desc: "Déplace u et v, règle α et β, et observe l'ensemble de toutes les combinaisons.",
    state: () => ({ u: [2, 1], v: [-1, 2] }),
    controls: [
      { key: "alpha", type: "range", label: "Coefficient α", min: -3, max: 3, step: 0.1, value: 1, animate: true },
      { key: "beta", type: "range", label: "Coefficient β", min: -3, max: 3, step: 0.1, value: 0.5 },
      { key: "span", type: "toggle", label: "Montrer Vect(u, v)", value: true },
      { key: "dependent", type: "select", label: "Situation", value: "free", options: [["free", "u et v libres"], ["line", "v colinéaire à u"], ["zero", "u et v nuls"]], onChange: s => { if (s.dependent === "line") { s.u = [2, 1]; s.v = [-1, -0.5]; } else if (s.dependent === "zero") { s.u = [0, 0]; s.v = [0, 0]; } else { s.u = [2, 1]; s.v = [-1, 2]; } } }
    ],
    view,
    draw(P, s) {
      const d = s.u[0] * s.v[1] - s.u[1] * s.v[0], dimension = Math.abs(d) > 1e-9 ? 2 : M.norm(s.u) + M.norm(s.v) > 1e-9 ? 1 : 0;
      P.axes();
      if (s.span && dimension === 2) lattice(P, [s.u[0], s.v[0], s.u[1], s.v[1]], "rgba(85,214,168,.22)", 6);
      if (s.span && dimension === 1) through(P, M.norm(s.u) > 1e-9 ? s.u : s.v, { color: C.green, width: 3 });
      const au = [s.alpha * s.u[0], s.alpha * s.u[1]], w = [au[0] + s.beta * s.v[0], au[1] + s.beta * s.v[1]];
      P.line([0, 0], au, { color: C.blue, width: 2, dash: [5, 4] }); P.line(au, w, { color: C.amber, width: 2, dash: [5, 4] });
      P.arrow([0, 0], s.u, { color: C.blue, label: "u" }); P.arrow([0, 0], s.v, { color: C.amber, label: "v" }); P.arrow([0, 0], w, { color: C.white, label: "αu + βv" });
    },
    handles: s => [dragVector(s, "u", C.blue), dragVector(s, "v", C.amber)],
    info(s) {
      const d = s.u[0] * s.v[1] - s.u[1] * s.v[0], dimension = Math.abs(d) > 1e-9 ? 2 : M.norm(s.u) + M.norm(s.v) > 1e-9 ? 1 : 0;
      const w = [s.alpha * s.u[0] + s.beta * s.v[0], s.alpha * s.u[1] + s.beta * s.v[1]];
      return { formulas: [R`\alpha u+\beta v=${tx(s.alpha, 1)}${vec(s.u)}+(${tx(s.beta, 1)})${vec(s.v)}=${vec(w)}`, R`\det(u,v)=${tx(d)}\qquad\dim\operatorname{Vect}(u,v)=${dimension}`], steps: [dimension === 2 ? "(u, v) est libre : c'est une base du plan, et chaque vecteur a un unique couple de coordonnées." : dimension === 1 ? "La famille est liée : les combinaisons ne remplissent qu'une droite passant par l'origine." : "Seul le vecteur nul est engendré."], status: { ok: dimension === 2, text: dimension === 2 ? "Famille libre et génératrice du plan." : "Famille liée." } };
    },
    legend: [[C.blue, "u (glissable)"], [C.amber, "v (glissable)"], [C.white, "combinaison"], [C.green, "sous-espace engendré"]],
    question: "Place v pour que toutes les combinaisons restent sur une droite : que vaut alors le déterminant ?",
    insight: "Un sous-espace engendré contient toujours le vecteur nul : jamais une droite qui évite l'origine."
  });

  /* ---------- Applications linéaires et matrices ---------- */
  const blend = (A, t) => [1 + (A[0] - 1) * t, A[1] * t, A[2] * t, 1 + (A[3] - 1) * t];
  add({
    id: "linearmap", category: "Algèbre", level: "L1", chapter: "Applications linéaires et matrices", title: "Une matrice déforme le plan",
    desc: "Les colonnes de A sont les images des vecteurs de base. Déplace-les, ou anime la déformation.",
    state: () => ({ x: [1.5, 1] }),
    controls: [
      matrixControl([1.5, 1, 0.5, 1]),
      { key: "t", type: "range", label: "Déformation (0 : identité, 1 : A)", min: 0, max: 1, step: 0.01, value: 1, animate: true, duration: 4 },
      { key: "grid", type: "toggle", label: "Montrer le quadrillage déformé", value: true },
      { key: "second", type: "toggle", label: "Comparer composer : appliquer A deux fois (A²)", value: false }
    ],
    view,
    draw(P, s) {
      const m = blend(s.A, s.t);
      P.axes();
      if (s.grid) lattice(P, m, "rgba(108,178,255,.28)");
      P.polygon([[0, 0], M.apply(m, [1, 0]), M.apply(m, [1, 1]), M.apply(m, [0, 1])], { fill: "rgba(85,214,168,.28)", color: C.green, width: 1.5 });
      P.arrow([0, 0], [m[0], m[2]], { color: C.blue, label: "A e₁" }); P.arrow([0, 0], [m[1], m[3]], { color: C.amber, label: "A e₂" });
      P.arrow([0, 0], s.x, { color: C.muted, label: "x", dash: [5, 4] }); P.arrow([0, 0], M.apply(m, s.x), { color: C.white, label: "Ax" });
      if (s.second) P.arrow([0, 0], M.apply(M.multiply(s.A, s.A), s.x), { color: C.violet, label: "A²x" });
    },
    handles(s) {
      const list = [dragVector(s, "x", C.muted)];
      if (s.t === 1) {
        list.push({ id: "e1", x: s.A[0], y: s.A[2], color: C.blue, move: (x, y) => { s.A = [snap(x), s.A[1], snap(y), s.A[3]]; } });
        list.push({ id: "e2", x: s.A[1], y: s.A[3], color: C.amber, move: (x, y) => { s.A = [s.A[0], snap(x), s.A[2], snap(y)]; } });
      }
      return list;
    },
    info(s) {
      const Ax = M.apply(s.A, s.x);
      return { formulas: [R`A=${mat(s.A)},\quad Ax=${tx(s.x[0])}\,Ae_1+(${tx(s.x[1])})\,Ae_2=${vec(Ax)}`, ...(s.second ? [R`A^2=${mat(M.multiply(s.A, s.A))},\quad A^2x=${vec(M.apply(M.multiply(s.A, s.A), s.x))}`] : []), R`\det A=${tx(M.det(s.A))},\quad\operatorname{rg}A=${M.rank(s.A)}`], steps: ["Par linéarité, l'image de tout vecteur est déterminée par les images de e₁ et e₂.", s.t < 1 ? "Les images intermédiaires sont celles de (1 − t)I + tA : une transition d'affichage, pas une propriété de A." : "Le quadrillage image reste formé de droites parallèles et régulièrement espacées, ou s'aplatit."], status: null };
    },
    legend: [[C.blue, "première colonne"], [C.amber, "seconde colonne"], [C.green, "image du carré unité"], [C.white, "Ax"], [C.violet, "A²x"]],
    question: "Peux-tu obtenir une rotation de 90° en déplaçant uniquement les deux colonnes ?",
    insight: "Lire une matrice colonne par colonne donne immédiatement l'action géométrique."
  });

  /* ---------- Déterminant ---------- */
  add({
    id: "determinant", category: "Algèbre", level: "L1", chapter: "Applications linéaires et matrices", title: "Déterminant : aire orientée",
    desc: "Déplace les deux vecteurs : l'aire, le signe et l'alignement suivent en direct.",
    state: () => ({ u: [3, 0.5], v: [1, 2] }),
    controls: [
      { key: "shear", type: "range", label: "Ajouter k·u à v", min: -2, max: 2, step: 0.1, value: 0, animate: true },
      { key: "swap", type: "toggle", label: "Échanger u et v", value: false },
      { key: "steps", type: "toggle", label: "Montrer la hauteur", value: true }
    ],
    view,
    draw(P, s) {
      const base = [s.v[0] + s.shear * s.u[0], s.v[1] + s.shear * s.u[1]], u = s.swap ? base : s.u, v = s.swap ? s.u : base, d = u[0] * v[1] - u[1] * v[0];
      P.axes();
      P.polygon([[0, 0], u, [u[0] + v[0], u[1] + v[1]], v], { fill: d >= 0 ? "rgba(85,214,168,.25)" : "rgba(179,162,255,.28)", color: d >= 0 ? C.green : C.violet, width: 1.5 });
      if (s.steps) { const p = M.project(v, u); if (p) { P.line(v, p.vector, { color: C.red, width: 2, dash: [5, 4] }); P.line([0, 0], p.vector, { color: C.red, width: 1, dash: [2, 4] }); } }
      P.arrow([0, 0], u, { color: C.blue, label: s.swap ? "v′" : "u" }); P.arrow([0, 0], v, { color: C.amber, label: s.swap ? "u" : "v′" });
    },
    handles: s => [dragVector(s, "u", C.blue), { id: "v", x: s.v[0], y: s.v[1], color: C.amber, move: (x, y) => { s.v = [snap(x), snap(y)]; } }],
    info(s) {
      const base = [s.v[0] + s.shear * s.u[0], s.v[1] + s.shear * s.u[1]], u = s.swap ? base : s.u, v = s.swap ? s.u : base, d = u[0] * v[1] - u[1] * v[0];
      return { formulas: [R`\det${mat([u[0], v[0], u[1], v[1]])}=(${tx(u[0])})(${tx(v[1])})-(${tx(v[0])})(${tx(u[1])})=${tx(d)}`, R`\text{aire}=|\det|=${tx(Math.abs(d))}`], steps: ["Ajouter k·u à l'autre vecteur déforme le parallélogramme sans changer sa hauteur : le déterminant est inchangé.", "Échanger les deux vecteurs change le signe du déterminant."], status: { ok: Math.abs(d) > 1e-9, text: Math.abs(d) < 1e-9 ? "Vecteurs colinéaires : aire nulle, matrice non inversible." : d > 0 ? "Orientation directe (déterminant positif)." : "Orientation indirecte (déterminant négatif)." } };
    },
    legend: [[C.blue, "premier vecteur"], [C.amber, "second vecteur"], [C.green, "aire positive"], [C.violet, "aire négative"], [C.red, "hauteur"]],
    question: "Pourquoi le curseur k ne change-t-il jamais la valeur du déterminant ?",
    insight: "Le déterminant est linéaire en chaque colonne et nul si deux colonnes sont égales."
  });

  /* ---------- Noyau et image ---------- */
  add({
    id: "kernel", category: "Algèbre", level: "L1", chapter: "Applications linéaires et matrices", title: "Noyau, image et théorème du rang",
    desc: "Déplace x : en le faisant glisser le long du noyau, son image ne bouge pas.",
    state: () => ({ x: [2, 0.5] }),
    controls: [
      matrixControl([1, 2, 0.5, 1]),
      { key: "slide", type: "range", label: "Ajouter à x un multiple du vecteur du noyau", min: -3, max: 3, step: 0.1, value: 0, animate: true, visible: s => M.rank(s.A) < 2 },
      { key: "showKernel", type: "toggle", label: "Montrer le noyau", value: true },
      { key: "showImage", type: "toggle", label: "Montrer l'image", value: true }
    ],
    view,
    draw(P, s) {
      const k = M.kernelImage(s.A);
      P.axes();
      const direction = k.kernel[0] ? M.unit(k.kernel[0]) : [0, 0], moved = [s.x[0] + s.slide * direction[0], s.x[1] + s.slide * direction[1]];
      if (s.showImage) { if (k.rank === 1) through(P, k.image[0], { color: C.amber, width: 4 }); else if (k.rank === 2) lattice(P, s.A, "rgba(244,189,98,.18)"); else P.point([0, 0], { color: C.amber, r: 9 }); }
      if (s.showKernel) { if (k.rank === 1) through(P, k.kernel[0], { color: C.violet, width: 3 }); else if (k.rank === 0) { const b = P.bounds(); P.polygon([[b.xmin, b.ymin], [b.xmax, b.ymin], [b.xmax, b.ymax], [b.xmin, b.ymax]], { fill: "rgba(179,162,255,.16)" }); } else P.point([0, 0], { color: C.violet, r: 8 }); }
      if (k.rank === 1 && Math.abs(s.slide) > 0) P.line(s.x, moved, { color: C.violet, width: 2, dash: [5, 4] });
      P.arrow([0, 0], moved, { color: C.blue, label: "x" }); P.arrow([0, 0], M.apply(s.A, moved), { color: C.white, label: "Ax" });
    },
    handles: s => [dragVector(s, "x", C.blue)],
    info(s) {
      const k = M.kernelImage(s.A), direction = k.kernel[0] ? M.unit(k.kernel[0]) : [0, 0], moved = [s.x[0] + (k.rank < 2 ? s.slide : 0) * direction[0], s.x[1] + (k.rank < 2 ? s.slide : 0) * direction[1]];
      const kernel = k.rank === 2 ? R`\ker A=\{0\}` : k.rank === 0 ? R`\ker A=\mathbb R^2` : R`\ker A=\operatorname{Vect}${vec(k.kernel[0])}`;
      const image = k.rank === 2 ? R`\operatorname{Im}A=\mathbb R^2` : k.rank === 0 ? R`\operatorname{Im}A=\{0\}` : R`\operatorname{Im}A=\operatorname{Vect}${vec(k.image[0])}`;
      return { formulas: [R`A=${mat(s.A)},\quad x=${vec(moved)},\quad Ax=${vec(M.apply(s.A, moved))}`, kernel + R`,\qquad ` + image, R`\dim\ker A+\operatorname{rg}A=${k.kernel.length}+${k.rank}=2`], steps: [k.rank === 2 ? "A est injective et surjective : bijective." : "Deux vecteurs qui diffèrent d'un élément du noyau ont la même image : A n'est pas injective.", "Le noyau vit dans l'espace de départ, l'image dans l'espace d'arrivée ; ils sont ici superposés sur le même dessin."], status: null };
    },
    legend: [[C.blue, "x"], [C.white, "Ax"], [C.violet, "noyau"], [C.amber, "image"]],
    question: "Choisis « Rang 1 oblique » : quels vecteurs ont la même image que x ?",
    insight: "L'ensemble des antécédents de Ax est x + ker A."
  });

  /* ---------- Valeurs et vecteurs propres ---------- */
  const eigenSummary = (A, e) => e.kind === "complex" ? { ok: false, text: "Aucune valeur propre réelle : aucune direction n'est conservée sur ℝ." }
    : e.kind === "scalar" ? { ok: true, text: "A = λI : tout vecteur non nul est propre." }
      : e.kind === "defective" ? { ok: false, text: "Une seule direction propre pour une valeur double : A n'est pas diagonalisable." }
        : { ok: true, text: "Deux valeurs propres distinctes : A est diagonalisable." };
  const aligned = (A, v) => { const w = M.apply(A, v), size = M.norm(v) * M.norm(w); return size < 1e-9 || Math.abs(v[0] * w[1] - v[1] * w[0]) / size < 0.025; };
  add({
    id: "eigen", category: "Algèbre", level: "L1", chapter: "Réduction", title: "Chercher les directions propres",
    desc: "Fais tourner v : quand Av est aligné avec v, tu as trouvé une direction propre.",
    controls: [
      matrixControl([2, 1, 1, 2]),
      { key: "angle", type: "range", label: "Direction de v (degrés)", min: 0, max: 360, step: 1, value: 10, animate: true, duration: 16, format: v => v + "°" },
      { key: "lines", type: "toggle", label: "Révéler les droites propres", value: false },
      { key: "ellipse", type: "toggle", label: "Montrer l'image du cercle unité", value: true }
    ],
    view,
    draw(P, s) {
      const e = M.eigen(s.A), t = s.angle * Math.PI / 180, v = [Math.cos(t) * 1.5, Math.sin(t) * 1.5], w = M.apply(s.A, v);
      P.axes();
      const circle = Array.from({ length: 121 }, (_, i) => [1.5 * Math.cos(i * Math.PI / 60), 1.5 * Math.sin(i * Math.PI / 60)]);
      P.polyline(circle, { color: "rgba(108,178,255,.5)", width: 1.4 });
      if (s.ellipse) P.polyline(circle.map(p => M.apply(s.A, p)), { color: "rgba(244,189,98,.65)", width: 1.6 });
      if (s.lines) { if (e.kind === "scalar") P.polyline(circle, { color: C.green, width: 3 }); else for (const direction of e.vectors) through(P, direction, { color: C.green, width: 2, dash: [7, 4] }); }
      const hit = aligned(s.A, v);
      if (hit) through(P, v, { color: C.green, width: 3 });
      P.arrow([0, 0], v, { color: C.blue, label: "v" }); P.arrow([0, 0], w, { color: hit ? C.green : C.amber, label: "Av" });
    },
    handles: s => { const t = s.angle * Math.PI / 180; return [{ id: "v", x: 1.5 * Math.cos(t), y: 1.5 * Math.sin(t), color: C.blue, move: (x, y) => { let d = Math.round(Math.atan2(y, x) * 180 / Math.PI); if (d < 0) d += 360; s.angle = d; } }]; },
    info(s) {
      const e = M.eigen(s.A), t = s.angle * Math.PI / 180, v = [Math.cos(t), Math.sin(t)], w = M.apply(s.A, v);
      const values = e.kind === "complex" ? R`\lambda=${tx(e.real)}\pm ${tx(e.imaginary)}\,i` : R`\lambda_1=${tx(e.values[0])},\quad\lambda_2=${tx(e.values[1])}`;
      const vectors = e.kind === "scalar" ? [R`E_\lambda=\mathbb R^2`] : e.vectors.map((u, i) => R`E_{\lambda_${i + 1}}=\operatorname{Vect}${vec(u)}`);
      return { formulas: [R`A=${mat(s.A)}`, R`\chi_A(\lambda)=\lambda^2-(${tx(M.trace(s.A))})\lambda+(${tx(M.det(s.A))})`, values, ...(s.lines ? vectors : [])], steps: [aligned(s.A, v) ? "Av est (presque) colinéaire à v : le facteur v·Av vaut " + f2(M.dot(v, w), 3) + "." : "Av n'est pas colinéaire à v pour cette direction.", "La détection à l'écran a une tolérance : les valeurs exactes viennent du polynôme caractéristique."], status: eigenSummary(s.A, e) };
    },
    legend: [[C.blue, "v"], [C.amber, "Av"], [C.green, "direction propre"]],
    question: "Trouve les directions propres avant de les révéler. Que se passe-t-il pour une rotation ?",
    insight: "Un vecteur propre est un vecteur non nul dont la direction est conservée ; la valeur propre peut être négative ou nulle."
  });
  add({
    id: "charpoly", category: "Algèbre", level: "L1", chapter: "Réduction", title: "Polynôme caractéristique",
    desc: "Fais varier λ : les racines de det(A − λI) sont les valeurs pour lesquelles le plan s'aplatit.",
    controls: [
      matrixControl([2, 1, 1, 2]),
      { key: "lambda", type: "range", label: "λ", min: -4, max: 6, step: 0.05, value: 0, animate: true },
      { key: "mode", type: "select", label: "Représentation", value: "curve", options: [["curve", "Courbe λ ↦ det(A − λI)"], ["plane", "Image du plan par A − λI"]], resetView: true }
    ],
    view: s => s.mode === "plane" ? square : { x: [-4.5, 6.5], y: [-6, 12] },
    draw(P, s) {
      const chi = l => l * l - M.trace(s.A) * l + M.det(s.A), shifted = [s.A[0] - s.lambda, s.A[1], s.A[2], s.A[3] - s.lambda];
      if (s.mode === "plane") {
        P.axes(); lattice(P, shifted, "rgba(108,178,255,.28)");
        P.polygon([[0, 0], M.apply(shifted, [1, 0]), M.apply(shifted, [1, 1]), M.apply(shifted, [0, 1])], { fill: "rgba(85,214,168,.3)", color: C.green });
        return;
      }
      P.axes({ xLabel: "λ", yLabel: "χ(λ)" }); P.fn(chi, { color: C.violet, width: 3 });
      const e = M.eigen(s.A);
      for (const value of e.values) P.point([value, 0], { color: C.green, r: 6 });
      P.line([s.lambda, 0], [s.lambda, chi(s.lambda)], { color: C.amber, width: 2, dash: [5, 4] }); P.point([s.lambda, chi(s.lambda)], { color: C.amber });
    },
    handles: s => s.mode === "curve" ? [{ id: "lambda", x: s.lambda, y: 0, color: C.amber, move: x => { s.lambda = Number(clamp(Math.round(x * 20) / 20, -4, 6).toFixed(2)); } }] : [],
    info(s) {
      const shifted = [s.A[0] - s.lambda, s.A[1], s.A[2], s.A[3] - s.lambda], d = M.det(shifted), e = M.eigen(s.A);
      return { formulas: [R`A-\lambda I=${mat(shifted)}`, R`\det(A-\lambda I)=${tx(d, 4)}`], steps: ["det(A − λI) = 0 équivaut à : A − λI n'est pas injective, donc il existe v ≠ 0 avec Av = λv.", e.kind === "complex" ? "La courbe ne coupe pas l'axe : aucune valeur propre réelle." : "Racines : " + e.values.map(v => f2(v, 4)).join(" et ") + "."], status: Math.abs(d) < 0.02 ? { ok: true, text: "λ est (numériquement) une valeur propre : l'image du plan s'aplatit." } : null };
    },
    legend: [[C.violet, "polynôme caractéristique"], [C.green, "racines réelles"], [C.amber, "λ choisi"]],
    question: "Que voit-on dans la représentation du plan quand λ atteint une valeur propre ?",
    insight: "La multiplicité d'une racine ne donne pas à elle seule la dimension de l'espace propre."
  });

  /* ---------- Changement de base ---------- */
  add({
    id: "basis", category: "Algèbre", level: "L1", chapter: "Bases et changements de base", title: "Un même vecteur, d'autres coordonnées",
    desc: "Déplace les vecteurs de la nouvelle base : x ne bouge pas, ses coordonnées changent.",
    state: () => ({ v1: [1.5, 0.5], v2: [-0.5, 1.5], x: [2, 2] }),
    controls: [
      { key: "which", type: "select", label: "Quadrillage affiché", value: "both", options: [["both", "Les deux bases"], ["canonical", "Base canonique"], ["new", "Nouvelle base"]] },
      { key: "path", type: "toggle", label: "Montrer la décomposition x = a·v₁ + b·v₂", value: true },
      { key: "rotate", type: "range", label: "Tourner la nouvelle base (degrés)", min: -180, max: 180, step: 5, value: 0, animate: true, format: v => v + "°" }
    ],
    view,
    draw(P, s) {
      const { v1, v2, P: matrix, coords } = basisData(s);
      P.axes();
      if (s.which !== "new") lattice(P, [1, 0, 0, 1], "rgba(108,178,255,.2)");
      if (s.which !== "canonical" && coords) lattice(P, matrix, "rgba(179,162,255,.3)");
      if (s.path && coords) { const first = [coords[0] * v1[0], coords[0] * v1[1]]; P.line([0, 0], first, { color: C.violet, width: 2.5, dash: [6, 4] }); P.line(first, s.x, { color: C.green, width: 2.5, dash: [6, 4] }); }
      P.arrow([0, 0], v1, { color: C.violet, label: "v₁" }); P.arrow([0, 0], v2, { color: C.green, label: "v₂" }); P.arrow([0, 0], s.x, { color: C.amber, label: "x" });
    },
    handles(s) {
      const list = [dragVector(s, "x", C.amber)];
      if (!s.rotate) list.push(dragVector(s, "v1", C.violet), dragVector(s, "v2", C.green));
      return list;
    },
    info(s) {
      const { v1, v2, P, coords } = basisData(s);
      if (!coords) return { formulas: [R`\det(v_1,v_2)=0`], steps: ["v₁ et v₂ sont colinéaires : ils ne forment pas une base, et les coordonnées ne sont pas définies."], status: { ok: false, text: "Ce n'est pas une base." } };
      return { formulas: [R`P=\begin{pmatrix}v_1&v_2\end{pmatrix}=${mat(P)},\quad x=${vec(s.x)}`, R`[x]_{\mathcal B}=P^{-1}x=${mat(M.inverse(P))}${vec(s.x)}=${vec(coords)}`, R`x=(${tx(coords[0])})\,v_1+(${tx(coords[1])})\,v_2`], steps: ["Les colonnes de P sont les nouveaux vecteurs de base exprimés dans l'ancienne : P transforme les nouvelles coordonnées en anciennes.", s.rotate ? "Remets la rotation à 0° pour déplacer directement v₁ et v₂." : "Base actuelle : v₁ = (" + f2(v1[0]) + " ; " + f2(v1[1]) + "), v₂ = (" + f2(v2[0]) + " ; " + f2(v2[1]) + ")."], status: { ok: true, text: "(v₁, v₂) est une base." } };
    },
    legend: [[C.amber, "x"], [C.violet, "v₁ et nouvelle base"], [C.green, "v₂"]],
    question: "Choisis v₁ et v₂ pour que les coordonnées de x soient (1 ; 0).",
    insight: "Un changement de base ne déplace aucun vecteur : il change la description."
  });
  function basisData(s) {
    const t = (s.rotate || 0) * Math.PI / 180, turn = [Math.cos(t), -Math.sin(t), Math.sin(t), Math.cos(t)], v1 = M.apply(turn, s.v1), v2 = M.apply(turn, s.v2), P = [v1[0], v2[0], v1[1], v2[1]], inverse = M.inverse(P);
    return { v1, v2, P, coords: inverse ? M.apply(inverse, s.x) : null };
  }

  /* ---------- Diagonalisation et matrices semblables ---------- */
  function stages(A) {
    const d = M.diagonalize(A);
    if (!d || !d.inverse) return null;
    return { ...d, chain: [[1, 0, 0, 1], d.inverse, M.multiply(d.D, d.inverse), M.multiply(d.P, M.multiply(d.D, d.inverse))] };
  }
  add({
    id: "diagonalization", category: "Algèbre", level: "L1", chapter: "Réduction", title: "Diagonalisation : A = P D P⁻¹",
    desc: "Décompose l'action de A en trois étapes, observe les puissances et compare les invariants de matrices semblables.",
    state: () => ({ x: [1, 1.5] }),
    video: "assets/manim/diagonalization_journey.mp4",
    controls: [
      matrixControl([2, 1, 1, 2]),
      { key: "step", type: "range", label: "Étapes : P⁻¹, puis D, puis P", min: 0, max: 3, step: 0.02, value: 0, animate: true, duration: 9, format: v => v === 0 ? "départ" : v <= 1 ? "P⁻¹" : v <= 2 ? "D" : "P" },
      { key: "power", type: "range", label: "Puissance k", min: 1, max: 8, step: 1, value: 1 },
      { key: "similar", type: "toggle", label: "Comparer les invariants de A et D", value: true }
    ],
    view,
    draw(P, s) {
      const data = stages(s.A);
      P.axes();
      if (!data) { lattice(P, s.A, "rgba(255,130,148,.25)"); P.arrow([0, 0], s.x, { color: C.blue, label: "x" }); P.arrow([0, 0], M.apply(s.A, s.x), { color: C.red, label: "Ax" }); return; }
      const index = Math.min(2, Math.floor(s.step)), t = Math.min(1, s.step - index), from = data.chain[index], to = data.chain[index + 1];
      const m = from.map((value, i) => value + (to[i] - value) * t), point = M.apply(m, s.x);
      lattice(P, m, "rgba(108,178,255,.24)");
      for (const column of [[data.P[0], data.P[2]], [data.P[1], data.P[3]]]) through(P, M.apply(m, column), { color: C.green, width: 2, dash: [7, 4] });
      P.arrow([0, 0], s.x, { color: C.muted, label: "x", dash: [5, 4] }); P.arrow([0, 0], point, { color: C.amber, label: s.step >= 3 ? "Ax" : "image" });
      if (s.power > 1) P.arrow([0, 0], M.apply(M.matrixPower(s.A, s.power), s.x), { color: C.violet, label: "Aᵏx" });
    },
    handles: s => [dragVector(s, "x", C.blue)],
    info(s) {
      const data = stages(s.A), e = M.eigen(s.A);
      if (!data) return { formulas: [R`A=${mat(s.A)}`], steps: [e.kind === "complex" ? "Les valeurs propres ne sont pas réelles : A n'est pas diagonalisable sur ℝ (elle l'est sur ℂ)." : "La valeur propre est double mais l'espace propre n'est qu'une droite : il n'existe pas de base de vecteurs propres."], status: { ok: false, text: "Non diagonalisable sur ℝ." } };
      const index = s.step === 0 ? 0 : Math.ceil(s.step);
      const Ak = M.matrixPower(s.A, s.power);
      const steps = [["Au départ : rien n'est encore appliqué.", "P⁻¹ exprime x dans la base propre ; à la fin, les droites propres sont devenues les axes.", "D étire chaque axe d'un facteur égal à une valeur propre, sans les mélanger.", "P revient à la base de départ : le résultat est Ax."][index], "Aᵏ = P Dᵏ P⁻¹ : seules les puissances des valeurs propres sont à calculer.", "Entre deux étapes, le dessin interpole les matrices pour la transition ; seules les positions entières sont des étapes mathématiques."];
      return { formulas: [R`A=${mat(s.A)},\quad P=${mat(data.P)},\quad D=${mat(data.D)}`, R`A^{${s.power}}=P\,D^{${s.power}}P^{-1}=${mat(Ak)}`, ...(s.similar ? [R`\operatorname{tr}A=${tx(M.trace(s.A))}=\operatorname{tr}D,\qquad\det A=${tx(M.det(s.A))}=\det D`] : [])], steps: s.similar ? [...steps, "Des matrices semblables ont même trace, déterminant et polynôme caractéristique. La réciproque est fausse : I et (1 1 ; 0 1) ne sont pas semblables."] : steps, status: { ok: true, text: "Diagonalisable sur ℝ." } };
    },
    legend: [[C.green, "droites propres (suivent les étapes)"], [C.amber, "image courante"], [C.violet, "Aᵏx"]],
    question: "Après l'étape P⁻¹, où sont passées les droites propres ? Pourquoi cela simplifie-t-il A ?",
    insight: "Diagonaliser, c'est choisir la base dans laquelle l'application agit indépendamment sur chaque axe."
  });

  /* ---------- Produit scalaire, projection, orthogonalité ---------- */
  add({
    id: "projection", category: "Algèbre", level: "L1", chapter: "Espaces euclidiens", title: "Produit scalaire et projection orthogonale",
    desc: "Déplace u et v : la projection est le point de la droite le plus proche de v.",
    state: () => ({ u: [3, 1], v: [1, 2.5] }),
    controls: [
      { key: "s", type: "range", label: "Point de comparaison s·u sur la droite", min: -2, max: 2, step: 0.05, value: 1, animate: true },
      { key: "compare", type: "toggle", label: "Comparer la distance de v au point s·u", value: true },
      { key: "angle", type: "toggle", label: "Montrer l'angle", value: true }
    ],
    view,
    draw(P, s) {
      const p = M.project(s.v, s.u);
      P.axes();
      if (p) { through(P, s.u, { color: "rgba(108,178,255,.5)", width: 1.4 }); P.line(s.v, p.vector, { color: C.green, width: 3 }); P.arrow([0, 0], p.vector, { color: C.green, label: "p(v)" }); }
      if (s.compare && p) { const q = [s.s * s.u[0], s.s * s.u[1]]; P.line(s.v, q, { color: C.red, width: 2, dash: [5, 4] }); P.point(q, { color: C.red }); }
      if (s.angle && M.norm(s.u) > 0 && M.norm(s.v) > 0) {
        const a = Math.atan2(s.u[1], s.u[0]); let difference = Math.atan2(s.v[1], s.v[0]) - a; difference = Math.atan2(Math.sin(difference), Math.cos(difference));
        P.polyline(Array.from({ length: 41 }, (_, i) => [0.7 * Math.cos(a + difference * i / 40), 0.7 * Math.sin(a + difference * i / 40)]), { color: C.violet, width: 2 });
      }
      P.arrow([0, 0], s.u, { color: C.blue, label: "u" }); P.arrow([0, 0], s.v, { color: C.amber, label: "v" });
    },
    handles: s => [dragVector(s, "u", C.blue), dragVector(s, "v", C.amber)],
    info(s) {
      const p = M.project(s.v, s.u), product = M.dot(s.u, s.v), nu = M.norm(s.u), nv = M.norm(s.v);
      if (!p) return { formulas: [R`u=0`], steps: ["On ne projette pas sur une « droite » dirigée par le vecteur nul."], status: { ok: false, text: "u est nul." } };
      const distance = Math.hypot(s.v[0] - p.vector[0], s.v[1] - p.vector[1]), other = Math.hypot(s.v[0] - s.s * s.u[0], s.v[1] - s.s * s.u[1]);
      const degrees = nv > 0 ? Math.acos(clamp(product / (nu * nv), -1, 1)) * 180 / Math.PI : null;
      return { formulas: [R`\langle u,v\rangle=${tx(product)},\quad\|u\|=${tx(nu)},\quad\|v\|=${tx(nv)}`, R`p(v)=\frac{\langle v,u\rangle}{\|u\|^2}u=${tx(p.coefficient, 4)}\,u=${vec(p.vector)}`, R`|\langle u,v\rangle|=${tx(Math.abs(product))}\ \le\ \|u\|\,\|v\|=${tx(nu * nv)}`], steps: [(degrees === null ? "Angle non défini car v = 0." : "Angle entre u et v : " + f2(degrees, 1) + "°."), "Distance de v à sa projection : " + f2(distance, 4) + " ; au point s·u : " + f2(other, 4) + " (jamais inférieure).", "Pythagore : ‖v − s·u‖² = ‖v − p(v)‖² + ‖p(v) − s·u‖²."], status: { ok: null, text: Math.abs(product) < 1e-9 ? "u et v sont orthogonaux." : Math.abs(Math.abs(product) - nu * nv) < 1e-9 ? "Cas d'égalité de Cauchy-Schwarz : u et v sont liés." : product > 0 ? "Angle aigu." : "Angle obtus." } };
    },
    legend: [[C.blue, "u"], [C.amber, "v"], [C.green, "projection et écart orthogonal"], [C.red, "autre point de la droite"]],
    question: "Peux-tu trouver un point de la droite plus proche de v que sa projection ?",
    insight: "v − p(v) est orthogonal à la droite : c'est pourquoi p(v) minimise la distance."
  });

  add({
    id: "schmidt", category: "Algèbre", level: "L1", chapter: "Espaces euclidiens", title: "Gram-Schmidt, étape par étape",
    desc: "Normalise v₁, retire à v₂ sa projection, puis normalise le reste.",
    state: () => ({ v1: [2.5, 0.5], v2: [1.5, 2.5] }),
    controls: [
      { key: "step", type: "range", label: "Étape", min: 0, max: 3, step: 1, value: 0, animate: true, duration: 6 },
      { key: "case", type: "select", label: "Situation", value: "free", options: [["free", "Famille libre"], ["dependent", "Famille liée"], ["orthogonal", "Déjà orthogonale"]], onChange: s => { s.v1 = [2.5, 0.5]; s.v2 = s["case"] === "dependent" ? [5, 1] : s["case"] === "orthogonal" ? [-0.5, 2.5] : [1.5, 2.5]; } },
      { key: "circle", type: "toggle", label: "Montrer le cercle unité", value: true }
    ],
    view: () => ({ x: [-4.5, 6], y: [-3, 4], equal: true }),
    draw(P, s) {
      const g = M.gramSchmidt(s.v1, s.v2);
      P.axes();
      if (s.circle) P.polyline(Array.from({ length: 121 }, (_, i) => [Math.cos(i * Math.PI / 60), Math.sin(i * Math.PI / 60)]), { color: "rgba(195,208,232,.4)", width: 1.2 });
      P.arrow([0, 0], s.v1, { color: C.blue, label: "v₁" }); P.arrow([0, 0], s.v2, { color: C.amber, label: "v₂" });
      if (s.step >= 1 && g.e1) P.arrow([0, 0], g.e1, { color: C.white, label: "e₁" });
      if (s.step >= 2 && g.projection) { P.arrow([0, 0], g.projection, { color: C.violet, label: "projection" }); P.line(g.projection, s.v2, { color: C.green, width: 2, dash: [5, 4] }); P.arrow([0, 0], g.w2, { color: C.green, label: "w₂" }); }
      if (s.step >= 3 && g.e2) P.arrow([0, 0], g.e2, { color: C.red, label: "e₂" });
    },
    handles: s => [dragVector(s, "v1", C.blue), dragVector(s, "v2", C.amber)],
    info(s) {
      const g = M.gramSchmidt(s.v1, s.v2), formulas = [R`v_1=${vec(s.v1)},\quad v_2=${vec(s.v2)}`];
      if (s.step >= 1 && g.e1) formulas.push(R`e_1=\frac{v_1}{\|v_1\|}=${vec(g.e1)}`);
      if (s.step >= 2 && g.w2) formulas.push(R`w_2=v_2-\langle v_2,e_1\rangle e_1=${vec(g.w2)}`);
      if (s.step >= 3 && g.e2) formulas.push(R`e_2=\frac{w_2}{\|w_2\|}=${vec(g.e2)},\quad\langle e_1,e_2\rangle=${tx(M.dot(g.e1, g.e2), 6)}`);
      return { formulas, steps: [["Départ : deux vecteurs quelconques.", "Normaliser v₁ : même direction, norme 1.", "Retirer à v₂ sa composante selon e₁ : le reste w₂ est orthogonal à e₁.", "Normaliser w₂ : la famille (e₁, e₂) est orthonormée."][s.step], "À chaque étape, Vect(e₁) = Vect(v₁), puis Vect(e₁, e₂) = Vect(v₁, v₂)."], status: g.independent ? null : { ok: false, text: g.reason + " Le procédé ne peut pas produire une base orthonormée." } };
    },
    legend: [[C.blue, "v₁"], [C.amber, "v₂"], [C.white, "e₁"], [C.violet, "projection"], [C.green, "w₂"], [C.red, "e₂"]],
    question: "Que devient w₂ quand v₂ s'aligne avec v₁ ?",
    insight: "Gram-Schmidt exige une famille libre : sinon un reste est nul et ne peut pas être normalisé."
  });
})(typeof globalThis !== "undefined" ? globalThis : this);
