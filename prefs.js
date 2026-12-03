/* Préférences d'affichage et de langue. Chargé dans <head>, avant le premier rendu, pour éviter
   un éclair du mauvais thème. Aucune donnée sensible : uniquement des choix d'affichage. */
(function (root) {
  "use strict";
  const KEY = "mathevo_prefs_v1";
  const LANGUAGES = { fr: "Français", en: "English", es: "Español", pt: "Português", de: "Deutsch", it: "Italiano" };
  const CHOICES = { theme: ["system", "light", "dark"], contrast: ["normal", "high"], text: ["small", "normal", "large"], motion: ["on", "off"], language: Object.keys(LANGUAGES) };
  const DEFAULTS = { theme: "dark", contrast: "normal", text: "normal", motion: "on", language: "fr", updatedAt: 0 };

  function detectLanguage(list) {
    for (const tag of list || []) {
      const code = String(tag).slice(0, 2).toLowerCase();
      if (code in LANGUAGES) return code;
    }
    return "fr";
  }

  function sanitize(value, base) {
    const out = { ...(base || DEFAULTS) };
    if (value && typeof value === "object") {
      for (const key of Object.keys(CHOICES)) if (CHOICES[key].includes(value[key])) out[key] = value[key];
      if (Number.isFinite(value.updatedAt) && value.updatedAt >= 0) out.updatedAt = value.updatedAt;
    }
    return out;
  }

  const api = { KEY, LANGUAGES, CHOICES, DEFAULTS, detectLanguage, sanitize };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (!root.document) return;

  const read = key => { try { return root.localStorage.getItem(key); } catch (error) { return null; } };
  let stored = null;
  try { stored = JSON.parse(read(KEY)); } catch (error) { /* préférences illisibles : valeurs par défaut */ }
  // La langue du navigateur ne sert qu'à une première visite : un élève déjà installé reste en français.
  const returning = read("maths4_studio_v1") !== null || read("maths2_profile_v1") !== null;
  let current = sanitize(stored, { ...DEFAULTS, language: stored || returning ? "fr" : detectLanguage(root.navigator.languages || [root.navigator.language]) });

  const media = query => root.matchMedia ? root.matchMedia(query) : { matches: false };
  const lightSystem = media("(prefers-color-scheme: light)"), reduced = media("(prefers-reduced-motion: reduce)");
  const listeners = [];

  function apply() {
    const html = root.document.documentElement;
    const theme = current.theme === "system" ? (lightSystem.matches ? "light" : "dark") : current.theme;
    html.dataset.theme = theme;
    html.dataset.contrast = current.contrast;
    html.dataset.text = current.text;
    html.dataset.motion = current.motion === "off" || reduced.matches ? "off" : "on";
    html.lang = current.language;
    const meta = root.document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === "light" ? "#f4f6fd" : "#0b1020";
  }

  function write() {
    try { root.localStorage.setItem(KEY, JSON.stringify(current)); return true; }
    catch (error) { return false; }
  }

  // origin : "user" (à enregistrer aussi sur le compte) ou "account" (reçu du compte).
  function set(patch, origin) {
    const next = sanitize({ ...current, ...patch }, current);
    if (origin !== "account") next.updatedAt = Date.now();
    current = next;
    apply();
    const saved = write();
    listeners.forEach(listener => listener({ ...current }, origin || "user"));
    return saved;
  }

  Object.assign(api, {
    get: () => ({ ...current }),
    set,
    onChange: listener => listeners.push(listener),
    scrollBehavior: () => root.document.documentElement.dataset.motion === "off" ? "auto" : "smooth"
  });
  root.MathEvoPrefs = api;
  apply();
  write();
  lightSystem.addEventListener?.("change", apply);
  reduced.addEventListener?.("change", apply);
  // Un autre onglet a changé les réglages.
  root.addEventListener("storage", event => {
    if (event.key !== KEY || !event.newValue) return;
    try { current = sanitize(JSON.parse(event.newValue), current); apply(); listeners.forEach(l => l({ ...current }, "tab")); } catch (error) { /* ignoré */ }
  });
})(typeof globalThis !== "undefined" ? globalThis : this);
