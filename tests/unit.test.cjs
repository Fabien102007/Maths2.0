"use strict";
/* Tests unitaires sans dépendance : node --test tests/unit.test.cjs
   Les services Stripe et Supabase sont remplacés par des réponses fictives. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const Store = require("../store.js");

const root = path.resolve(__dirname, "..");
const blank = () => ({ solved: [], attempts: {}, reviews: {}, drafts: {}, notes: {}, streak: 0 });
function memory(initial = {}, options = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: key => data.has(key) ? data.get(key) : null,
    setItem(key, value) { if (options.full) throw new Error("QuotaExceededError"); data.set(key, String(value)); },
    removeItem: key => data.delete(key)
  };
}

test("une sauvegarde valide est complétée avec les champs manquants", () => {
  const { state, problem } = Store.load(memory({ [Store.KEY]: '{"solved":["a"]}' }), blank);
  assert.equal(problem, null);
  assert.deepEqual(state.solved, ["a"]);
  assert.deepEqual(state.drafts, {});
});

test("une sauvegarde illisible est mise de côté, pas perdue", () => {
  for (const raw of ["{abîmé", "[1,2]", "42"]) {
    const storage = memory({ [Store.KEY]: raw });
    const { problem } = Store.load(storage, blank);
    assert.equal(problem, "unreadable", raw);
    Store.persist(storage, blank());
    assert.equal(storage.data.get(Store.CORRUPT_KEY), raw);
  }
});

test("un stockage saturé est signalé sans lever d'exception", () => {
  assert.equal(Store.persist(memory({}, { full: true }), blank()).ok, false);
});

test("les champs automatiques et les carnets vides ne comptent pas comme du travail", () => {
  const empty = { ...blank(), streak: 3, lastDay: "x", updatedAt: "y", notes: { "exercise:a": { text: "", pages: [null] } }, drafts: { a: " " } };
  assert.equal(Store.hasContent(empty), false);
  assert.equal(Store.fingerprint(empty), Store.fingerprint(blank()));
  assert.equal(Store.hasContent({ ...blank(), solved: ["a"] }), true);
});

test("synchronisation : un appareil vide n'écrase jamais le compte", () => {
  const cloud = { state: { ...blank(), solved: ["a"] }, updated_at: "t1" };
  const fresh = { ...blank(), updatedAt: new Date().toISOString(), streak: 1 };
  assert.equal(Store.decideSync({ local: fresh, cloud, meta: null, userId: "u" }), "pull");
});

test("synchronisation : au moindre doute, conflit", () => {
  const A = { ...blank(), solved: ["a"] }, B = { ...blank(), solved: ["b"] }, C = { ...blank(), solved: ["c"] };
  const cloud = state => ({ state, updated_at: "t1" });
  const meta = { userId: "u", cloudUpdatedAt: "t1", fingerprint: Store.fingerprint(A) };
  assert.equal(Store.decideSync({ local: B, cloud: cloud(C), meta: null, userId: "u" }), "conflict");
  assert.equal(Store.decideSync({ local: B, cloud: cloud(A), meta, userId: "u" }), "push");
  assert.equal(Store.decideSync({ local: A, cloud: { state: C, updated_at: "t2" }, meta, userId: "u" }), "pull");
  assert.equal(Store.decideSync({ local: B, cloud: { state: C, updated_at: "t2" }, meta, userId: "u" }), "conflict");
  assert.equal(Store.decideSync({ local: A, cloud: cloud(A), meta: null, userId: "u" }), "noop");
  assert.equal(Store.decideSync({ local: A, cloud: null, meta: null, userId: "u" }), "push");
  assert.equal(Store.decideSync({ local: A, cloud: null, meta, userId: "autre" }), "conflict");
});

/* ---- Worker de paiement ---- */
const env = { SUPABASE_URL: "https://sb.test", SUPABASE_ANON_KEY: "anon-test", SUPABASE_SERVICE_ROLE_KEY: "service-test", STRIPE_SECRET_KEY: "cle-fictive", STRIPE_PRICE_MONTHLY: "price_m", STRIPE_PRICE_ANNUAL: "price_a", STRIPE_WEBHOOK_SECRET: "secret-fictif", APP_URL: "https://exemple.test/Maths2.0/app.html" };
const loadWorker = async () => (await import("data:text/javascript;base64," + Buffer.from(fs.readFileSync(path.join(root, "backend/worker.js"))).toString("base64"))).default;
const reply = (body, status = 200) => new Response(JSON.stringify(body), { status });

async function call(request, { row = null, stripeStatus = "active", stripeFails = false, dbFails = false, stripeSubscriptions = [], openSessions = [] } = {}) {
  const writes = [], outgoing = [], realFetch = global.fetch, realError = console.error;
  console.error = () => {};
  global.fetch = async (url, options = {}) => {
    url = String(url);
    outgoing.push({ url, body: String(options.body || ""), headers: options.headers || {} });
    if (url.includes("/auth/v1/user")) return reply({ id: "user-1", email: "eleve@exemple.test" });
    if (url.includes("/rest/v1/")) {
      if (dbFails) return reply({ message: "DETAIL-INTERNE" }, 500);
      if (options.method === "POST") { writes.push(JSON.parse(options.body)); return reply([]); }
      return reply(row ? [row] : []);
    }
    if (url.includes("api.stripe.com/v1/subscriptions?")) return reply({ data: stripeSubscriptions });
    if (url.includes("api.stripe.com/v1/checkout/sessions?")) return reply({ data: openSessions });
    if (url.includes("/v1/subscriptions/")) return stripeFails ? reply({ error: { message: "panne" } }, 500) : reply({ status: stripeStatus, customer: "cus_1", items: { data: [{ price: { id: "price_m" }, current_period_end: 1900000000 }] } });
    if (url.includes("api.stripe.com")) return reply({ id: "cus_new", url: "https://paiement.test/session" });
    throw new Error("Appel inattendu : " + url);
  };
  try {
    const response = await (await loadWorker()).fetch(request, env);
    return { status: response.status, headers: response.headers, body: await response.json().catch(() => null), writes, outgoing };
  } finally { global.fetch = realFetch; console.error = realError; }
}
const post = (route, body = {}, token = "jeton") => new Request("https://worker.test" + route, { method: "POST", headers: token ? { Authorization: "Bearer " + token } : {}, body: JSON.stringify(body) });
function webhook(type, object, secret = env.STRIPE_WEBHOOK_SECRET) {
  const body = JSON.stringify({ type, data: { object } }), time = Math.floor(Date.now() / 1000);
  const signature = crypto.createHmac("sha256", secret).update(time + "." + body).digest("hex");
  return new Request("https://worker.test/api/stripe-webhook", { method: "POST", headers: { "Stripe-Signature": "t=" + time + ",v1=" + signature }, body });
}
const completed = { client_reference_id: "user-1", subscription: "sub_1", customer: "cus_1" };

test("webhook : si Stripe ne répond pas, rien n'est accordé et l'évènement sera renvoyé", async () => {
  const out = await call(webhook("checkout.session.completed", completed), { stripeFails: true });
  assert.equal(out.status, 500);
  assert.equal(out.writes.length, 0);
});

test("webhook : le statut écrit est celui relu chez Stripe, quel que soit l'évènement", async () => {
  const stale = await call(webhook("customer.subscription.updated", { id: "sub_1", status: "active", metadata: { supabase_user_id: "user-1" } }), { stripeStatus: "canceled" });
  assert.equal(stale.status, 200);
  assert.equal(stale.writes[0].status, "canceled");
  assert.ok(stale.writes[0].current_period_end);
});

test("webhook : un ancien abonnement terminé ne remplace pas un abonnement actif", async () => {
  const out = await call(webhook("customer.subscription.deleted", { id: "sub_ancien", metadata: { supabase_user_id: "user-1" } }), { row: { stripe_subscription_id: "sub_1", status: "active" }, stripeStatus: "canceled" });
  assert.equal(out.writes.length, 0);
});

test("webhook : une signature fausse est rejetée", async () => {
  const out = await call(webhook("checkout.session.completed", completed, "autre-secret"));
  assert.equal(out.status, 400);
  assert.equal(out.writes.length, 0);
});

test("achat : refusé pour tout abonnement déjà ouvert", async () => {
  for (const status of ["active", "trialing", "past_due", "unpaid", "incomplete", "paused"]) {
    const out = await call(post("/api/checkout", { plan: "monthly" }), { row: { status, stripe_customer_id: "cus_1" } });
    assert.equal(out.status, 409, status);
    assert.ok(!out.outgoing.some(c => c.url.includes("checkout/sessions")), status);
  }
});

test("achat : possible après résiliation, avec une adresse de retour valide", async () => {
  const out = await call(post("/api/checkout", { plan: "annual" }), { row: { status: "canceled", stripe_customer_id: "cus_1" } });
  assert.equal(out.status, 200);
  const sent = new URLSearchParams(out.outgoing.find(c => /checkout\/sessions$/.test(c.url)).body);
  assert.equal(sent.get("success_url"), env.APP_URL + "?payment=success");
  assert.equal(sent.get("line_items[0][price]"), "price_a");
});

test("achat : refusé si Stripe connaît déjà un abonnement que le webhook n'a pas encore enregistré", async () => {
  const out = await call(post("/api/checkout", { plan: "monthly" }), { row: { status: "canceled", stripe_customer_id: "cus_1" }, stripeSubscriptions: [{ id: "sub_2", status: "active" }] });
  assert.equal(out.status, 409);
  assert.ok(!out.outgoing.some(c => /checkout\/sessions$/.test(c.url)));
});

test("achat : une page de paiement ouverte pour la même formule est réutilisée, une autre est expirée", async () => {
  const same = await call(post("/api/checkout", { plan: "monthly" }), { row: { status: "canceled", stripe_customer_id: "cus_1" }, openSessions: [{ id: "cs_1", url: "https://paiement.test/existante", metadata: { plan: "monthly" } }] });
  assert.equal(same.body.url, "https://paiement.test/existante");
  assert.ok(!same.outgoing.some(c => /checkout\/sessions$/.test(c.url)));
  const other = await call(post("/api/checkout", { plan: "annual" }), { row: { status: "canceled", stripe_customer_id: "cus_1" }, openSessions: [{ id: "cs_1", url: "https://paiement.test/existante", metadata: { plan: "monthly" } }] });
  assert.ok(other.outgoing.some(c => c.url.endsWith("checkout/sessions/cs_1/expire")));
  const created = other.outgoing.find(c => /checkout\/sessions$/.test(c.url));
  assert.equal(new URLSearchParams(created.body).get("metadata[plan]"), "annual");
});

test("achat : clés d'idempotence sur la création du client et de la session", async () => {
  const out = await call(post("/api/checkout", { plan: "monthly" }));
  const customer = out.outgoing.find(c => c.url.endsWith("/v1/customers"));
  const session = out.outgoing.find(c => /checkout\/sessions$/.test(c.url));
  assert.equal(customer.headers["Idempotency-Key"], "mathevo-customer-user-1");
  assert.match(session.headers["Idempotency-Key"], /^mathevo-checkout-user-1-monthly-\d+$/);
});

/* ---- Lecteur PDF : CVE-2024-4367 ---- */
test("pdf.js n'exécute jamais de code issu d'un PDF (isEvalSupported:false à chaque ouverture)", () => {
  const source = fs.readFileSync(path.join(root, "app.js"), "utf8");
  const calls = source.match(/getDocument\(\{[^}]*\}\)/g) || [];
  assert.ok(calls.length > 0);
  calls.forEach(c => assert.ok(c.includes("isEvalSupported:false"), c));
});

test("accès : sans jeton 401 ; un impayé n'est pas Premium mais reste gérable", async () => {
  assert.equal((await call(post("/api/subscription", {}, ""))).status, 401);
  const out = await call(post("/api/subscription"), { row: { status: "past_due", stripe_customer_id: "cus_1" } });
  assert.equal(out.body.active, false);
  assert.equal(out.body.manageable, true);
});

test("erreurs internes non divulguées et origine CORS sans chemin", async () => {
  const out = await call(post("/api/subscription"), { dbFails: true });
  assert.equal(out.status, 500);
  assert.ok(!JSON.stringify(out.body).includes("DETAIL-INTERNE"));
  assert.equal(out.headers.get("access-control-allow-origin"), "https://exemple.test");
});

/* ---- Absence de secrets dans les fichiers publiés ---- */
test("aucun motif de clé secrète dans les fichiers du site", () => {
  const forbidden = /sk_(live|test)_[A-Za-z0-9]{8}|rk_live_|whsec_[A-Za-z0-9]{8}|sb_secret_[A-Za-z0-9]|sk-ant-[A-Za-z0-9]|sk-proj-[A-Za-z0-9]|eyJ[A-Za-z0-9_-]{20,}\.eyJ/;
  const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.name === ".git" ? [] : e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
  const hits = walk(root).filter(f => /\.(js|cjs|html|json|md|sql|yml|css)$/.test(f) && !f.endsWith("unit.test.cjs")).filter(f => forbidden.test(fs.readFileSync(f, "utf8")));
  assert.deepEqual(hits, []);
});
