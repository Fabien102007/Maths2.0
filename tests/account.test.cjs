"use strict";
/* Exécute account.js avec un faux DOM et un faux Supabase : vérifie ce qui est réellement écrit. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const Store = require("../store.js");
const source = fs.readFileSync(path.resolve(__dirname, "..", "account.js"), "utf8");

async function run({ local, cloud, meta, changedDuringWrite = false }) {
  const data = new Map([["maths2_profile_v1", JSON.stringify({ firstName: "Test" })]]);
  if (local) data.set(Store.KEY, JSON.stringify(local));
  if (meta) data.set("maths2_sync_v1", JSON.stringify(meta));
  const writes = [], events = [];
  const element = () => ({ hidden: true, textContent: "", value: "", addEventListener() {}, focus() {} });
  const elements = { accountModal: element(), accountOpen: element(), accountStatus: element() };
  const session = { access_token: "jeton-fictif", user: { id: "user-1", email: "eleve@exemple.test", user_metadata: {} } };
  const table = {
    select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: cloud || null, error: null }) }) }),
    insert(row) { return { select: async () => { writes.push({ kind: "insert", row }); return { data: [{ updated_at: row.updated_at }], error: null }; } }; },
    update(row) {
      const filters = {};
      const chain = { eq(k, v) { filters[k] = v; return chain; }, select: async () => { writes.push({ kind: "update", row, filters }); return { data: changedDuringWrite ? [] : [{ updated_at: row.updated_at }], error: null }; } };
      return chain;
    }
  };
  const context = vm.createContext({
    console, setTimeout, clearTimeout, URLSearchParams, location: { search: "", hash: "" },
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
    localStorage: { getItem: k => data.has(k) ? data.get(k) : null, setItem: (k, v) => data.set(k, String(v)), removeItem: k => data.delete(k) },
    document: { getElementById: id => elements[id] || null, querySelectorAll: () => [], addEventListener() {}, dispatchEvent: e => events.push(e.type) },
    fetch: async () => new Response("{}", { status: 200 }),
    window: {
      MATHS2_CONFIG: { accountsEnabled: true, progressSyncEnabled: true, supabaseUrl: "https://sb.test", supabaseAnonKey: "publique", workerUrl: "" },
      MathEvoStore: Store,
      supabase: { createClient: () => ({ from: () => table, auth: { onAuthStateChange() {}, getSession: async () => ({ data: { session } }) } }) }
    }
  });
  vm.runInContext(source, context);
  await new Promise(resolve => setTimeout(resolve, 60));
  const saved = data.has(Store.KEY) ? JSON.parse(data.get(Store.KEY)) : null;
  return { saved, data, writes, events, message: elements.accountStatus.textContent };
}
const A = { solved: ["a"] }, B = { solved: ["b"] };

test("nouvel appareil : la progression en ligne est restaurée, rien n'est envoyé", async () => {
  const out = await run({ local: { streak: 1, updatedAt: new Date().toISOString() }, cloud: { state: A, updated_at: "t1" } });
  assert.deepEqual(out.saved.solved, ["a"]);
  assert.equal(out.writes.length, 0);
  assert.ok(out.events.includes("maths2:state-replaced"));
});

test("progressions différentes : aucun écrasement d'un côté ni de l'autre", async () => {
  const out = await run({ local: B, cloud: { state: A, updated_at: "t1" } });
  assert.deepEqual(out.saved.solved, ["b"]);
  assert.equal(out.writes.length, 0);
  assert.match(out.message, /Rien n'a été écrasé/);
});

test("seul l'appareil a changé : envoi conditionné à la version lue", async () => {
  const out = await run({ local: B, cloud: { state: A, updated_at: "t1" }, meta: { userId: "user-1", cloudUpdatedAt: "t1", fingerprint: Store.fingerprint(A) } });
  assert.equal(out.writes.length, 1);
  assert.equal(out.writes[0].filters.updated_at, "t1");
});

test("la version en ligne change pendant l'envoi : l'appareil ne se croit pas synchronisé", async () => {
  const meta = { userId: "user-1", cloudUpdatedAt: "t1", fingerprint: Store.fingerprint(A) };
  const out = await run({ local: B, cloud: { state: A, updated_at: "t1" }, meta, changedDuringWrite: true });
  assert.equal(out.data.get("maths2_sync_v1"), JSON.stringify(meta));
});

test("données d'un autre compte sur l'appareil : rien n'est envoyé", async () => {
  const out = await run({ local: B, cloud: null, meta: { userId: "autre", cloudUpdatedAt: "t0", fingerprint: "x" } });
  assert.equal(out.writes.length, 0);
});

test("la synchronisation reste désactivée dans la configuration publiée", () => {
  assert.match(fs.readFileSync(path.resolve(__dirname, "..", "config.js"), "utf8"), /progressSyncEnabled:false/);
});
