/* Tuteur : erreurs, historique, verdict, contrôle numérique, serveur proposé (services simulés),
   et diagnostic ciblé. Aucune de ces vérifications n'appelle une vraie IA. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const T = require("../tutor.js");
const TOOLS = require("../tutor-tools.js");
const S = require("../skills.js");
const M = require("../lab/math.js");

const check = (kind, ...args) => TOOLS.runCheck({ kind, args }, M.compile);

test("erreurs : le texte du service actuel (statut 400) est bien reconnu", () => {
  const of = (status, error, code) => TOOLS.classifyProblem({ status, error, code }).key;
  assert.equal(of(400, "Connecte-toi à ton compte MathEvo."), "auth");
  assert.equal(of(400, "Session invalide ou expirée."), "auth");
  assert.equal(of(400, "Tu n'as pas assez de crédits, passe à l'offre payante."), "credits");
  assert.equal(of(429, "You exceeded your current quota, please check your plan and billing details."), "credits");
  assert.equal(of(429, "Rate limit reached"), "rate");
  assert.equal(of(403, "Réservé à Premium."), "premium");
  assert.equal(of(401, ""), "auth");
  assert.equal(of(404, "Route inconnue."), "missing");
  assert.equal(of(500, ""), "server");
  assert.equal(of(413, ""), "large");
  assert.equal(of(400, "Demande étrange"), "refused");
  assert.equal(of(503, "x", "service_credits"), "credits");
  assert.equal(TOOLS.classifyProblem({ kind: "network" }).key, "network");
  const credits = TOOLS.classifyProblem({ status: 400, error: "Plus de crédits" });
  assert.equal(credits.serviceText, "Plus de crédits");
  for (const problem of Object.values(TOOLS.PROBLEMS)) assert.ok(!/worker|cors|dns|cloudflare|fetch/i.test(problem.title + problem.message), "jargon montré à l'élève : " + problem.title);
});

test("historique : ni erreurs ni générations de sujets, et taille bornée", () => {
  const history = [
    { role: "user", text: "génère un examen", isolated: true }, { role: "assistant", text: "SUJET", isolated: true },
    { role: "assistant", text: "message local", local: true },
    ...Array.from({ length: 14 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", text: "m" + i + "x".repeat(9000) }))
  ];
  const sent = TOOLS.buildHistory(history);
  assert.ok(sent.length >= 1 && sent.length <= TOOLS.LIMITS.turns);
  assert.ok(sent.every(m => m.text.length <= TOOLS.LIMITS.message && !m.text.includes("SUJET")));
  assert.ok(sent.reduce((n, m) => n + m.text.length, 0) <= TOOLS.LIMITS.history);
  assert.ok(sent.at(-1).text.startsWith("m13"), "le dernier message est conservé");
  assert.deepEqual(Object.keys(sent[0]), ["role", "text"]);
});

test("verdict : un résultat juste par une méthode invalide n'est pas une réussite", () => {
  const reply = "VERDICT | resultat: juste | raisonnement: invalide\nLa simplification par x n'est pas permise.\n**CONTROLE | egal | (x+1)^2 | x^2+2*x+1**";
  const parsed = TOOLS.parseReply(reply);
  assert.deepEqual(parsed.verdict, { result: "juste", reasoning: "invalide", complete: false });
  assert.equal(parsed.text, "La simplification par x n'est pas permise.");
  assert.equal(parsed.checks.length, 1);
  assert.equal(TOOLS.parseReply("VERDICT | résultat : Juste | raisonnement : valide.").verdict.complete, true);
  assert.equal(TOOLS.parseReply("VERDICT | resultat: peut-être | raisonnement: valide").verdict, null);
  assert.equal(TOOLS.parseReply("Aucune ligne spéciale, |x| ≤ 1.").text, "Aucune ligne spéciale, |x| ≤ 1.");
});

test("contrôle : les calculs justes concordent", () => {
  for (const result of [
    check("egal", "(x+1)^2", "x^2+2x+1"), check("egal", "ln(x^2)", "2*ln(x)"),
    check("derivee", "sin(x^2)", "2x cos(x^2)"), check("derivee", "x*exp(x)", "(1+x)*exp(x)"), check("derivee", "ln(x)", "1/x"),
    check("primitive", "2x*exp(x^2)", "exp(x^2)"), check("primitive", "1/(2x+1)", "ln(2x+1)/2"),
    check("limite", "sin(x)/x", "0", "1"), check("limite", "(1-cos(x))/x^2", "0", "1/2"), check("limite", "(3x^2+1)/(x^2-x)", "+inf", "3"),
    check("limite", "sqrt(x^2+x)-x", "+inf", "0.5"), check("limite", "1/x^2", "0", "+inf"), check("limite", "x/ln(x)", "+inf", "+inf"),
    check("integrale", "x*exp(x)", "0", "1", "1"), check("integrale", "x^3", "-1", "1", "0"), check("integrale", "sin(x)", "0", "pi", "2")
  ]) assert.equal(result.status, "ok", result.label + " : " + result.note);
});

test("contrôle : les erreurs classiques sont signalées", () => {
  for (const result of [
    check("egal", "(x+1)^2", "x^2+1"), check("egal", "sqrt(x^2)", "x"), check("derivee", "sin(x^2)", "cos(x^2)"),
    check("derivee", "x*exp(x)", "exp(x)"), check("primitive", "1/(2x+1)", "ln(2x+1)"),
    check("limite", "(3x^2+1)/(x^2-x)", "+inf", "0"), check("limite", "sin(x)/x", "0", "0"),
    check("integrale", "x*exp(x)", "0", "1", "e")
  ]) assert.equal(result.status, "contradiction", result.label + " : " + result.note);
});

test("contrôle : en cas de doute, « non vérifié » plutôt qu'une fausse contradiction", () => {
  for (const result of [
    check("limite", "1/ln(x)", "+inf", "0"), check("limite", "ln(x)", "+inf", "+inf"), check("limite", "5000*(1-1/x)", "+inf", "+inf"), check("integrale", "1/x^2", "-1", "1", "-2"),
    check("integrale", "1/(x-0.3)^2", "0", "1", "1"), check("egal", "det(A)", "0"), check("egal", "x+y", "y+x"),
    TOOLS.runCheck({ kind: "illisible", args: ["?"] }, M.compile), TOOLS.runCheck({ kind: "egal", args: ["x", "x"] }, undefined)
  ]) assert.equal(result.status, "unknown", result.label + " : " + result.status + " " + result.note);
});

test("consignes : verdict toujours demandé, contrôles seulement quand ils ne dévoilent rien", () => {
  const hint = T.instructions({ hintLevel: 1 });
  assert.ok(hint.includes("VERDICT |") && !hint.includes("CONTROLE |"));
  assert.ok(T.instructions({ wantsSolution: true }).includes("CONTROLE | derivee"));
  assert.ok(T.instructions({ explain: true }).includes("CONTROLE |"));
  assert.ok(T.instructions({ language: "en" }).includes("Réponds en anglais") && !hint.includes("anglais"));
  assert.ok(T.instructions({ mastery: "emerging" }).includes("fragile") && T.instructions({ mastery: "secure" }).includes("solide"));
});

/* ---------- Diagnostic ciblé ---------- */
const eigen2 = ([[a, b], [c, d]]) => {
  const t = a + d, root = Math.sqrt(t * t - 4 * (a * d - b * c));
  return [(t - root) / 2, (t + root) / 2];
};
const apply = (A, v) => A.map(row => row.reduce((s, x, i) => s + x * v[i], 0));
const collinear = (u, v) => Math.abs(u[0] * v[1] - u[1] * v[0]) < 1e-9;

test("questions : les calculs annoncés sont justes", () => {
  assert.deepEqual(apply([[2, 1], [0, 3]], [1, 1]), [3, 3]);
  for (const v of [[0, 1], [1, -1]]) assert.ok(!collinear(apply([[2, 1], [0, 3]], v), v), "piège devenu vecteur propre");
  assert.deepEqual(eigen2([[4, 1], [2, 3]]), [2, 5]);
  for (const l of [0.5, 2, 3.7]) assert.ok(Math.abs(((4 - l) * (3 - l) - 2) - (l * l - 7 * l + 10)) < 1e-9);
  assert.deepEqual(apply([[0, 1], [0, 0]], [1, 0]), [0, 0]);
  assert.deepEqual(apply([[3, 1], [1, 3]], [1, -1]), [2, -2]);
  assert.deepEqual(apply([[1, 2], [2, 4]], [-2, 1]), [0, 0]);
  assert.equal(check("derivee", "sin(x^2)", "2x*cos(x^2)").status, "ok");
  assert.equal(check("derivee", "x*exp(x)", "(1+x)*exp(x)").status, "ok");
  assert.equal(check("egal", "9+6*(x-3)", "6x-9").status, "ok");
  assert.equal(check("primitive", "2x*exp(x^2)", "exp(x^2)").status, "ok");
  for (const wrong of ["x^2*exp(x^2)", "exp(x^2)/(2x)", "exp(2x)"]) assert.equal(check("primitive", "2x*exp(x^2)", wrong).status, "contradiction", wrong);
  assert.equal(check("integrale", "x^3", "-1", "1", "0").status, "ok");
  assert.equal(check("integrale", "x*exp(x)", "0", "1", "1").status, "ok");
  assert.equal(check("limite", "(3x^2+1)/(x^2-x)", "+inf", "3").status, "ok");
  assert.equal(check("limite", "sqrt(x^2+x)-x", "+inf", "1/2").status, "ok");
  assert.equal(Math.min(...Array.from({ length: 300 }, (_, i) => i + 1).filter(n => 1 / n < 0.01)), 101);
});

test("diagnostic : état par étape, blocage et choix des questions", () => {
  const at = (id, correct, day) => ({ itemId: "q:" + id, correct, timestamp: new Date(2026, 0, day).toISOString() });
  const events = [at("eig-vec-1", true, 1), at("eig-vec-2", true, 2), at("eig-pol-1", false, 3), at("eig-esp-1", true, 4)];
  assert.deepEqual(S.stepStatus(events, "eigenvalues").map(x => x.status), ["solid", "work", "confirm", "untested"]);
  assert.equal(S.checkQuestion(events, "eigenvalues").step.id, "charpoly");
  assert.equal(S.checkQuestion(events, "eigenvalues").question.id, "eig-pol-2", "jamais vue d'abord");
  assert.deepEqual(S.stepStatus([...events, at("eig-pol-1", true, 9)], "eigenvalues")[1].status, "confirm", "la dernière réponse compte");
  const verdict = S.conclude("eigenvalues", { eigenvector: true, charpoly: "unsure", eigenspace: false, criterion: false });
  assert.equal(verdict.blocking.id, "eigenspace");
  assert.equal(verdict.unsure[0].id, "charpoly");
  assert.equal(S.checkQuestion([], "probability"), null);
  assert.equal(S.find("q:lim-thm-1").chapter, "limits");
});

test("diagnostic : une réponse juste à un QCM ne donne jamais la maîtrise", () => {
  const engine = require("../adaptive-engine/engine.js");
  const attempts = ["a", "b", "c", "d"].map((id, i) => ({ competencyId: "eigenvalues", itemId: "q:" + id, correct: true, independent: true, source: "recall", errorTags: [], timestamp: new Date(2026, 0, 1 + i * 3).toISOString() }));
  assert.equal(engine.estimateMastery({ attempts }, "eigenvalues").level, "unassessed");
});

/* ---------- Serveur du tuteur : Supabase, facturation et OpenAI simulés ---------- */
function world(options = {}) {
  const calls = [], quota = [];
  const reply = (data, status = 200) => new Response(JSON.stringify(data), { status });
  const env = {
    SUPABASE_URL: "https://sb.test", SUPABASE_ANON_KEY: "a", OPENAI_API_KEY: "k", TUTOR_INTERNAL_SECRET: "s", ALLOWED_ORIGIN: "https://site.test",
    BILLING: { fetch: async url => {
      if (url.endsWith("/api/ai-entitlement")) return reply({ active: !!options.premium });
      quota.push(url.split("/").pop());
      return reply({ allowed: options.allowed !== false, messagesUsed: 3, remaining: 17 });
    } }
  };
  const fakeFetch = async (url, init) => {
    if (url.startsWith("https://sb.test")) return init.headers.Authorization === "Bearer bon" ? reply({ id: "u1" }) : reply({}, 401);
    calls.push(JSON.parse(init.body));
    return options.openai ? options.openai() : reply({ choices: [{ message: { content: "Réponse" } }] });
  };
  return { env, calls, quota, fakeFetch };
}
async function ask(w, body = {}, token = "bon") {
  const source = fs.readFileSync(path.resolve(__dirname, "..", "backend", "tutor-worker.js"), "utf8");
  const worker = (await import("data:text/javascript," + encodeURIComponent(source))).default;
  const real = globalThis.fetch, log = console.error;
  globalThis.fetch = w.fakeFetch; console.error = () => {};
  try {
    const response = await worker.fetch(new Request("https://w.test/api/tutor", {
      method: "POST", headers: token ? { Authorization: "Bearer " + token } : {},
      body: JSON.stringify({ mode: "tutor", text: "consignes + question", messages: [{ role: "user", text: "avant" }, { role: "assistant", text: "réponse d'avant" }, { role: "user", text: "question" }], ...body })
    }), w.env);
    return { status: response.status, ...(await response.json()) };
  } finally { globalThis.fetch = real; console.error = log; }
}

test("serveur : la discussion précédente est transmise à l'IA, sans identifiant personnel", async () => {
  const w = world({ premium: true });
  assert.equal((await ask(w)).reply, "Réponse");
  assert.deepEqual(w.calls[0].messages.map(m => m.role), ["system", "user", "assistant", "user"]);
  assert.equal(w.calls[0].messages[2].content, "réponse d'avant");
  assert.ok(!JSON.stringify(w.calls[0]).includes("u1"));
  assert.equal(w.quota.length, 0);
  assert.equal((await ask(w, { text: "x".repeat(15000) })).status, 200, "les consignes longues passent");
});

test("serveur : connexion, quota gratuit et Premium contrôlés avant tout appel payant", async () => {
  for (const [options, body, token, status] of [
    [{}, {}, "", 401], [{}, {}, "faux", 401], [{ allowed: false }, {}, "bon", 403],
    [{}, { mode: "proof_review" }, "bon", 403], [{ premium: true }, { text: "x".repeat(30000) }, "bon", 413],
    [{ premium: true }, { image: "https://exemple.invalid/a.png" }, "bon", 400]
  ]) {
    const w = world(options), r = await ask(w, body, token);
    assert.deepEqual([r.status, w.calls.length], [status, 0], JSON.stringify([options, body.mode, token]));
  }
  const free = world(), r = await ask(free);
  assert.equal(r.quota.remaining, 17);
  assert.deepEqual(free.quota, ["reserve"]);
});

test("serveur : une panne OpenAI rend le message gratuit et ne divulgue rien", async () => {
  const w = world({ openai: () => new Response(JSON.stringify({ error: { code: "insufficient_quota", message: "SECRET org-123" } }), { status: 429 }) });
  const r = await ask(w);
  assert.equal(r.status, 503);
  assert.ok(!JSON.stringify(r).includes("SECRET"));
  assert.deepEqual(w.quota, ["reserve", "release"]);
  assert.equal(TOOLS.classifyProblem(r).key, "credits");
});

test("serveur : sans ALLOWED_ORIGIN aucune origine n'est autorisée, et la limite de débit est appliquée", async () => {
  const source = fs.readFileSync(path.resolve(__dirname, "..", "backend", "tutor-worker.js"), "utf8");
  const worker = (await import("data:text/javascript," + encodeURIComponent(source))).default;
  const options = (env) => worker.fetch(new Request("https://w.test/api/tutor", { method: "OPTIONS" }), env);
  assert.equal((await options({})).headers.get("Access-Control-Allow-Origin"), "null");
  assert.equal((await options({ ALLOWED_ORIGIN: "https://site.test/app.html" })).headers.get("Access-Control-Allow-Origin"), "https://site.test");

  const w = world({ premium: true });
  const keys = [];
  w.env.TUTOR_RATE_LIMITER = { limit: async ({ key }) => { keys.push(key); return { success: false }; } };
  const r = await ask(w);
  assert.deepEqual([r.status, w.calls.length, keys], [429, 0, ["u1"]]);
  assert.equal(w.quota.length, 0, "aucun message gratuit consommé");
});
