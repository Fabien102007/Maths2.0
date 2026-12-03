/* Bouton Paramètres de la page d'accueil : mêmes réglages d'affichage et de langue que l'application
   (préférences partagées par prefs.js). Les textes sont écrits en français et traduits par i18n.js. */
(() => {
  "use strict";
  const P = window.MathEvoPrefs;
  const toggle = document.getElementById("prefsToggle");
  const panel = document.getElementById("prefsPanel");
  if (!P || !toggle || !panel) return;

  const group = (name, label, options) =>
    '<fieldset><legend>' + label + '</legend><div class="prefs-options">' + options.map(([value, text]) =>
      '<label><input type="radio" name="pref-' + name + '" value="' + value + '"><span>' + text + '</span></label>').join("") + '</div></fieldset>';

  panel.innerHTML =
    '<div class="prefs-head"><h2 id="prefsTitle">Paramètres</h2><button type="button" id="prefsClose" aria-label="Fermer">×</button></div>' +
    '<label class="prefs-language"><span>Langue</span><select id="landingLanguage" data-no-i18n>' +
    Object.entries(P.LANGUAGES).map(([code, name]) => '<option value="' + code + '">' + name + '</option>').join("") + '</select></label>' +
    group("theme", "Thème", [["system", "Système"], ["light", "Clair"], ["dark", "Sombre"]]) +
    group("contrast", "Contraste", [["normal", "Normal"], ["high", "Renforcé"]]) +
    group("text", "Taille du texte", [["small", "Petite"], ["normal", "Normale"], ["large", "Grande"]]) +
    group("motion", "Animations", [["on", "Activées"], ["off", "Désactivées"]]) +
    '<a class="prefs-more" href="app.html#settings">Compte et données : tous les paramètres →</a>';

  const language = document.getElementById("landingLanguage");
  function sync() {
    const prefs = P.get();
    language.value = prefs.language;
    panel.querySelectorAll('input[type="radio"]').forEach(input => { input.checked = prefs[input.name.slice(5)] === input.value; });
  }
  function open(state) {
    panel.hidden = !state;
    toggle.setAttribute("aria-expanded", String(state));
    if (state) language.focus();
  }

  toggle.addEventListener("click", () => open(panel.hidden));
  document.getElementById("prefsClose").addEventListener("click", () => { open(false); toggle.focus(); });
  document.addEventListener("keydown", event => { if (event.key === "Escape" && !panel.hidden) { open(false); toggle.focus(); } });
  document.addEventListener("click", event => { if (!panel.hidden && !panel.contains(event.target) && !toggle.contains(event.target)) open(false); });
  panel.addEventListener("change", event => {
    const input = event.target;
    P.set(input === language ? { language: input.value } : { [input.name.slice(5)]: input.value });
  });
  P.onChange(sync);
  sync();
})();
