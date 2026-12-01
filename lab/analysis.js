/* Expériences d'analyse. Chaque entrée décrit ses contrôles, son dessin et les calculs affichés. */
(function (root) {
  "use strict";
  const M = root.MathEvoLabMath, { COLORS: C, format } = root.MathEvoPlot, add = root.MathEvoLab.register;
  const R = String.raw;
  const f2 = (v, d = 3) => format(v, d);
  const tx = (v, d = 3) => format(v, d).replace(",", "{,}").replace("non défini", R`\text{non défini}`);
  const options = object => Object.entries(object).map(([k, v]) => [k, v.label || v]);
  const curveOptions = [["square", "x²"], ["cubic", "x³ − 3x"], ["sine", "sin x"], ["exp", "eˣ"], ["absolute", "|x|"]];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- Suites ---------- */
  add({
    id: "sequence", video: "epsilon", category: "Analyse", level: "Terminale", chapter: "Suites et limites", title: "Convergence d'une suite : le défi ε-N",
    desc: "Fixe la précision ε, puis cherche un rang N à partir duquel tous les termes restent dans la bande.",
    controls: [
      { key: "kind", type: "select", label: "Suite", value: "inverse", options: options(M.SEQUENCES), resetView: true },
      { key: "epsilon", type: "range", label: "Précision ε", min: 0.02, max: 1, step: 0.01, value: 0.25 },
      { key: "rank", type: "range", label: "Ton rang N", min: 1, max: 80, step: 1, value: 3, animate: true },
      { key: "count", type: "range", label: "Termes affichés", min: 10, max: 120, step: 5, value: 40, resetView: true, onChange: s => { s.rank = Math.min(s.rank, 80); } }
    ],
    view: s => ({ x: [-s.count * 0.04, s.count * 1.04], y: s.kind === "root" ? [-1, Math.sqrt(s.count) + 1] : s.kind === "oscillate" || s.kind === "alternate" ? [-1.6, 1.6] : s.kind === "euler" ? [1.6, 3.2] : [-0.3, 2.3] }),
    draw(P, s) {
      const q = M.SEQUENCES[s.kind];
      P.axes({ xLabel: "n", yLabel: "uₙ" });
      const b = P.bounds();
      if (q.limit !== null) {
        P.polygon([[b.xmin, q.limit - s.epsilon], [b.xmax, q.limit - s.epsilon], [b.xmax, q.limit + s.epsilon], [b.xmin, q.limit + s.epsilon]], { fill: "rgba(244,189,98,.14)" });
        for (const y of [q.limit - s.epsilon, q.limit + s.epsilon]) P.line([b.xmin, y], [b.xmax, y], { color: C.amber, width: 1, dash: [6, 4] });
        P.line([b.xmin, q.limit], [b.xmax, q.limit], { color: C.amber, width: 1.5 });
      }
      P.line([s.rank, b.ymin], [s.rank, b.ymax], { color: C.violet, width: 1.5, dash: [4, 4] });
      P.text([s.rank, b.ymax], "N = " + s.rank, { color: C.violet, dy: 30, dx: 4, bold: true });
      for (let n = 1; n <= s.count; n++) {
        const value = q.u(n), inside = q.limit !== null && Math.abs(value - q.limit) < s.epsilon;
        P.point([n, value], { color: n < s.rank ? C.muted : inside ? C.green : C.red, r: s.count > 60 ? 3 : 4 });
      }
    },
    info(s) {
      const q = M.SEQUENCES[s.kind], best = M.minimalRank(q, s.epsilon);
      if (q.limit === null) {
        return {
          formulas: [q.tex],
          steps: [s.kind === "root" ? "Pour tout réel A, les termes dépassent A à partir d'un certain rang : la suite tend vers +∞, sans limite finie." : "Les termes pairs valent 1 et les impairs −1 : deux sous-suites ont des limites différentes."],
          status: { ok: false, text: "Suite divergente : aucun réel ℓ ni aucune bande étroite ne contient tous les termes à partir d'un rang." }
        };
      }
      const ok = best !== null && s.rank >= best;
      return {
        formulas: [q.tex, R`\forall\varepsilon>0,\ \exists N,\ \forall n\ge N,\ |u_n-\ell|<\varepsilon`, R`\ell=${tx(q.limit, 5)},\quad |u_{${s.rank}}-\ell|=${tx(Math.abs(q.u(s.rank) - q.limit), 5)}`],
        steps: ["Les points gris sont avant ton rang N : ils ne comptent pas.", "Pour cette suite, l'écart |uₙ − ℓ| ne fait que diminuer : il suffit que le terme de rang N soit dans la bande.", best ? "Plus petit rang qui convient (calculé) : " + best + "." : "Aucun rang jusqu'à 100 000 ne convient."],
        status: { ok, text: ok ? "✓ Ce rang convient : tous les termes à partir de N sont dans la bande." : "✗ Au rang N = " + s.rank + ", l'écart atteint encore " + f2(Math.abs(q.u(s.rank) - q.limit), 4) + " ≥ ε. Augmente N ou ε." }
      };
    },
    legend: [[C.amber, "bande |y − ℓ| < ε"], [C.green, "terme dans la bande"], [C.red, "terme hors bande"], [C.violet, "rang N"]],
    question: "Quand ε est divisé par 2 pour la suite 1 + 1/n, comment évolue le plus petit rang possible ?",
    insight: "N dépend de ε. Montrer la convergence, c'est savoir répondre à n'importe quel ε, pas seulement à celui qui est dessiné."
  });

  /* ---------- Limites et continuité ---------- */
  function epsilonExperience(config) {
    return {
      ...config,
      draw(P, s) {
        const c = M.LIMIT_CASES[s.kind], check = M.epsilonDelta(s.kind, s.delta, s.epsilon);
        P.axes();
        const b = P.bounds(), { a, L, f } = c;
        P.polygon([[b.xmin, L - s.epsilon], [b.xmax, L - s.epsilon], [b.xmax, L + s.epsilon], [b.xmin, L + s.epsilon]], { fill: "rgba(244,189,98,.13)" });
        P.polygon([[a - s.delta, b.ymin], [a + s.delta, b.ymin], [a + s.delta, b.ymax], [a - s.delta, b.ymax]], { fill: "rgba(108,178,255,.13)" });
        for (const y of [L - s.epsilon, L + s.epsilon]) P.line([b.xmin, y], [b.xmax, y], { color: C.amber, width: 1, dash: [6, 4] });
        for (const x of [a - s.delta, a + s.delta]) P.line([x, b.ymin], [x, b.ymax], { color: C.blue, width: 1, dash: [4, 4] });
        const parts = s.kind === "jump" ? [[-Infinity, 1], [1 + 1e-7, Infinity]] : [[-Infinity, a - 1e-5], [a + 1e-5, Infinity]];
        const inside = x => Math.abs(f(x) - L) < s.epsilon;
        for (const [from, to] of parts) {
          P.fn(f, { from, to, color: "#6f87a6", width: 2 });
          P.fn(x => Math.abs(x - a) < s.delta && inside(x) ? f(x) : NaN, { from, to, color: C.green, width: 4 });
          P.fn(x => Math.abs(x - a) < s.delta && !inside(x) ? f(x) : NaN, { from, to, color: C.red, width: 4 });
        }
        if (s.kind === "jump") { P.point([1, 2], { hollow: true, color: C.muted }); P.point([1, 1], { color: C.amber }); }
        else if (s.kind !== "wild") P.point([a, L], { color: C.amber, hollow: !c.value || config.id === "limit" });
        if (check.counterexample !== null) P.point([check.counterexample, f(check.counterexample)], { color: C.red, r: 6 });
      },
      handles: s => { const c = M.LIMIT_CASES[s.kind]; return [{ id: "delta", x: c.a + s.delta, y: 0, color: C.blue, move: x => { s.delta = Number(clamp(Math.abs(x - c.a), 0.02, 1.5).toFixed(2)); } }]; },
      info(s) {
        const c = M.LIMIT_CASES[s.kind], check = M.epsilonDelta(s.kind, s.delta, s.epsilon), strict = config.id === "limit" ? R`0<|x-${c.a}|<\delta` : R`|x-${c.a}|<\delta`;
        const proof = {
          square: ["Si |x − 1| < δ, alors |x² − 1| = |x − 1|·|x + 1| < δ(2 + δ).", "Il suffit donc que δ(2 + δ) ≤ ε, c'est-à-dire δ ≤ √(1 + ε) − 1 ≈ " + f2(Math.sqrt(1 + s.epsilon) - 1, 4) + "."],
          jump: ["Juste à droite de 1, f(x) = x² + 1 est proche de 2, donc à une distance proche de 1 de f(1).", s.epsilon <= 1 ? "Pour ε ≤ 1, aucun δ ne convient : la fonction n'est pas continue en 1." : "Pour cet ε > 1, un petit δ convient : un seul ε qui échoue suffit pourtant à nier la continuité."],
          sinc: ["La fonction n'est pas définie en 0, mais sin x / x → 1 : la limite ne regarde pas la valeur en 0.", "Sur 0 < |x| < δ ≤ π, le plus grand écart est 1 − sin δ / δ, ici ≈ " + f2(check.sup, 4) + "."],
          wild: ["Dans tout voisinage de 0, sin(1/x) prend encore les valeurs 1 et −1.", s.epsilon <= 1 ? "Aucun δ ne convient pour ℓ = 0 avec cet ε ; un raisonnement analogue exclut toute autre limite." : "Avec ε > 1, la bande contient toutes les valeurs : cela ne prouve aucune limite, puisqu'il faut réussir pour tout ε."]
        }[s.kind];
        return {
          formulas: [c.tex, R`${strict}\ \Rightarrow\ |f(x)-${c.L}|<\varepsilon`, R`\sup|f(x)-${c.L}|=${tx(check.sup, 4)}\quad(\delta=${tx(s.delta, 2)},\ \varepsilon=${tx(s.epsilon, 2)})`],
          steps: proof,
          status: { ok: check.works, text: check.works ? "✓ Ce δ convient pour cet ε." : "✗ Ce δ ne convient pas" + (check.counterexample !== null ? " : en x ≈ " + f2(check.counterexample, 4) + ", l'écart vaut " + f2(Math.abs(c.f(check.counterexample) - c.L), 3) + " ≥ ε." : ".") }
        };
      },
      legend: [[C.amber, "bande ε"], [C.blue, "voisinage δ (glisse le point)"], [C.green, "exigence respectée"], [C.red, "exigence violée"]]
    };
  }
  const epsilonControls = (list, first) => [
    { key: "kind", type: "select", label: "Fonction", value: first, options: list, resetView: true },
    { key: "epsilon", type: "range", label: "Précision imposée ε", min: 0.05, max: 1.8, step: 0.05, value: 0.5 },
    { key: "delta", type: "range", label: "Rayon δ", min: 0.02, max: 1.5, step: 0.01, value: 0.8, animate: true }
  ];
  const epsilonView = s => s.kind === "square" || s.kind === "jump" ? { x: [-0.8, 2.8], y: [-0.8, 5] } : s.kind === "sinc" ? { x: [-3.4, 3.4], y: [-0.6, 1.9] } : { x: [-1.6, 1.6], y: [-2, 2] };
  add(epsilonExperience({
    id: "limit", category: "Analyse", level: "L1", chapter: "Suites et limites", title: "Limite : ε est donné, trouve δ",
    desc: "Quatre situations : limite ordinaire, saut, limite en un point non défini et oscillation sans limite.",
    controls: epsilonControls([["square", "x² en 1"], ["sinc", "sin x / x en 0"], ["wild", "sin(1/x) en 0 (ℓ = 0 ?)"], ["jump", "Fonction à saut en 1"]], "square"), view: epsilonView,
    question: "Pourquoi sin x / x peut-elle avoir une limite en 0 sans y être définie ?",
    insight: "La limite ne regarde que les x proches de a et différents de a."
  }));
  add(epsilonExperience({
    id: "continuity", category: "Analyse", level: "L1", chapter: "Continuité et dérivation", title: "Continuité en un point",
    desc: "La même exigence avec x = a autorisé et la cible f(a). Compare une fonction continue et un saut.",
    controls: epsilonControls([["square", "x² (continue en 1)"], ["jump", "Fonction à saut en 1"]], "square"), view: epsilonView,
    question: "Quel ε permet de prouver que la fonction à saut n'est pas continue en 1 ?",
    insight: "Nier la continuité : il existe un ε tel que, pour tout δ, un x du voisinage contredit l'exigence."
  }));

  /* ---------- Dérivée et approximation affine ---------- */
  add({
    id: "derivative", video: "derivative", category: "Analyse", level: "Terminale", chapter: "Continuité et dérivation", title: "Sécante, tangente et approximation affine",
    desc: "Déplace le point a, fais tendre h vers 0, puis zoome : une fonction dérivable ressemble à sa tangente.",
    controls: [
      { key: "kind", type: "select", label: "Fonction", value: "square", options: curveOptions, resetView: true },
      { key: "a", type: "range", label: "Point a", min: -2.5, max: 2.5, step: 0.05, value: 0.5 },
      { key: "h", type: "range", label: "Écart h", min: -2, max: 2, step: 0.01, value: 1.2, animate: true },
      { key: "tangent", type: "toggle", label: "Afficher la tangente", value: true },
      { key: "error", type: "toggle", label: "Afficher l'erreur d'approximation", value: true },
      { key: "derived", type: "toggle", label: "Tracer aussi la fonction dérivée f′", value: false }
    ],
    view: s => ({ x: [-3.5, 3.5], y: s.kind === "sine" ? [-2.4, 2.4] : s.kind === "cubic" ? [-5, 5] : [-1.8, 6] }),
    draw(P, s) {
      const c = M.CURVES[s.kind], fa = c.f(s.a), slope = c.d(s.a);
      P.axes(); P.fn(c.f, { color: C.blue, width: 3 });
      if (s.derived) P.fn(c.d, { color: C.violet, width: 2, dash: [7, 4] });
      if (s.tangent && Number.isFinite(slope)) P.fn(x => fa + slope * (x - s.a), { color: C.amber, width: 2 });
      if (Math.abs(s.h) > 1e-9) {
        const b = s.a + s.h, rate = (c.f(b) - fa) / s.h;
        P.fn(x => fa + rate * (x - s.a), { color: C.green, width: 2 });
        P.line([s.a, fa], [b, fa], { color: C.muted, width: 1.2, dash: [4, 3] }); P.line([b, fa], [b, c.f(b)], { color: C.muted, width: 1.2, dash: [4, 3] });
        if (s.error && Number.isFinite(slope)) P.line([b, c.f(b)], [b, fa + slope * s.h], { color: C.red, width: 4 });
        P.point([b, c.f(b)], { color: C.green });
      }
    },
    handles(s) {
      const f = M.CURVES[s.kind].f;
      return [
        { id: "b", x: s.a + s.h, y: f(s.a + s.h), color: C.green, move: x => { s.h = Number(clamp(x - s.a, -2, 2).toFixed(2)); } },
        { id: "a", x: s.a, y: f(s.a), color: C.amber, move: x => { s.a = Number(clamp(x, -2.5, 2.5).toFixed(2)); } }
      ];
    },
    info(s) {
      const c = M.CURVES[s.kind], fa = c.f(s.a), slope = c.d(s.a), nonZero = Math.abs(s.h) > 1e-9, rate = nonZero ? (c.f(s.a + s.h) - fa) / s.h : null;
      const corner = s.kind === "absolute" && Math.abs(s.a) < 1e-9;
      const error = nonZero && Number.isFinite(slope) ? c.f(s.a + s.h) - fa - slope * s.h : null;
      return {
        formulas: [R`f(x)=${c.tex},\quad a=${tx(s.a, 2)},\ h=${tx(s.h, 2)}`, nonZero ? R`\frac{f(a+h)-f(a)}{h}=${tx(rate, 5)}` : R`h=0:\ \text{le taux d'accroissement n'est pas défini}`, Number.isFinite(slope) ? R`f'(a)=${tx(slope, 5)},\quad f(a+h)=f(a)+f'(a)h+o(h)` : R`f'(0)\ \text{n'existe pas}`],
        steps: corner ? ["Pour h > 0 le taux vaut 1 ; pour h < 0 il vaut −1 : les limites à droite et à gauche diffèrent."] : ["La sécante passe par les points d'abscisses a et a + h : sa pente est le taux d'accroissement.", error === null ? "Choisis h ≠ 0 pour mesurer l'erreur." : "Erreur f(a+h) − f(a) − f′(a)h = " + f2(error, 5) + " ; rapportée à h : " + f2(error / s.h, 5) + ", qui tend vers 0."],
        status: corner ? { ok: false, text: "|x| est continue mais non dérivable en 0 : aucune tangente." } : null
      };
    },
    legend: [[C.blue, "courbe"], [C.green, "sécante"], [C.amber, "tangente"], [C.red, "erreur de l'approximation"], [C.violet, "f′"]],
    question: "Quand h est divisé par 10, par combien l'erreur rapportée à h est-elle divisée pour x² ?",
    insight: "Être dérivable, c'est admettre une approximation affine dont l'erreur est négligeable devant h."
  });

  /* ---------- Intégrales et sommes de Riemann ---------- */
  const METHODS = [["left", "Rectangles à gauche"], ["right", "Rectangles à droite"], ["midpoint", "Points milieux"], ["trapezoid", "Trapèzes"]];
  add({
    id: "integral", video: "integral", category: "Analyse", level: "Terminale", chapter: "Intégration", title: "Intégrale et sommes de Riemann",
    desc: "Déplace les bornes, change de méthode et compare la vitesse à laquelle l'erreur diminue.",
    controls: [
      { key: "kind", type: "select", label: "Fonction", value: "square", options: curveOptions, resetView: true },
      { key: "method", type: "select", label: "Méthode", value: "midpoint", options: METHODS },
      { key: "n", type: "range", label: "Nombre de subdivisions n", min: 1, max: 120, step: 1, value: 8, animate: true, duration: 12 },
      { key: "a", type: "range", label: "Borne a", min: -3, max: 3, step: 0.1, value: 0 },
      { key: "b", type: "range", label: "Borne b", min: -3, max: 3, step: 0.1, value: 2 },
      { key: "area", type: "toggle", label: "Colorier l'aire exacte", value: true }
    ],
    view: s => ({ x: [-3.4, 3.4], y: s.kind === "sine" ? [-1.8, 1.8] : s.kind === "cubic" ? [-7, 7] : [-1.5, 8] }),
    draw(P, s) {
      const f = M.CURVES[s.kind].f, h = (s.b - s.a) / s.n;
      P.axes();
      if (s.area && s.a !== s.b) {
        for (let i = 0; i < 160; i++) { const x0 = s.a + (s.b - s.a) * i / 160, x1 = s.a + (s.b - s.a) * (i + 1) / 160; P.polygon([[x0, 0], [x0, f(x0)], [x1, f(x1)], [x1, 0]], { fill: f((x0 + x1) / 2) >= 0 ? "rgba(108,178,255,.2)" : "rgba(179,162,255,.22)" }); }
      }
      if (s.a !== s.b) for (let i = 0; i < s.n; i++) {
        const x0 = s.a + i * h, x1 = x0 + h;
        const left = s.method === "trapezoid" ? f(x0) : f(s.method === "left" ? x0 : s.method === "right" ? x1 : x0 + h / 2), right = s.method === "trapezoid" ? f(x1) : left;
        P.polygon([[x0, 0], [x0, left], [x1, right], [x1, 0]], { fill: (left + right) >= 0 ? "rgba(244,189,98,.24)" : "rgba(255,130,148,.24)", color: C.amber, width: 1 });
      }
      P.fn(f, { color: C.blue, width: 3 });
    },
    handles: s => [
      { id: "a", x: s.a, y: 0, color: C.green, move: x => { s.a = Number(clamp(x, -3, 3).toFixed(1)); } },
      { id: "b", x: s.b, y: 0, color: C.violet, move: x => { s.b = Number(clamp(x, -3, 3).toFixed(1)); } }
    ],
    info(s) {
      const c = M.CURVES[s.kind], exact = c.F(s.b) - c.F(s.a), sum = M.riemann(c.f, s.a, s.b, s.n, s.method), twice = M.riemann(c.f, s.a, s.b, 2 * s.n, s.method);
      const error = Math.abs(sum - exact), error2 = Math.abs(twice - exact);
      return {
        formulas: [R`S_{${s.n}}=\sum_{i=0}^{${s.n - 1}} (\text{aire du ${s.method === "trapezoid" ? "trapèze" : "rectangle"}}),\quad \Delta x=${tx((s.b - s.a) / s.n, 4)}`, R`S_{${s.n}}=${tx(sum, 6)}\qquad \int_{${tx(s.a, 1)}}^{${tx(s.b, 1)}}${c.tex}\,dx=${tx(exact, 6)}`],
        steps: ["Erreur avec n : " + f2(error, 6) + " ; avec 2n : " + f2(error2, 6) + (error2 > 1e-10 ? " (rapport " + f2(error / error2, 2) + ")." : "."), "L'intégrale est une aire algébrique : sous l'axe elle compte négativement, et inverser les bornes change le signe.", s.method === "midpoint" || s.method === "trapezoid" ? "Pour une fonction régulière, le rapport approche 4." : "Pour une fonction régulière, le rapport approche 2 en général."],
        status: s.a === s.b ? { ok: null, text: "Bornes égales : l'intégrale est nulle." } : null
      };
    },
    legend: [[C.blue, "courbe et aire exacte"], [C.amber, "approximation"], [C.green, "borne a"], [C.violet, "borne b (aire négative en violet)"]],
    question: "Pourquoi les rectangles à gauche sous-estiment-ils l'aire d'une fonction croissante ?",
    insight: "Pour une fonction continue, toutes ces sommes convergent vers la même intégrale, à des vitesses différentes."
  });

  /* ---------- Taylor ---------- */
  add({
    id: "taylor", category: "Analyse", level: "L1", chapter: "Approximations locales", title: "Développements limités et domaine de validité",
    desc: "Ajoute des termes, compare les ordres et découvre pourquoi certaines approximations échouent loin de 0.",
    controls: [
      { key: "kind", type: "select", label: "Fonction", value: "exp", options: [["exp", "eˣ"], ["sin", "sin x"], ["cos", "cos x"], ["log", "ln(1 + x)"], ["inverse", "1 / (1 − x)"]], resetView: true },
      { key: "order", type: "range", label: "Ordre n", min: 0, max: 20, step: 1, value: 3, animate: true, duration: 14 },
      { key: "x0", type: "range", label: "Point de mesure x", min: -3, max: 3, step: 0.05, value: 0.8 },
      { key: "previous", type: "toggle", label: "Montrer les ordres précédents", value: false },
      { key: "radius", type: "toggle", label: "Montrer l'intervalle de convergence", value: true }
    ],
    view: s => ({ x: [-3.5, 3.5], y: s.kind === "sin" || s.kind === "cos" ? [-2.6, 2.6] : [-3.5, 6] }),
    draw(P, s) {
      const t = M.TAYLOR[s.kind];
      P.axes();
      const b = P.bounds();
      if (s.radius && Number.isFinite(t.radius)) {
        P.polygon([[-1, b.ymin], [1, b.ymin], [1, b.ymax], [-1, b.ymax]], { fill: "rgba(85,214,168,.08)" });
        for (const x of [-1, 1]) P.line([x, b.ymin], [x, b.ymax], { color: C.green, width: 1, dash: [5, 4] });
      }
      if (s.previous) for (let k = Math.max(0, s.order - 4); k < s.order; k++) P.fn(x => M.taylorValue(s.kind, k, x), { color: "rgba(179,162,255,.5)", width: 1.4 });
      P.fn(t.f, { color: C.blue, width: 3 });
      P.fn(x => M.taylorValue(s.kind, s.order, x), { color: C.amber, width: 2.4 });
      const real = t.f(s.x0), approx = M.taylorValue(s.kind, s.order, s.x0);
      if (Number.isFinite(real)) { P.line([s.x0, real], [s.x0, approx], { color: C.red, width: 3 }); P.point([s.x0, real], { color: C.blue }); }
    },
    handles: s => [{ id: "x0", x: s.x0, y: 0, color: C.red, move: x => { s.x0 = Number(clamp(x, -3, 3).toFixed(2)); } }],
    info(s) {
      const t = M.TAYLOR[s.kind], real = t.f(s.x0), approx = M.taylorValue(s.kind, s.order, s.x0);
      const terms = [];
      for (let k = 0; k <= s.order && terms.length < 5; k++) {
        const c = t.coefficient(k);
        if (!c) continue;
        const denominator = Math.round(1 / Math.abs(c)), power = k === 0 ? "" : k === 1 ? "x" : "x^{" + k + "}";
        const body = k === 0 ? "1" : denominator === 1 ? power : R`\frac{${power}}{${denominator}}`;
        terms.push((c < 0 ? "-" : terms.length ? "+" : "") + body);
      }
      const more = [...Array(s.order + 1).keys()].filter(k => t.coefficient(k)).length > terms.length;
      const outside = Number.isFinite(t.radius) && Math.abs(s.x0) >= 1;
      return {
        formulas: [R`f(x)=${t.tex},\quad P_{${s.order}}(x)=${terms.join("") || "0"}${more ? R`+\cdots` : ""}`, R`f(x)=P_{${s.order}}(x)+o(x^{${s.order}})\quad(x\to0)`],
        steps: ["En x = " + f2(s.x0, 2) + " : f(x) = " + f2(real, 6) + ", polynôme = " + f2(approx, 6) + ".", "Écart : " + (Number.isFinite(real) ? f2(Math.abs(real - approx), 6) : "f n'est pas définie ici") + ".", "Le développement limité est une information locale en 0 : il ne dit rien, à lui seul, loin de 0."],
        status: outside ? { ok: false, text: "|x| ≥ 1 : hors de l'intervalle ouvert de convergence, ajouter des termes n'améliore pas forcément l'approximation" + (s.kind === "log" && s.x0 === 1 ? " (en x = 1, la série de ln(1+x) converge, mais lentement)." : ".") } : null
      };
    },
    legend: [[C.blue, "fonction"], [C.amber, "polynôme d'ordre n"], [C.red, "écart au point x"], [C.green, "intervalle de convergence"]],
    question: "Pour 1/(1 − x), que se passe-t-il en x = 2 quand n augmente ?",
    insight: "Ajouter des termes améliore l'approximation près de 0. La convergence sur un intervalle est une propriété différente."
  });

  /* ---------- Séries numériques ---------- */
  add({
    id: "series", category: "Analyse", level: "L1", chapter: "Séries", title: "Séries numériques : sommes partielles",
    desc: "Observe le terme général et les sommes partielles de séries géométriques, de Riemann et alternée.",
    controls: [
      { key: "kind", type: "select", label: "Série", value: "geometric", options: [["geometric", "Géométrique Σ qⁿ"], ["riemann", "Riemann Σ 1/nᵖ"], ["alternating", "Alternée Σ (−1)ⁿ⁺¹/n"]], resetView: true },
      { key: "q", type: "range", label: "Raison q", min: -1.2, max: 1.2, step: 0.05, value: 0.6, visible: s => s.kind === "geometric", resetView: true },
      { key: "p", type: "range", label: "Exposant p", min: 0.4, max: 3, step: 0.1, value: 2, visible: s => s.kind === "riemann", resetView: true },
      { key: "count", type: "range", label: "Nombre de termes N", min: 1, max: 100, step: 1, value: 20, animate: true, duration: 14 },
      { key: "terms", type: "toggle", label: "Montrer le terme général (barres)", value: true }
    ],
    view(s) {
      const data = M.partialSums(s.kind, s.kind === "geometric" ? s.q : s.p, 100).map(d => d.sum).filter(v => Math.abs(v) < 50);
      const low = Math.min(0, ...data, s.kind === "geometric" ? Math.min(0, s.q) : 0), high = Math.max(1.4, ...data);
      return { x: [-4, 104], y: [low - 0.4, high + 0.5] };
    },
    draw(P, s) {
      const parameter = s.kind === "geometric" ? s.q : s.p, list = M.partialSums(s.kind, parameter, s.count), limit = M.SERIES[s.kind].sum(parameter);
      P.axes({ xLabel: "n", yLabel: "Sₙ" });
      if (limit !== null) { const b = P.bounds(); P.line([b.xmin, limit], [b.xmax, limit], { color: C.amber, width: 1.5, dash: [6, 4] }); }
      if (s.terms) for (const d of list) P.line([d.n, 0], [d.n, d.term], { color: C.violet, width: 3 });
      P.polyline(list.map(d => [d.n, d.sum]), { color: "rgba(108,178,255,.5)", width: 1.2 });
      for (const d of list) P.point([d.n, d.sum], { color: C.blue, r: 3 });
    },
    info(s) {
      const parameter = s.kind === "geometric" ? s.q : s.p, spec = M.SERIES[s.kind], list = M.partialSums(s.kind, parameter, s.count), last = list.at(-1);
      const converges = spec.converges(parameter), limit = spec.sum(parameter);
      const term = { geometric: R`q^n`, riemann: R`\frac{1}{n^{p}}`, alternating: R`\frac{(-1)^{n+1}}{n}` }[s.kind];
      const reasons = {
        geometric: converges ? "|q| < 1 : la série converge vers 1/(1 − q)." : "|q| ≥ 1 : le terme général ne tend pas vers 0, la série diverge.",
        riemann: converges ? "p > 1 : la série converge." + (limit === null ? " Sa somme n'est pas donnée ici : le graphique seul ne la détermine pas." : "") : "p ≤ 1 : la série diverge, même si le terme tend vers 0. La croissance peut être très lente.",
        alternating: "Critère des séries alternées : le module décroît vers 0. La somme est ln 2, mais la série des valeurs absolues diverge."
      };
      return {
        formulas: [R`S_N=\sum ${term}\quad(${list.length}\ \text{termes})`, R`S_N=${tx(last.sum, 6)},\quad \text{dernier terme}=${tx(last.term, 6)}` + (limit !== null ? R`,\quad S=${tx(limit, 6)}` : "")],
        steps: [reasons[s.kind], "Un graphique fini ne prouve ni la convergence ni la divergence : c'est le théorème cité qui conclut."],
        status: { ok: converges, text: converges ? "Série convergente (par le théorème)." : "Série divergente (par le théorème)." }
      };
    },
    legend: [[C.blue, "sommes partielles"], [C.violet, "terme général"], [C.amber, "somme exacte lorsqu'elle est connue"]],
    question: "Pourquoi la série harmonique diverge-t-elle alors que ses barres deviennent minuscules ?",
    insight: "uₙ → 0 est nécessaire à la convergence, mais pas suffisant."
  });

  /* ---------- Séries de fonctions ---------- */
  const fsSum = (s, x) => {
    if (s.kind === "fourier") return M.fourierSquare(s.n, x);
    if (s.kind === "powers") return Math.pow(x, s.n);
    return M.taylorValue("exp", s.n, x);
  };
  const fsLimit = (s, x) => s.kind === "fourier" ? Math.sign(Math.sin(x)) : s.kind === "powers" ? (x < 1 ? 0 : 1) : Math.exp(x);
  function fsGap(s) {
    const range = s.kind === "fourier" ? [-Math.PI, Math.PI] : s.kind === "powers" ? [0, 1] : [-s.A, s.A];
    let worst = 0;
    for (let i = 0; i <= 4000; i++) { const x = range[0] + (range[1] - range[0]) * i / 4000; worst = Math.max(worst, Math.abs(fsSum(s, x) - fsLimit(s, x))); }
    return worst;
  }
  add({
    id: "fourier", video: "fourier", category: "Analyse", level: "Approfondissement", chapter: "Séries", title: "Suites et séries de fonctions : convergence uniforme",
    desc: "Compare convergence en chaque point et convergence uniforme : série de Fourier, xⁿ et série de l'exponentielle.",
    controls: [
      { key: "kind", type: "select", label: "Famille", value: "fourier", options: [["fourier", "Fourier : signal carré"], ["powers", "xⁿ sur [0, 1]"], ["exponential", "Σ xᵏ/k! sur [−A, A]"]], resetView: true },
      { key: "n", type: "range", label: "Indice n", min: 1, max: 40, step: 1, value: 3, animate: true, duration: 14 },
      { key: "A", type: "range", label: "Demi-largeur A", min: 0.5, max: 4, step: 0.5, value: 2, visible: s => s.kind === "exponential", resetView: true },
      { key: "band", type: "toggle", label: "Montrer la limite ponctuelle", value: true }
    ],
    view: s => s.kind === "fourier" ? { x: [-3.5, 3.5], y: [-1.7, 1.7] } : s.kind === "powers" ? { x: [-0.1, 1.15], y: [-0.15, 1.2] } : { x: [-s.A - 0.5, s.A + 0.5], y: [-2, Math.exp(s.A) * 1.15] },
    draw(P, s) {
      P.axes({ piX: s.kind === "fourier" });
      const from = s.kind === "powers" ? 0 : s.kind === "fourier" ? -Math.PI : -s.A, to = s.kind === "powers" ? 1 : s.kind === "fourier" ? Math.PI : s.A;
      if (s.band) {
        if (s.kind === "fourier") { P.line([-Math.PI, -1], [0, -1], { color: C.amber, dash: [6, 4] }); P.line([0, 1], [Math.PI, 1], { color: C.amber, dash: [6, 4] }); P.point([0, 0], { color: C.amber }); }
        else if (s.kind === "powers") { P.line([0, 0], [1, 0], { color: C.amber, width: 2.5, dash: [6, 4] }); P.point([1, 0], { hollow: true, color: C.amber }); P.point([1, 1], { color: C.amber }); }
        else P.fn(Math.exp, { from, to, color: C.amber, width: 2, dash: [6, 4] });
      }
      P.fn(x => fsSum(s, x), { from, to, color: C.blue, width: 2.6 });
    },
    info(s) {
      const gap = fsGap(s);
      const text = {
        fourier: { formulas: [R`S_n(x)=\frac4\pi\sum_{k=0}^{${s.n - 1}}\frac{\sin((2k+1)x)}{2k+1}`], steps: ["En chaque point, Sₙ(x) tend vers le signal carré (avec la valeur 0 aux sauts).", "Près des sauts, un dépassement persiste : le maximum de Sₙ tend vers environ 1,179 (phénomène de Gibbs).", "La limite est discontinue alors que chaque Sₙ est continue : la convergence ne peut pas être uniforme."] },
        powers: { formulas: [R`f_n(x)=x^{${s.n}},\quad f(x)=0\ (x<1),\ f(1)=1`, R`\sup_{[0,1]}|f_n-f|=1`], steps: ["Chaque fₙ est continue, la limite ponctuelle ne l'est pas : pas de convergence uniforme sur [0, 1].", "Sur [0, a] avec a < 1, le plus grand écart vaut aⁿ et tend vers 0."] },
        exponential: { formulas: [R`S_n(x)=\sum_{k=0}^{${s.n}}\frac{x^k}{k!}\ \xrightarrow{}\ e^x`], steps: ["Sur chaque segment [−A, A], le plus grand écart tend vers 0 : la convergence y est uniforme.", "Elle n'est pas uniforme sur ℝ tout entier."] }
      }[s.kind];
      return { ...text, steps: [...text.steps, "Plus grand écart mesuré sur la grille d'affichage : " + f2(gap, 5) + (s.kind === "powers" ? " (la borne supérieure exacte vaut 1, approchée près de x = 1)." : ".")], status: null };
    },
    legend: [[C.blue, "fonction d'indice n"], [C.amber, "limite ponctuelle"]],
    question: "Pour xⁿ, existe-t-il un rang à partir duquel toute la courbe est à moins de 0,5 de la limite sur [0, 1[ ?",
    insight: "Convergence uniforme : un même rang convient pour tous les x à la fois."
  });

  /* ---------- Explorateur libre ---------- */
  const PLOT_COLORS = [C.blue, C.amber, C.green];
  function compiled(s, key) {
    s.cache = s.cache || {};
    const source = s[key];
    if (!s.cache[key] || s.cache[key].source !== source) {
      try { s.cache[key] = { source, f: source.trim() ? M.compile(source, ["x", "a", "b"]) : null, error: "" }; }
      catch (error) { s.cache[key] = { source, f: null, error: error.message }; }
    }
    return s.cache[key];
  }
  const valueOf = (s, key, x) => { const c = compiled(s, key); return c.f ? c.f({ x, a: s.a, b: s.b }) : NaN; };
  add({
    id: "explorer", category: "Analyse", level: "Terminale", chapter: "Fonctions", title: "Explorateur de fonctions",
    desc: "Saisis jusqu'à trois formules avec les paramètres a et b, compare les courbes et lis valeurs et pentes.",
    controls: [
      { key: "f", type: "text", label: "f(x) =", value: "a*sin(x)" }, { key: "g", type: "text", label: "g(x) =", value: "x/b" }, { key: "k", type: "text", label: "h(x) =", value: "" },
      { key: "a", type: "range", label: "Paramètre a", min: -5, max: 5, step: 0.1, value: 2, animate: true },
      { key: "b", type: "range", label: "Paramètre b", min: 0.2, max: 6, step: 0.1, value: 3 },
      { key: "x", type: "range", label: "Abscisse de lecture", min: -10, max: 10, step: 0.05, value: 1 },
      { key: "roots", type: "toggle", label: "Marquer les intersections de f et g visibles", value: true }
    ],
    view: () => ({ x: [-8, 8], y: [-5, 5] }),
    draw(P, s) {
      P.axes();
      const b = P.bounds();
      ["f", "g", "k"].forEach((key, i) => { if (compiled(s, key).f) P.fn(x => valueOf(s, key, x), { color: PLOT_COLORS[i], width: 2.5 }); });
      P.line([s.x, b.ymin], [s.x, b.ymax], { color: C.muted, width: 1, dash: [4, 4] });
      ["f", "g", "k"].forEach((key, i) => P.point([s.x, valueOf(s, key, s.x)], { color: PLOT_COLORS[i] }));
      s.intersections = [];
      if (s.roots && compiled(s, "f").f && compiled(s, "g").f) {
        s.intersections = M.antecedents(x => valueOf(s, "f", x) - valueOf(s, "g", x), 0, b.xmin, b.xmax, 600).slice(0, 12);
        for (const x of s.intersections) P.point([x, valueOf(s, "f", x)], { color: C.white, r: 4 });
      }
    },
    handles: s => [{ id: "x", x: s.x, y: 0, color: C.violet, move: x => { s.x = Number(clamp(x, -10, 10).toFixed(2)); } }],
    info(s) {
      const lines = [], errors = [];
      [["f", "f"], ["g", "g"], ["k", "h"]].forEach(([key, name]) => {
        const c = compiled(s, key);
        if (c.error) errors.push(name + " : " + c.error);
        if (!c.f) return;
        const y = valueOf(s, key, s.x), slope = (valueOf(s, key, s.x + 1e-5) - valueOf(s, key, s.x - 1e-5)) / 2e-5;
        lines.push(name + "(" + f2(s.x, 2) + ") = " + f2(y, 5) + " ; pente numérique ≈ " + f2(slope, 4));
      });
      if (s.intersections?.length) lines.push("Intersections de f et g détectées à l'écran : x ≈ " + s.intersections.map(x => f2(x, 3)).join(" ; "));
      lines.push("Valeurs et pentes sont numériques ; les points de contact sans changement de signe peuvent ne pas être détectés.");
      return { formulas: [], steps: lines, status: errors.length ? { ok: false, text: errors.join("  ") } : null };
    },
    legend: [[C.blue, "f"], [C.amber, "g"], [C.green, "h"], [C.white, "intersections de f et g"]],
    question: "Pour quelles valeurs de a les courbes a·sin x et x/3 ont-elles une seule intersection ?",
    insight: "Un graphique suggère des conjectures ; il faut ensuite les démontrer. Fonctions reconnues : sin, cos, tan, arctan, exp, ln, sqrt, abs, et les constantes pi et e."
  });

  /* ---------- Cercle trigonométrique ---------- */
  const EXACT = { 0: ["1", "0"], 30: [R`\frac{\sqrt3}{2}`, R`\frac12`], 45: [R`\frac{\sqrt2}{2}`, R`\frac{\sqrt2}{2}`], 60: [R`\frac12`, R`\frac{\sqrt3}{2}`], 90: ["0", "1"], 120: [R`-\frac12`, R`\frac{\sqrt3}{2}`], 135: [R`-\frac{\sqrt2}{2}`, R`\frac{\sqrt2}{2}`], 150: [R`-\frac{\sqrt3}{2}`, R`\frac12`], 180: ["-1", "0"], 210: [R`-\frac{\sqrt3}{2}`, R`-\frac12`], 225: [R`-\frac{\sqrt2}{2}`, R`-\frac{\sqrt2}{2}`], 240: [R`-\frac12`, R`-\frac{\sqrt3}{2}`], 270: ["0", "-1"], 300: [R`\frac12`, R`-\frac{\sqrt3}{2}`], 315: [R`\frac{\sqrt2}{2}`, R`-\frac{\sqrt2}{2}`], 330: [R`\frac{\sqrt3}{2}`, R`-\frac12`], 360: ["1", "0"] };
  const radians = deg => { if (deg === 0) return "0"; const gcd = (a, b) => b ? gcd(b, a % b) : a, g = gcd(deg, 180), n = deg / g, d = 180 / g; return d === 1 ? (n === 1 ? R`\pi` : n + R`\pi`) : R`\frac{${n === 1 ? "" : n}\pi}{${d}}`; };
  add({
    id: "trig", category: "Analyse", level: "Terminale", chapter: "Fonctions", title: "Cercle trigonométrique et courbes",
    desc: "Fais tourner le point : l'abscisse trace le cosinus et l'ordonnée le sinus.",
    controls: [
      { key: "angle", type: "range", label: "Angle θ (degrés)", min: 0, max: 360, step: 1, value: 45, animate: true, duration: 12, format: v => v + "°", onChange: s => { s.remarkable = s.angle in EXACT ? String(s.angle) : ""; } },
      { key: "remarkable", type: "select", label: "Angle remarquable", value: "45", options: [...Object.keys(EXACT).map(k => [k, k + "°"]), ["", "autre angle"]], onChange: s => { if (s.remarkable !== "") s.angle = Number(s.remarkable); } },
      { key: "graph", type: "toggle", label: "Dérouler sinus et cosinus", value: true, resetView: true }
    ],
    view: s => s.graph ? { x: [-1.5, 8], y: [-1.7, 1.7], equal: true } : { x: [-1.6, 1.6], y: [-1.5, 1.5], equal: true },
    draw(P, s) {
      const t = s.angle * Math.PI / 180, c = Math.cos(t), sn = Math.sin(t), offset = 1.6;
      P.axes({ xLabel: "", yLabel: "", xTicks: !s.graph });
      const circle = Array.from({ length: 181 }, (_, i) => [Math.cos(i * Math.PI / 90), Math.sin(i * Math.PI / 90)]);
      P.polyline(circle, { color: C.muted, width: 2 });
      P.polyline(circle.slice(0, Math.max(2, Math.round(s.angle / 2) + 1)).map(([x, y]) => [x * 0.28, y * 0.28]), { color: C.violet, width: 2 });
      P.line([0, 0], [c, 0], { color: C.amber, width: 4 }); P.line([c, 0], [c, sn], { color: C.green, width: 4 }); P.line([0, 0], [c, sn], { color: C.white, width: 2 });
      if (s.graph) {
        const wave = f => Array.from({ length: 121 }, (_, i) => [offset + t * i / 120, f(t * i / 120)]);
        P.polyline(wave(Math.sin), { color: C.green, width: 2.5 }); P.polyline(wave(Math.cos), { color: C.amber, width: 2.5 });
        P.line([c, sn], [offset + t, sn], { color: C.green, width: 1, dash: [4, 4] });
        P.point([offset + t, sn], { color: C.green }); P.point([offset + t, c], { color: C.amber });
        P.text([offset, -1.45], "θ = 0", { size: 11 }); P.text([offset + 2 * Math.PI, -1.45], "2π", { size: 11, align: "center" });
      }
    },
    handles: s => { const t = s.angle * Math.PI / 180; return [{ id: "point", x: Math.cos(t), y: Math.sin(t), color: C.blue, move: (x, y) => { let d = Math.round(Math.atan2(y, x) * 180 / Math.PI); if (d < 0) d += 360; const near = Object.keys(EXACT).map(Number).find(k => Math.abs(k - d) <= 3); s.angle = near === undefined ? d : near % 360; s.remarkable = s.angle in EXACT ? String(s.angle) : ""; } }]; },
    info(s) {
      const t = s.angle * Math.PI / 180, exact = EXACT[s.angle];
      return {
        formulas: [R`\theta=${s.angle}^\circ=${s.angle in EXACT ? radians(s.angle) : tx(t, 4)}\ \text{rad}`, R`\cos\theta${exact ? "=" + exact[0] : R`\approx ` + tx(Math.cos(t), 4)},\quad \sin\theta${exact ? "=" + exact[1] : R`\approx ` + tx(Math.sin(t), 4)}`, R`\cos^2\theta+\sin^2\theta=1`],
        steps: ["L'abscisse du point est le cosinus (orange), son ordonnée le sinus (vert).", exact ? "Angle remarquable : valeurs exactes." : "Angle quelconque : valeurs approchées."], status: null
      };
    },
    legend: [[C.amber, "cos θ"], [C.green, "sin θ"], [C.violet, "angle θ"]],
    question: "Quelle symétrie du cercle explique sin(π − θ) = sin θ ?",
    insight: "Les identités trigonométriques sont des symétries du cercle."
  });

  /* ---------- Injectivité ---------- */
  add({
    id: "injectivity", category: "Analyse", level: "Terminale", chapter: "Fonctions", title: "Injectivité, surjectivité et intervalle de départ",
    desc: "Déplace la droite horizontale et restreins le domaine pour compter les antécédents.",
    controls: [
      { key: "kind", type: "select", label: "Fonction", value: "square", options: curveOptions, resetView: true },
      { key: "y", type: "range", label: "Valeur y recherchée", min: -4, max: 6, step: 0.05, value: 1, animate: true },
      { key: "from", type: "range", label: "Début du domaine", min: -3, max: 3, step: 0.1, value: -2 },
      { key: "to", type: "range", label: "Fin du domaine", min: -3, max: 3, step: 0.1, value: 2 }
    ],
    view: () => ({ x: [-3.6, 3.6], y: [-4.5, 6.5] }),
    draw(P, s) {
      const f = M.CURVES[s.kind].f, a = Math.min(s.from, s.to), b = Math.max(s.from, s.to);
      P.axes();
      const bounds = P.bounds();
      P.fn(f, { color: "#52688a", width: 1.6, dash: [5, 4] });
      if (b > a) P.fn(f, { from: a, to: b, color: C.blue, width: 3.5 });
      P.line([bounds.xmin, s.y], [bounds.xmax, s.y], { color: C.amber, width: 2 });
      for (const x of M.antecedents(f, s.y, a, b)) { P.line([x, s.y], [x, 0], { color: C.green, width: 1.4, dash: [4, 3] }); P.point([x, s.y], { color: C.green, r: 6 }); P.point([x, 0], { color: C.green, r: 4 }); }
    },
    handles: s => [
      { id: "y", x: 0, y: s.y, color: C.amber, move: (x, y) => { s.y = Number(clamp(y, -4, 6).toFixed(2)); } },
      { id: "from", x: s.from, y: 0, color: C.violet, move: x => { s.from = Number(clamp(x, -3, 3).toFixed(1)); } },
      { id: "to", x: s.to, y: 0, color: C.violet, move: x => { s.to = Number(clamp(x, -3, 3).toFixed(1)); } }
    ],
    info(s) {
      const a = Math.min(s.from, s.to), b = Math.max(s.from, s.to), roots = M.antecedents(M.CURVES[s.kind].f, s.y, a, b);
      const critical = { square: [0], absolute: [0], cubic: [-1, 1], exp: [], sine: [-Math.PI / 2, Math.PI / 2] }[s.kind];
      const injective = !critical.some(c => c > a + 1e-9 && c < b - 1e-9);
      return {
        formulas: [R`f:[${tx(a, 1)};${tx(b, 1)}]\to\mathbb R,\quad f(x)=${M.CURVES[s.kind].tex}`],
        steps: ["Antécédents de " + f2(s.y, 2) + " dans le domaine : " + (roots.length ? roots.map(x => f2(x, 4)).join(" ; ") : "aucun") + ".", injective ? "La fonction est strictement monotone sur ce segment : elle y est injective." : "Le segment contient un changement de sens de variation : deux points distincts ont une même image.", "Surjective sur ℝ ? Non : l'image d'un segment par une fonction continue est un segment."],
        status: { ok: injective, text: injective ? "Injective sur le domaine choisi." : "Non injective sur le domaine choisi." }
      };
    },
    legend: [[C.blue, "domaine choisi"], [C.amber, "droite y"], [C.green, "antécédents"]],
    question: "Quel est le plus grand intervalle contenant 1 sur lequel x² est injective ?",
    insight: "L'injectivité dépend de la fonction et de son ensemble de départ."
  });

  /* ---------- Équations différentielles ---------- */
  const FIELDS = {
    growth: { label: "y′ = a·y", tex: "y'=ay", f: a => (x, y) => a * y, exact: (a, x0, y0) => x => y0 * Math.exp(a * (x - x0)), solution: R`y(x)=y_0e^{a(x-x_0)}` },
    relax: { label: "y′ = a·y + 1", tex: "y'=ay+1", f: a => (x, y) => a * y + 1, exact: (a, x0, y0) => x => Math.abs(a) < 1e-9 ? y0 + x - x0 : (y0 + 1 / a) * Math.exp(a * (x - x0)) - 1 / a, solution: R`y(x)=\left(y_0+\tfrac1a\right)e^{a(x-x_0)}-\tfrac1a\ (a\ne0)` },
    primitive: { label: "y′ = a·cos x", tex: "y'=a\\cos x", f: a => x => a * Math.cos(x), exact: (a, x0, y0) => x => y0 + a * (Math.sin(x) - Math.sin(x0)), solution: R`y(x)=y_0+a(\sin x-\sin x_0)` },
    logistic: { label: "y′ = a·y(1 − y/3)", tex: "y'=ay(1-y/3)", f: a => (x, y) => a * y * (1 - y / 3), exact: null, solution: null }
  };
  add({
    id: "slopefield", category: "Analyse", level: "L1", chapter: "Équations différentielles", title: "Champ de pentes et solutions",
    desc: "Déplace la condition initiale : la solution suit en chaque point la pente imposée par l'équation.",
    controls: [
      { key: "kind", type: "select", label: "Équation", value: "growth", options: options(FIELDS) },
      { key: "a", type: "range", label: "Paramètre a", min: -2, max: 2, step: 0.1, value: 0.8, animate: true },
      { key: "x0", type: "range", label: "x₀", min: -4, max: 4, step: 0.1, value: 0 },
      { key: "y0", type: "range", label: "y₀", min: -3, max: 4, step: 0.1, value: 1 },
      { key: "family", type: "toggle", label: "Comparer d'autres conditions initiales", value: false }
    ],
    view: () => ({ x: [-5, 5], y: [-3.5, 4.5] }),
    draw(P, s) {
      const spec = FIELDS[s.kind], f = spec.f(s.a);
      P.axes();
      const b = P.bounds(), step = (b.xmax - b.xmin) / 22;
      for (let x = Math.ceil(b.xmin / step) * step; x <= b.xmax; x += step) for (let y = Math.ceil(b.ymin / step) * step; y <= b.ymax; y += step) {
        const m = f(x, y), length = step * 0.34 / Math.hypot(1, m);
        if (Number.isFinite(m)) P.line([x - length, y - length * m], [x + length, y + length * m], { color: "#52688a", width: 1.2 });
      }
      const solve = (y0, style) => { for (const end of [b.xmax, b.xmin]) P.polyline(M.rungeKutta(f, s.x0, y0, end, 400).filter(p => p[1] > b.ymin - 4 && p[1] < b.ymax + 4), style); };
      if (s.family) for (const shift of [-2, -1, 1, 2]) solve(s.y0 + shift, { color: "rgba(179,162,255,.65)", width: 1.6 });
      solve(s.y0, { color: C.amber, width: 3 });
    },
    handles: s => [{ id: "start", x: s.x0, y: s.y0, color: C.amber, move: (x, y) => { s.x0 = Number(clamp(x, -4, 4).toFixed(1)); s.y0 = Number(clamp(y, -3, 4).toFixed(1)); } }],
    info(s) {
      const spec = FIELDS[s.kind], target = s.x0 + 1, numeric = M.rungeKutta(spec.f(s.a), s.x0, s.y0, target, 200).at(-1);
      const steps = ["Valeur numérique (Runge-Kutta) en x₀ + 1 : " + f2(numeric[1], 5) + "."];
      if (spec.exact) steps.push("Valeur de la solution exacte : " + f2(spec.exact(s.a, s.x0, s.y0)(target), 5) + ".");
      else steps.push("La courbe est une approximation numérique. Les constantes y = 0 et y = 3 sont des solutions d'équilibre.");
      return { formulas: [spec.tex + R`,\quad y(${tx(s.x0, 1)})=${tx(s.y0, 1)}`, ...(spec.solution && !(s.kind === "relax" && Math.abs(s.a) < 1e-9) ? [spec.solution] : [])], steps, status: null };
    },
    legend: [[C.amber, "solution choisie"], [C.violet, "autres solutions"], ["#52688a", "pentes imposées"]],
    question: "Pour y′ = ay avec a < 0, vers quoi tendent toutes les solutions quand x → +∞ ?",
    insight: "Résoudre, c'est trouver les courbes tangentes au champ en chacun de leurs points."
  });

  /* ---------- Hélice complexe ---------- */
  add({
    id: "complex3d", video: "euler", category: "Analyse", level: "Terminale", chapter: "Nombres complexes", title: "Exponentielle complexe : rotation et hélice", three: true,
    desc: "Le point e^{iωt} tourne ; déroulé selon le temps, il dessine une hélice dont les ombres sont cos et sin.",
    controls: [
      { key: "omega", type: "range", label: "Vitesse angulaire ω", min: -3, max: 3, step: 0.1, value: 1.5 },
      { key: "t", type: "range", label: "Temps t", min: 0, max: 6.28, step: 0.02, value: 1, animate: true, duration: 8 },
      { key: "shadows", type: "toggle", label: "Projections : cosinus et sinus", value: true }
    ],
    draw(P, s) {
      const x = t => (t - Math.PI) * 0.75, curve = f => Array.from({ length: 241 }, (_, i) => f(2 * Math.PI * i / 240));
      P.axes(["t", "Re", "Im"]);
      if (s.shadows) { P.line(curve(t => [x(t), Math.cos(s.omega * t), -1.6]), { color: C.amber, width: 1.8 }); P.line(curve(t => [x(t), 1.8, Math.sin(s.omega * t)]), { color: C.green, width: 1.8 }); }
      P.line(curve(t => [x(t), Math.cos(s.omega * t), Math.sin(s.omega * t)]), { color: C.blue, width: 3 });
      const now = [x(s.t), Math.cos(s.omega * s.t), Math.sin(s.omega * s.t)];
      P.line(Array.from({ length: 81 }, (_, i) => [now[0], Math.cos(i * Math.PI / 40), Math.sin(i * Math.PI / 40)]), { color: C.violet, width: 1.3, dash: [4, 4] });
      P.line([[now[0], 0, 0], now], { color: C.white, width: 2 });
      if (s.shadows) { P.line([now, [now[0], now[1], -1.6]], { color: C.amber, width: 1, dash: [4, 4] }); P.line([now, [now[0], 1.8, now[2]]], { color: C.green, width: 1, dash: [4, 4] }); }
      P.point(now, { color: C.white });
    },
    info(s) {
      const re = Math.cos(s.omega * s.t), im = Math.sin(s.omega * s.t);
      return { formulas: [R`e^{i\omega t}=\cos(\omega t)+i\sin(\omega t)`, R`\omega=${tx(s.omega, 1)},\ t=${tx(s.t, 2)}:\quad e^{i\omega t}\approx ${tx(re, 3)}${im < 0 ? "-" : "+"}${tx(Math.abs(im), 3)}\,i`], steps: ["Module : " + f2(Math.hypot(re, im), 6) + " (toujours 1).", s.omega === 0 ? "ω = 0 : le point est immobile." : "Période en t : 2π/|ω| ≈ " + f2(2 * Math.PI / Math.abs(s.omega), 3) + ". Le signe de ω fixe le sens de rotation."], status: null };
    },
    legend: [[C.blue, "hélice"], [C.amber, "ombre : partie réelle"], [C.green, "ombre : partie imaginaire"], [C.violet, "cercle unité"]],
    question: "Que change le signe de ω ? Et que devient la période quand |ω| double ?",
    insight: "Cosinus et sinus sont les deux ombres d'une même rotation uniforme."
  });

  /* ---------- Plusieurs variables ---------- */
  const surfaceOptions = options(M.SURFACES);
  add({
    id: "surface3d", category: "Analyse", level: "L2", chapter: "Fonctions de plusieurs variables", title: "Surfaces, coupes et plan tangent", three: true,
    desc: "Tourne la surface, coupe-la par des plans et pose le plan tangent en un point.",
    controls: [
      { key: "kind", type: "select", label: "Fonction", value: "bowl", options: surfaceOptions },
      { key: "a", type: "range", label: "Point : x = a", min: -2, max: 2, step: 0.1, value: 1, animate: true },
      { key: "b", type: "range", label: "Point : y = b", min: -2, max: 2, step: 0.1, value: 0.5 },
      { key: "cutX", type: "toggle", label: "Coupe y = b (dérivée par rapport à x)", value: true },
      { key: "cutY", type: "toggle", label: "Coupe x = a (dérivée par rapport à y)", value: true },
      { key: "plane", type: "toggle", label: "Plan tangent", value: false },
      { key: "level", type: "toggle", label: "Ligne de niveau passant par le point", value: false }
    ],
    draw(P, s) {
      const { f, grad } = M.SURFACES[s.kind], z0 = f(s.a, s.b), [gx, gy] = grad(s.a, s.b);
      P.surface(f, [-2, 2], 28, s.plane ? 0.72 : 0.9);
      P.axes();
      const curve = g => Array.from({ length: 81 }, (_, i) => g(-2 + i / 20));
      if (s.cutX) P.line(curve(x => [x, s.b, f(x, s.b)]), { color: C.amber, width: 3.5 });
      if (s.cutY) P.line(curve(y => [s.a, y, f(s.a, y)]), { color: C.red, width: 3.5 });
      if (s.level) for (const [p, q] of M.contour(f, z0, [-2, 2, -2, 2], 50)) P.line([[...p, z0], [...q, z0]], { color: C.white, width: 2.5 });
      if (s.plane) {
        const at = (dx, dy) => [s.a + dx, s.b + dy, z0 + gx * dx + gy * dy], d = 0.8;
        for (let k = -2; k <= 2; k++) { P.line([at(k * d / 2, -d), at(k * d / 2, d)], { color: C.violet, width: 1.5 }); P.line([at(-d, k * d / 2), at(d, k * d / 2)], { color: C.violet, width: 1.5 }); }
      }
      P.point([s.a, s.b, z0], { color: C.white });
    },
    info(s) {
      const q = M.SURFACES[s.kind], z = q.f(s.a, s.b), [gx, gy] = q.grad(s.a, s.b);
      return { formulas: [q.tex, R`f(a,b)=${tx(z, 4)},\quad\partial_xf=${tx(gx, 4)},\quad\partial_yf=${tx(gy, 4)}`, R`z=${tx(z, 3)}+(${tx(gx, 3)})(x-a)+(${tx(gy, 3)})(y-b)`], steps: ["La pente de la courbe orange au point est la dérivée partielle par rapport à x.", "La pente de la courbe rouge est la dérivée partielle par rapport à y.", "Le plan tangent est la meilleure approximation affine, car ces fonctions sont différentiables."], status: Math.hypot(gx, gy) < 1e-9 ? { ok: null, text: "Point critique : le plan tangent est horizontal. Ce n'est pas forcément un extremum." } : null };
    },
    legend: [[C.amber, "coupe à y fixé"], [C.red, "coupe à x fixé"], [C.violet, "plan tangent"], [C.white, "ligne de niveau et point"]],
    question: "Sur la selle en (0, 0), le plan tangent est horizontal : s'agit-il d'un extremum ?",
    insight: "Un gradient nul est nécessaire en un extremum intérieur d'une fonction différentiable, pas suffisant."
  });
  const contourCache = {};
  function backgroundContours(kind) {
    if (!contourCache[kind]) {
      const segments = [];
      for (let k = -8; k <= 8; k++) segments.push(...M.contour(M.SURFACES[kind].f, k / 4 + 1e-9, [-3, 3, -3, 3], 56));
      contourCache[kind] = segments;
    }
    return contourCache[kind];
  }
  add({
    id: "gradient", category: "Analyse", level: "L2", chapter: "Fonctions de plusieurs variables", title: "Courbes de niveau, gradient et dérivée directionnelle",
    desc: "Déplace le point sur la carte : le gradient est orthogonal à la ligne de niveau et indique la plus forte montée.",
    controls: [
      { key: "kind", type: "select", label: "Fonction", value: "bowl", options: surfaceOptions },
      { key: "a", type: "range", label: "x", min: -2.5, max: 2.5, step: 0.05, value: 1 },
      { key: "b", type: "range", label: "y", min: -2.5, max: 2.5, step: 0.05, value: 0.8 },
      { key: "direction", type: "range", label: "Direction unitaire (degrés)", min: 0, max: 360, step: 1, value: 20, animate: true, format: v => v + "°" },
      { key: "map", type: "toggle", label: "Colorier les altitudes", value: true }
    ],
    view: () => ({ x: [-3, 3], y: [-2.8, 2.8], equal: true }),
    draw(P, s) {
      const { f, grad } = M.SURFACES[s.kind];
      if (s.map) for (let i = 0; i < 36; i++) for (let j = 0; j < 36; j++) {
        const x = -3 + i / 6, y = -3 + j / 6, v = clamp(f(x + 1 / 12, y + 1 / 12) / 2.2, -1, 1);
        P.polygon([[x, y], [x + 1 / 6, y], [x + 1 / 6, y + 1 / 6], [x, y + 1 / 6]], { fill: "hsla(" + (215 - 130 * v) + ",65%,45%," + (0.12 + 0.2 * Math.abs(v)) + ")" });
      }
      P.axes();
      // Les lignes de fond ne dépendent que de la fonction : elles sont calculées une seule fois.
      for (const [p, q] of backgroundContours(s.kind)) P.line(p, q, { color: "rgba(195,208,232,.45)", width: 1 });
      for (const [p, q] of M.contour(f, f(s.a, s.b) + 1e-9, [-3, 3, -3, 3], 72)) P.line(p, q, { color: C.white, width: 2.8 });
      const [gx, gy] = grad(s.a, s.b), t = s.direction * Math.PI / 180;
      P.arrow([s.a, s.b], [s.a + gx * 0.8, s.b + gy * 0.8], { color: C.amber, label: "∇f" });
      P.arrow([s.a, s.b], [s.a + Math.cos(t), s.b + Math.sin(t)], { color: C.green, label: "u" });
    },
    handles: s => [{ id: "point", x: s.a, y: s.b, color: C.white, move: (x, y) => { s.a = Number(clamp(x, -2.5, 2.5).toFixed(2)); s.b = Number(clamp(y, -2.5, 2.5).toFixed(2)); } }],
    info(s) {
      const q = M.SURFACES[s.kind], [gx, gy] = q.grad(s.a, s.b), t = s.direction * Math.PI / 180, rate = gx * Math.cos(t) + gy * Math.sin(t), size = Math.hypot(gx, gy);
      return { formulas: [q.tex, R`\nabla f(a,b)=\begin{pmatrix}${tx(gx, 3)}\\ ${tx(gy, 3)}\end{pmatrix},\quad\|\nabla f\|=${tx(size, 3)}`, R`D_uf=\nabla f\cdot u=${tx(rate, 4)}`], steps: [size < 1e-9 ? "Gradient nul : toutes les dérivées directionnelles sont nulles au premier ordre." : "La dérivée directionnelle est maximale (" + f2(size, 3) + ") quand u est dans le sens du gradient, et nulle quand u est tangent à la ligne de niveau.", "La flèche du gradient est réduite à 80 % de sa longueur pour la lisibilité."], status: null };
    },
    legend: [[C.amber, "gradient (échelle 0,8)"], [C.green, "direction u"], [C.white, "ligne de niveau du point"]],
    question: "Quelle direction u donne une dérivée directionnelle nulle ?",
    insight: "Le gradient est orthogonal aux lignes de niveau."
  });
})(typeof globalThis !== "undefined" ? globalThis : this);
