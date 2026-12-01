"use strict";
/* Valeurs numériques et cas particuliers du labo, comparés à des résultats connus. */
const test = require("node:test");
const assert = require("node:assert/strict");
const M = require("../lab/math.js");
const near = (a, b, tolerance = 1e-9, label = "") => assert.ok(Math.abs(a - b) <= tolerance, label + " " + a + " ≠ " + b);

test("formules saisies : priorités, multiplication implicite, erreurs claires", () => {
  const value = (s, x) => M.compile(s, ["x", "a"])({ x, a: 3 });
  near(value("-x^2", 2), -4);
  near(value("(-x)^2", 2), 4);
  near(value("2^3^2", 0), 512);
  near(value("2x+1", 4), 9);
  near(value("ax(x-1)", 2), 6);
  near(value("sin(pi/2)+ln(e)", 0), 2);
  near(value("1/2x", 4), 2);
  near(value("x² − 1,5", 2), 2.5);
  for (const bad of ["", "2+", "sin x", "(x", "alert(1)", "x;1", "y+1", "constructor", "x".repeat(200)]) assert.throws(() => M.compile(bad, ["x"]), bad);
});

test("sommes de Riemann : valeurs et ordres de convergence", () => {
  const f = x => x * x, exact = 1 / 3;
  near(M.riemann(f, 0, 1, 2, "left"), 0.125);
  near(M.riemann(f, 0, 1, 2, "right"), 0.625);
  for (const [method, ratio] of [["left", 2], ["right", 2], ["midpoint", 4], ["trapezoid", 4]]) {
    const error = n => Math.abs(M.riemann(f, 0, 1, n, method) - exact);
    near(error(200) / error(400), ratio, 0.02, method);
  }
  near(M.riemann(f, 1, 0, 400, "midpoint"), -exact, 1e-5);
});

test("primitives et dérivées des courbes proposées", () => {
  for (const [key, c] of Object.entries(M.CURVES)) for (const x of [-1.7, -0.4, 0.3, 1.9]) {
    near((c.f(x + 1e-6) - c.f(x - 1e-6)) / 2e-6, c.d(x), 1e-5, key + " dérivée");
    near((c.F(x + 1e-6) - c.F(x - 1e-6)) / 2e-6, c.f(x), 1e-5, key + " primitive");
  }
  assert.ok(Number.isNaN(M.CURVES.absolute.d(0)));
});

test("suites : rang minimal et suites divergentes", () => {
  assert.equal(M.minimalRank(M.SEQUENCES.inverse, 0.1), 11);
  assert.equal(M.minimalRank(M.SEQUENCES.geometric, 0.5), 7);
  assert.equal(M.minimalRank(M.SEQUENCES.oscillate, 0.5), null);
  for (const s of Object.values(M.SEQUENCES).filter(s => s.limit !== null)) {
    for (let n = 1; n < 400; n++) assert.ok(Math.abs(s.u(n + 1) - s.limit) <= Math.abs(s.u(n) - s.limit) + 1e-12, s.label + " : écart non décroissant");
  }
});

test("ε-δ : le verdict concorde avec un échantillonnage dense pour les quatre fonctions", () => {
  for (const [key, c] of Object.entries(M.LIMIT_CASES)) for (let e = 0.1; e <= 1.9; e += 0.13) for (let d = 0.03; d <= 1.5; d += 0.07) {
    const out = M.epsilonDelta(key, d, e);
    let violated = false;
    for (let i = 1; i < 1500; i++) {
      const offset = d * i / 1500;
      for (const x of [c.a + offset, c.a - offset]) if (Math.abs(c.f(x) - c.L) >= e) violated = true;
    }
    if (violated) assert.equal(out.works, false, `${key} ε=${e} δ=${d}`);
    if (!out.works) {
      assert.ok(out.counterexample !== null || Math.abs(out.sup - e) < 0.01, `${key} sans contre-exemple ε=${e} δ=${d}`);
      if (out.counterexample !== null) assert.ok(Math.abs(out.counterexample - c.a) < d && Math.abs(c.f(out.counterexample) - c.L) >= e - 1e-6, `${key} contre-exemple faux`);
    }
  }
});

test("Taylor : coefficients, précision et rayon de convergence", () => {
  near(M.taylorValue("exp", 12, 1), Math.E, 1e-8);
  near(M.taylorValue("sin", 11, 1.2), Math.sin(1.2), 1e-8);
  near(M.taylorValue("cos", 12, 1.2), Math.cos(1.2), 1e-8);
  near(M.taylorValue("log", 60, 0.5), Math.log(1.5), 1e-9);
  near(M.taylorValue("inverse", 60, 0.5), 2, 1e-9);
  assert.ok(Math.abs(M.taylorValue("log", 40, 1.6) - Math.log(2.6)) > 10);
});

test("séries : sommes connues et divergence", () => {
  near(M.partialSums("geometric", 0.5, 40).at(-1).sum, 2, 1e-9);
  near(M.partialSums("alternating", 0, 20000).at(-1).sum, Math.LN2, 1e-4);
  near(M.partialSums("riemann", 2, 100000).at(-1).sum, Math.PI ** 2 / 6, 1e-4);
  assert.equal(M.SERIES.riemann.converges(1), false);
  assert.equal(M.SERIES.geometric.converges(1), false);
  assert.ok(M.partialSums("riemann", 1, 10000).at(-1).sum > 9);
});

test("Fourier : dépassement de Gibbs proche de 1,179", () => {
  let max = 0;
  for (let i = 1; i < 4000; i++) max = Math.max(max, M.fourierSquare(60, Math.PI * i / 4000));
  near(max, 1.179, 0.003);
  near(M.fourierSquare(60, 0), 0);
});

test("antécédents : nombre de solutions et absence de fausse racine sur un saut", () => {
  assert.equal(M.antecedents(x => x * x, 1, -2, 2).length, 2);
  assert.equal(M.antecedents(x => x * x, 0, -2, 2).length, 1);
  assert.equal(M.antecedents(x => x * x, -1, -2, 2).length, 0);
  assert.equal(M.antecedents(x => x * x * x - 3 * x, 0, -2.5, 2.5).length, 3);
  assert.equal(M.antecedents(x => x < 0 ? -1 : 1, 0, -2, 2).length, 0);
});

test("surfaces : gradients exacts, orthogonaux aux lignes de niveau", () => {
  for (const [key, s] of Object.entries(M.SURFACES)) {
    const x = 0.7, y = -0.4, h = 1e-6, g = s.grad(x, y);
    near((s.f(x + h, y) - s.f(x - h, y)) / (2 * h), g[0], 1e-5, key);
    near((s.f(x, y + h) - s.f(x, y - h)) / (2 * h), g[1], 1e-5, key);
  }
  const segments = M.contour((x, y) => x * x + y * y, 1, [-2, 2, -2, 2], 100);
  assert.ok(segments.length > 50);
  for (const [p, q] of segments) for (const [x, y] of [p, q]) near(Math.hypot(x, y), 1, 0.002);
});

test("équations différentielles : la solution numérique suit la solution exacte", () => {
  const path = M.rungeKutta((x, y) => y, 0, 1, 2, 100);
  near(path.at(-1)[1], Math.exp(2), 1e-6);
  near(M.rungeKutta((x, y) => y, 0, 1, -2, 100).at(-1)[1], Math.exp(-2), 1e-6);
});

test("matrices : rang, noyau et image dans tous les cas", () => {
  assert.equal(M.rank([0, 0, 0, 0]), 0);
  assert.equal(M.rank([1, 2, 2, 4]), 1);
  assert.equal(M.rank([1, 0, 0, 1]), 2);
  for (const m of [[1, 2, 2, 4], [0, 0, 1, 3], [0, 5, 0, 0], [3, 0, 0, 0]]) {
    const out = M.kernelImage(m);
    assert.equal(out.kernel.length + out.rank, 2, "théorème du rang");
    near(M.norm(M.apply(m, out.kernel[0])), 0);
  }
});

test("valeurs propres : cas distinct, scalaire, défectif et complexe", () => {
  for (const m of [[2, 1, 0, 1], [2, 1, 1, 2], [3, 0, 0, -1], [0, 1, 1, 0], [1, 0, 5, 2], [-1, 0, 0, 4]]) {
    const e = M.eigen(m);
    assert.equal(e.kind, "distinct", String(m));
    e.vectors.forEach((v, i) => { assert.ok(M.norm(v) > 1e-9); const image = M.apply(m, v); near(image[0], e.values[i] * v[0], 1e-8, String(m)); near(image[1], e.values[i] * v[1], 1e-8, String(m)); });
  }
  assert.equal(M.eigen([2, 0, 0, 2]).kind, "scalar");
  assert.equal(M.eigen([1, 1, 0, 1]).kind, "defective");
  assert.equal(M.eigen([0, -1, 1, 0]).kind, "complex");
  assert.equal(M.diagonalize([1, 1, 0, 1]), null);
  assert.equal(M.diagonalize([0, -1, 1, 0]), null);
});

test("diagonalisation : P D P⁻¹ = A et puissances", () => {
  const A = [2, 1, 1, 2], d = M.diagonalize(A);
  M.multiply(M.multiply(d.P, d.D), d.inverse).forEach((v, i) => near(v, A[i], 1e-9));
  const viaD = M.multiply(M.multiply(d.P, M.matrixPower(d.D, 5)), d.inverse);
  M.matrixPower(A, 5).forEach((v, i) => near(viaD[i], v, 1e-7));
});

test("projection et Gram-Schmidt, y compris les cas dégénérés", () => {
  assert.equal(M.project([1, 1], [0, 0]), null);
  assert.deepEqual(M.project([2, 3], [1, 0]).vector, [2, 0]);
  const out = M.gramSchmidt([2, 1], [1, 2]);
  near(M.dot(out.e1, out.e2), 0); near(M.norm(out.e1), 1); near(M.norm(out.e2), 1);
  assert.equal(M.gramSchmidt([1, 1], [2, 2]).independent, false);
  assert.equal(M.gramSchmidt([0, 0], [1, 0]).independent, false);
});

test("graduations rondes", () => {
  assert.equal(M.niceStep(10, 8), 1);
  assert.equal(M.niceStep(3, 8), 0.5);
  assert.equal(M.niceStep(100, 5), 20);
});
