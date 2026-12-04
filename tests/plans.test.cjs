/* Les quatre formules, l'engagement de 12 mois et la suppression de compte. Stripe et Supabase sont simulés. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const source = fs.readFileSync(path.resolve(__dirname, "..", "backend", "worker.js"), "utf8");
const env = { SUPABASE_URL: "https://sb.test", SUPABASE_ANON_KEY: "a", SUPABASE_SERVICE_ROLE_KEY: "r", STRIPE_SECRET_KEY: "k", STRIPE_PRICE_MONTHLY: "price_mc", STRIPE_PRICE_MONTHLY_FLEX: "price_mf", STRIPE_PRICE_ANNUAL: "price_ac", STRIPE_PRICE_ANNUAL_FLEX: "price_af", STRIPE_WEBHOOK_SECRET: "s", APP_URL: "https://app.test/app.html" };
const now = () => Math.floor(Date.now() / 1000);
const subscription = (price, over = {}) => ({ id: "sub_1", status: "active", customer: "cus_1", metadata: { supabase_user_id: "u1" }, start_date: now(), cancel_at_period_end: false, current_period_end: now() + 86400 * 30, items: { data: [{ price: { id: price } }] }, ...over });

async function world({ sub, row, portals = [] } = {}) {
  const worker = (await import("data:text/javascript," + encodeURIComponent(source + "\n//" + Math.random()))).default;
  const calls = [];
  const reply = (data, status = 200) => new Response(JSON.stringify(data), { status });
  const fake = async (url, init = {}) => {
    const u = new URL(url), method = init.method || "GET";
    if (u.pathname === "/auth/v1/user") return reply({ id: "u1", email: "t@test.invalid" });
    if (u.host === "sb.test") {
      if (method === "DELETE") { calls.push({ method, path: u.pathname }); return new Response(null, { status: 204 }); }
      if (method === "POST") return reply([JSON.parse(init.body)]);
      return reply(row ? [row] : []);
    }
    if (method === "GET" && u.pathname === "/v1/billing_portal/configurations") return reply({ data: portals });
    if (method === "GET" && u.pathname.startsWith("/v1/customers/")) return reply({ id: "cus_1" });
    if (method === "GET" && (u.pathname === "/v1/subscriptions" || u.pathname === "/v1/checkout/sessions")) return reply({ data: [] });
    if (method === "GET") return sub ? reply(sub) : reply({}, 404);
    calls.push({ method, path: u.pathname, body: init.body ? Object.fromEntries(new URLSearchParams(init.body)) : null });
    return reply({ id: u.pathname.includes("configurations") ? "bpc_new" : "cus_new", url: "https://stripe.test" });
  };
  const call = async (route, body = {}, headers = { Authorization: "Bearer u1" }) => {
    const real = globalThis.fetch, log = console.error;
    globalThis.fetch = fake; console.error = () => {};
    try {
      const response = await worker.fetch(new Request("https://w.test" + route, { method: "POST", headers, body: typeof body === "string" ? body : JSON.stringify(body) }), env);
      return { status: response.status, ...(await response.json()) };
    } finally { globalThis.fetch = real; console.error = log; }
  };
  const hook = (type, object) => {
    const body = JSON.stringify({ type, data: { object } }), t = now();
    return call("/api/stripe-webhook", body, { "Stripe-Signature": "t=" + t + ",v1=" + crypto.createHmac("sha256", env.STRIPE_WEBHOOK_SECRET).update(t + "." + body).digest("hex") });
  };
  return { call, hook, calls, sent: suffix => calls.filter(c => c.path.endsWith(suffix)) };
}
const stored = (price, over = {}) => ({ stripe_customer_id: "cus_1", stripe_subscription_id: "sub_1", status: "active", price_id: price, ...over });

test("chaque formule envoie son propre tarif à Stripe", async () => {
  for (const [plan, price] of [["monthly_flex", "price_mf"], ["monthly_commit", "price_mc"], ["annual_flex", "price_af"], ["annual_commit", "price_ac"]]) {
    const w = await world();
    assert.equal((await w.call("/api/checkout", { plan })).status, 200, plan);
    assert.equal(w.sent("/checkout/sessions")[0].body["line_items[0][price]"], price, plan);
  }
});

test("une ancienne page ou une formule inconnue n'achète rien", async () => {
  for (const plan of ["monthly", "annual", undefined, "__proto__", "gratuit"]) {
    const w = await world();
    assert.equal((await w.call("/api/checkout", { plan })).status, 400, String(plan));
    assert.equal(w.calls.length, 0);
  }
});

test("annuel sans reconduction : l'arrêt est programmé à l'achat, pas pour les autres", async () => {
  for (const [price, expected] of [["price_af", 1], ["price_ac", 0], ["price_mf", 0], ["price_mc", 0]]) {
    const w = await world({ sub: subscription(price) });
    await w.hook("checkout.session.completed", { client_reference_id: "u1", subscription: "sub_1", customer: "cus_1" });
    const stops = w.sent("/subscriptions/sub_1");
    assert.equal(stops.length, expected, price);
    if (expected) assert.equal(stops[0].body.cancel_at_period_end, "true");
  }
});

test("engagement : résiliation masquée pendant 12 mois, puis rendue", async () => {
  const first = await world({ sub: subscription("price_mc"), row: stored("price_mc") });
  await first.call("/api/portal");
  assert.equal(first.sent("/billing_portal/configurations")[0].body["features[subscription_cancel][enabled]"], "false");
  assert.equal(first.sent("/billing_portal/sessions")[0].body.configuration, "bpc_new");
  const reused = await world({ sub: subscription("price_mc"), row: stored("price_mc"), portals: [{ id: "bpc_1", metadata: { mathevo: "committed" } }] });
  await reused.call("/api/portal");
  assert.equal(reused.sent("/billing_portal/configurations").length, 0);
  assert.equal(reused.sent("/billing_portal/sessions")[0].body.configuration, "bpc_1");
  for (const sub of [subscription("price_mc", { start_date: now() - 86400 * 400 }), subscription("price_mf")]) {
    const w = await world({ sub, row: stored("price_mc") });
    await w.call("/api/portal");
    assert.equal(w.sent("/billing_portal/sessions")[0].body.configuration, undefined);
  }
  const early = await world({ sub: subscription("price_mc"), row: stored("price_mc") });
  assert.equal((await early.call("/api/portal", { flow: "cancel" })).status, 409);
  assert.equal(early.sent("/billing_portal/sessions").length, 0);
  const broken = await world({ row: stored("price_mc") });
  assert.equal((await broken.call("/api/portal")).status, 500);
  assert.equal(broken.sent("/billing_portal/sessions").length, 0);
});

test("suppression de compte : confirmation exigée, jamais pendant un abonnement qui se renouvelle", async () => {
  const none = await world();
  assert.equal((await none.call("/api/account/delete", {})).status, 400);
  assert.equal(none.calls.length, 0);
  for (const sub of [subscription("price_mf"), subscription("price_mc", { cancel_at_period_end: true })]) {
    const w = await world({ sub, row: stored(sub.items.data[0].price.id) });
    assert.equal((await w.call("/api/account/delete", { confirm: "SUPPRIMER" })).status, 409);
    assert.equal(w.calls.length, 0);
  }
  const ending = await world({ sub: subscription("price_af", { cancel_at_period_end: true }), row: stored("price_af") });
  assert.equal((await ending.call("/api/account/delete", { confirm: "SUPPRIMER" })).status, 200);
  assert.deepEqual(ending.calls.map(c => c.method + " " + c.path), [
    "DELETE /v1/subscriptions/sub_1",
    "DELETE /rest/v1/beta_feedback", "DELETE /rest/v1/ai_message_usage", "DELETE /rest/v1/user_progress", "DELETE /rest/v1/user_subscriptions",
    "DELETE /auth/v1/admin/users/u1"
  ]);
});

test("protections : requêtes trop grosses et rafales refusées", async () => {
  const big = await world();
  assert.equal((await big.call("/api/checkout", { plan: "monthly_flex", note: "x".repeat(20000) })).status, 413);
  const w = await world();
  const statuses = [];
  for (let i = 0; i < 7; i++) statuses.push((await w.call("/api/checkout", { plan: "monthly_flex" })).status);
  assert.deepEqual(statuses.slice(-2), [429, 429]);
});
