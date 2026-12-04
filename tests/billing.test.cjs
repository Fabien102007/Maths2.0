/* Tentatives d'obtenir Premium sans payer, sur le Worker du dépôt. Stripe et Supabase sont simulés. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const source = fs.readFileSync(path.resolve(__dirname, "..", "backend", "worker.js"), "utf8");
const env = { SUPABASE_URL: "https://sb.test", SUPABASE_ANON_KEY: "a", SUPABASE_SERVICE_ROLE_KEY: "r", STRIPE_SECRET_KEY: "k", STRIPE_PRICE_MONTHLY: "price_m", STRIPE_PRICE_ANNUAL: "price_a", STRIPE_WEBHOOK_SECRET: "secret-test", APP_URL: "https://app.test/app.html" };
const later = () => Math.floor(Date.now() / 1000) + 30 * 86400;
const subscription = (over = {}) => ({ id: "sub_1", status: "active", customer: "cus_1", metadata: { supabase_user_id: "u1" }, current_period_end: later(), items: { data: [{ price: { id: "price_m" } }] }, ...over });

async function world(subs = {}) {
  const worker = (await import("data:text/javascript," + encodeURIComponent(source))).default;
  const rows = new Map(), sent = [];
  const reply = (data, status = 200) => new Response(JSON.stringify(data), { status });
  const fake = async (url, init = {}) => {
    const u = new URL(url);
    if (u.pathname === "/auth/v1/user") { const token = init.headers.Authorization.slice(7); return token.startsWith("u") ? reply({ id: token, email: "t@test.invalid" }) : reply({}, 401); }
    if (u.host === "sb.test") {
      if (u.pathname.includes("/rpc/")) return reply(3);
      if (u.pathname.includes("ai_message_usage")) return reply([{ messages_used: 3 }]);
      if (init.method === "POST") { const row = JSON.parse(init.body); rows.set(row.user_id, row); return reply([row]); }
      const id = u.searchParams.get("user_id").slice(3);
      return reply(rows.has(id) ? [rows.get(id)] : []);
    }
    if (u.pathname.startsWith("/v1/subscriptions/")) { const s = subs[u.pathname.split("/").pop()]; return s ? reply(s) : reply({}, 404); }
    sent.push({ path: u.pathname, body: Object.fromEntries(new URLSearchParams(init.body)) });
    return reply(u.pathname === "/v1/customers" ? { id: "cus_new" } : { url: "https://checkout.test" });
  };
  const call = async (route, { token, body = {}, headers = {} } = {}) => {
    const real = globalThis.fetch, log = console.error;
    globalThis.fetch = fake; console.error = () => {};
    try {
      const response = await worker.fetch(new Request("https://w.test" + route, { method: "POST", headers: { ...(token ? { Authorization: "Bearer " + token } : {}), ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) }), env);
      return { status: response.status, ...(await response.json()) };
    } finally { globalThis.fetch = real; console.error = log; }
  };
  const hook = (type, object, secret = env.STRIPE_WEBHOOK_SECRET) => {
    const body = JSON.stringify({ type, data: { object } }), t = Math.floor(Date.now() / 1000);
    return call("/api/stripe-webhook", { body, headers: { "Stripe-Signature": "t=" + t + ",v1=" + crypto.createHmac("sha256", secret).update(t + "." + body).digest("hex") } });
  };
  const premium = async (user = "u1") => (await call("/api/ai-entitlement", { token: user })).active;
  return { rows, sent, call, hook, premium };
}
const completed = { client_reference_id: "u1", subscription: "sub_1", customer: "cus_1" };

test("un achat confirmé par Stripe active Premium", async () => {
  const w = await world({ sub_1: subscription() });
  await w.hook("checkout.session.completed", completed);
  assert.equal(await w.premium(), true);
});

test("fraude : faux webhook, envoi sans signature ou sans compte", async () => {
  const w = await world({ sub_1: subscription() });
  assert.equal((await w.hook("checkout.session.completed", completed, "devine")).status, 400);
  assert.equal((await w.call("/api/stripe-webhook", { body: { type: "checkout.session.completed", data: { object: completed } } })).status, 400);
  assert.equal(await w.premium(), false);
  assert.equal((await w.call("/api/ai-entitlement")).status, 401);
  assert.equal((await w.call("/api/subscription", { token: "invente" })).status, 401);
});

test("fraude : le navigateur ne choisit ni le prix ni le statut", async () => {
  const w = await world();
  await w.call("/api/checkout", { token: "u1", body: { plan: "monthly", price: "price_gratuit", amount: 0, status: "active", "line_items[0][price]": "price_gratuit" } });
  assert.equal(w.sent.at(-1).body["line_items[0][price]"], "price_m");
  assert.equal(await w.premium(), false);
});

test("un autre tarif, l'abonnement d'un autre ou un paiement incomplet ne donnent rien", async () => {
  for (const over of [{ items: { data: [{ price: { id: "price_autre" } }] } }, { metadata: { supabase_user_id: "u2" } }, { status: "incomplete" }, { status: "past_due" }, { status: "canceled" }]) {
    const w = await world({ sub_1: subscription(over) });
    await w.hook("checkout.session.completed", completed);
    assert.equal(await w.premium(), false, JSON.stringify(over));
  }
});

test("échéance dépassée ou absente : l'accès se ferme même sans webhook", async () => {
  const w = await world({ sub_1: subscription() });
  await w.hook("customer.subscription.created", subscription());
  assert.equal(await w.premium(), true);
  w.rows.get("u1").current_period_end = new Date(Date.now() - 10 * 86400000).toISOString();
  assert.equal(await w.premium(), false);
  assert.equal((await w.call("/api/subscription", { token: "u1" })).active, false);
  w.rows.get("u1").current_period_end = null;
  assert.equal(await w.premium(), false);
});

test("le schéma interdit au navigateur d'écrire les abonnements", () => {
  const sql = fs.readFileSync(path.resolve(__dirname, "..", "backend", "schema.sql"), "utf8");
  assert.match(sql, /revoke insert, update, delete, truncate on public\.user_subscriptions from anon, authenticated/);
  assert.ok(!/create policy[^;]*user_subscriptions for (insert|update|delete|all)/i.test(sql));
});

test("mode test : une carte de test ne donne rien sans autorisation explicite", async () => {
  const saved = env.STRIPE_SECRET_KEY;
  env.STRIPE_SECRET_KEY = "sk_test_exemple";
  try {
    const w = await world({ sub_1: subscription() });
    await w.hook("checkout.session.completed", completed);
    assert.equal(await w.premium(), false);
    assert.equal((await w.call("/api/checkout", { token: "u1", body: { plan: "monthly" } })).status, 503);
    assert.equal(w.sent.length, 0);
    env.ALLOW_TEST_MODE = "true";
    assert.equal(await w.premium(), true);
  } finally { env.STRIPE_SECRET_KEY = saved; delete env.ALLOW_TEST_MODE; }
});

test("paiement non relu chez Stripe : rien n'est accordé", async () => {
  const w = await world({});
  assert.equal((await w.hook("checkout.session.completed", completed)).status, 500);
  assert.equal(w.rows.size, 0);
});

test("quotas du tuteur : réservés au serveur du tuteur", async () => {
  const id = "123e4567-e89b-12d3-a456-426614174000";
  env.TUTOR_INTERNAL_SECRET = "interne";
  try {
    const w = await world();
    for (const route of ["reserve", "release", "status"]) {
      assert.equal((await w.call("/api/ai-quota/" + route, { token: "u1", body: { user_id: id } })).status, 403, route);
      assert.equal((await w.call("/api/ai-quota/" + route, { body: { user_id: id }, headers: { "X-Tutor-Internal-Secret": "faux" } })).status, 403, route);
    }
    const allowed = await w.call("/api/ai-quota/reserve", { body: { user_id: id }, headers: { "X-Tutor-Internal-Secret": "interne" } });
    assert.deepEqual([allowed.allowed, allowed.messagesUsed, allowed.remaining], [true, 3, 17]);
    assert.equal((await w.call("/api/ai-quota/status", { body: { user_id: id }, headers: { "X-Tutor-Internal-Secret": "interne" } })).remaining, 17);
    assert.equal((await w.call("/api/ai-quota/reserve", { body: { user_id: "x" }, headers: { "X-Tutor-Internal-Secret": "interne" } })).status, 400);
  } finally { delete env.TUTOR_INTERNAL_SECRET; }
});

test("limite de débit : appliquée aux routes avec compte, pas à la vérification interne du tuteur", async () => {
  const worker = (await import("data:text/javascript," + encodeURIComponent(source))).default;
  const fake = async url => new URL(url).pathname === "/auth/v1/user" ? new Response(JSON.stringify({ id: "u1" })) : new Response("[]");
  const limited = { ...env, API_RATE_LIMITER: { limit: async () => ({ success: false }) } };
  const real = globalThis.fetch;
  globalThis.fetch = fake;
  try {
    const post = route => worker.fetch(new Request("https://w.test" + route, { method: "POST", headers: { Authorization: "Bearer u1" }, body: "{}" }), limited);
    assert.equal((await post("/api/subscription")).status, 429);
    assert.equal((await post("/api/checkout")).status, 429);
    assert.equal((await post("/api/ai-entitlement")).status, 200);
  } finally { globalThis.fetch = real; }
});
