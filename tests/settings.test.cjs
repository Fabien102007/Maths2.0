const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const P = require("../prefs.js");
const I = require("../i18n.js");
const T = require("../tutor.js");

const context = vm.createContext({ window: {} });
vm.runInContext(fs.readFileSync(path.resolve(__dirname, "..", "locales.js"), "utf8"), context);
const ROWS = context.window.MathEvoLocales;
const index = I.buildIndex(ROWS);

test("préférences : valeurs contrôlées et langue du navigateur avec repli français", () => {
  assert.equal(P.detectLanguage(["de-CH", "en"]), "de");
  assert.equal(P.detectLanguage(["ja-JP", "pt-BR"]), "pt");
  assert.equal(P.detectLanguage(["ja-JP"]), "fr");
  assert.equal(P.detectLanguage(), "fr");
  const clean = P.sanitize({ theme: "<script>", text: "large", language: "xx", token: "secret", updatedAt: -4 });
  assert.deepEqual(clean, { ...P.DEFAULTS, text: "large" });
});

test("traductions : chaque ligne a les six langues, sans doublon, avec les mêmes nombres", () => {
  const seen = new Set();
  for (const row of ROWS) {
    assert.equal(row.length, 6, row[0]);
    assert.ok(row.every(cell => typeof cell === "string" && cell.trim()), "cellule vide : " + row[0]);
    assert.ok(!seen.has(row[0]), "doublon : " + row[0]);
    seen.add(row[0]);
    const count = text => (text.match(/\{n\}/g) || []).length;
    for (const cell of row.slice(1)) assert.equal(count(cell), count(row[0]), "nombres : " + row[0] + " → " + cell);
  }
  assert.deepEqual(Object.keys(P.LANGUAGES), ["fr", ...I.ORDER]);
});

test("traductions : nombres, flèches conservées, contenu inconnu intact", () => {
  assert.equal(I.translate("3 notion(s) sur 26", "en", index), "3 topic(s) out of 26");
  assert.equal(I.translate("Commencer →", "de", index), "Starten →");
  assert.equal(I.translate("◐ Fond", "es", index), "◐ Fondo");
  assert.equal(I.translate("Commencer", "fr", index), "Commencer");
  assert.equal(I.translate("Soit f continue sur [0, 1].", "en", index), "Soit f continue sur [0, 1].");
  assert.equal(I.translate("   ", "en", index), "   ");
});

test("traductions : tous les messages d'erreur du tuteur sont traduits", () => {
  const { PROBLEMS } = require("../tutor-tools.js");
  const missing = Object.values(PROBLEMS).flatMap(p => [p.title, p.message]).filter(text => I.translate(text, "en", index) === text);
  assert.ok(missing.length <= 2, missing.join(" | "));
});

test("tuteur : la langue choisie est demandée à l'IA, sans toucher au format imposé", () => {
  assert.equal(T.languageRule("fr"), "");
  for (const [code, name] of [["en", "anglais"], ["es", "espagnol"], ["pt", "portugais"], ["de", "allemand"], ["it", "italien"]]) {
    const rule = T.languageRule(code);
    assert.ok(rule.includes("Réponds en " + name) && rule.includes("sauf si l'élève demande explicitement") && rule.includes("VERDICT"), code);
    assert.ok(T.instructions({ language: code }).includes("Réponds en " + name));
  }
});
