/* Traduction de l'interface. Les textes restent écrits en français dans l'application ; ce module les
   remplace à l'écran à partir du dictionnaire central de locales.js. Seule une phrase entière connue est
   traduite : les cours, exercices et messages de l'élève ne sont donc pas modifiés. */
(function (root) {
  "use strict";
  const ORDER = ["en", "es", "pt", "de", "it"];
  const NUMBER = /\d+(?:[.,]\d+)?/g;
  // Flèches et puces décoratives conservées autour du texte.
  const EDGES = /^([\s←✓✗✦◈⌘✳⟳·+＋↗→◐]*)([\s\S]*?)([\s→↗·…]*)$/;

  function buildIndex(rows) {
    const index = new Map();
    for (const row of rows) index.set(row[0].replace(NUMBER, "{n}"), row.slice(1));
    return index;
  }

  function lookup(text, column, index) {
    const normalized = text.replace(/\s+/g, " ");
    const numbers = normalized.match(NUMBER) || [];
    const found = index.get(normalized.replace(NUMBER, "{n}"));
    if (!found) return null;
    let n = 0;
    return found[column].replace(/\{n\}/g, () => numbers[n++] ?? "");
  }

  // D'abord la phrase entière, puis sans ses flèches et puces.
  function translate(text, language, index) {
    const column = ORDER.indexOf(language);
    const value = String(text);
    if (column < 0 || !value.trim()) return text;
    const lead = value.match(/^\s*/)[0], tail = value.match(/\s*$/)[0];
    const whole = lookup(value.trim(), column, index);
    if (whole !== null) return lead + whole + tail;
    const split = value.indexOf(" : ");
    if (split > 0) {
      const head = lookup(value.slice(0, split + 2).trim(), column, index);
      const rest = value.slice(split + 3).trim();
      if (head !== null) return lead + head + " " + (lookup(rest, column, index) ?? rest) + tail;
    }
    // Libellés « A · B » : traduits seulement si chaque partie est connue ou est un code de niveau.
    const parts = value.trim().split(" · ");
    if (parts.length > 1) {
      const done = parts.map(part => lookup(part, column, index) ?? (/^(L\d|Sup|\d+)$/.test(part) ? part : null));
      if (done.every(part => part !== null)) return lead + done.join(" · ") + tail;
    }
    const [, before, core, after] = value.match(EDGES);
    const found = core ? lookup(core, column, index) : null;
    return found === null ? text : before + found + after;
  }

  const api = { ORDER, buildIndex, translate };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.MathEvoI18n = api;
  const P = root.MathEvoPrefs, rows = root.MathEvoLocales;
  if (!root.document || !P || !rows) return;

  const index = buildIndex(rows);
  const ATTRIBUTES = ["placeholder", "title", "aria-label"];
  const SKIP = "script,style,textarea,code,pre,mjx-container,[data-no-i18n],.chat-message-content,.notebook-text";
  const seen = new WeakMap();
  let language = P.get().language;

  // Mémorise la source française : revenir au français ou changer de langue reste exact.
  function swap(holder, key, value, assign) {
    let record = seen.get(holder);
    if (!record) seen.set(holder, record = {});
    const entry = record[key];
    const source = entry && entry.shown === value ? entry.source : value;
    const shown = translate(source, language, index);
    record[key] = { source, shown };
    if (shown !== value) assign(shown);
  }

  function textNode(node) {
    if (!node.nodeValue.trim() || node.parentElement?.closest(SKIP)) return;
    swap(node, "text", node.nodeValue, value => { node.nodeValue = value; });
  }
  function attributes(element) {
    if (element.closest("[data-no-i18n],mjx-container")) return;
    for (const name of ATTRIBUTES) {
      const value = element.getAttribute(name);
      if (value) swap(element, name, value, next => element.setAttribute(name, next));
    }
  }
  function walk(node) {
    if (node.nodeType === 3) return textNode(node);
    if (node.nodeType !== 1) return;
    attributes(node);
    const walker = root.document.createTreeWalker(node, 5);
    for (let next = walker.nextNode(); next; next = walker.nextNode()) next.nodeType === 3 ? textNode(next) : attributes(next);
  }

  new root.MutationObserver(records => {
    for (const record of records) {
      if (record.type === "childList") record.addedNodes.forEach(walk);
      else if (record.type === "characterData") textNode(record.target);
      else attributes(record.target);
    }
  }).observe(root.document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRIBUTES });

  const nativeConfirm = root.confirm;
  root.confirm = message => nativeConfirm.call(root, translate(message, language, index));

  const titleFr = root.document.title;
  function retitle() { root.document.title = translate(titleFr, language, index); }

  P.onChange(prefs => {
    if (prefs.language === language) return;
    language = prefs.language;
    walk(root.document.body);
    retitle();
  });
  walk(root.document.body);
  retitle();
})(typeof globalThis !== "undefined" ? globalThis : this);
