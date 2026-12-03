/* Page Paramètres. Les textes sont écrits en français : i18n.js les traduit comme le reste de l'interface.
   Les actions de compte et de données réutilisent les boutons existants. */
(() => {
  "use strict";
  const P = window.MathEvoPrefs;
  const host = document.getElementById("settingsRoot");
  if (!P || !host) return;
  const $ = selector => document.querySelector(selector);
  let status = "";

  const group = (name, label, options) => {
    const current = P.get()[name];
    return '<fieldset class="setting-group"><legend>' + label + '</legend><div class="setting-options">' + options.map(([value, text]) =>
      '<label class="setting-option"><input type="radio" name="pref-' + name + '" value="' + value + '"' + (current === value ? " checked" : "") + '><span>' + text + '</span></label>').join("") + '</div></fieldset>';
  };
  const panel = (id, title, body) => '<section class="panel setting-panel" data-setting="' + id + '" aria-labelledby="set-' + id + '"><h2 id="set-' + id + '">' + title + '</h2>' + body + '</section>';
  const button = (action, text, style) => '<button type="button" class="btn ' + (style || "ghost") + '" data-action="' + action + '">' + text + '</button>';

  function render() {
    const account = window.Maths2Account;
    const signed = !!account?.accessToken;
    const languages = Object.entries(P.LANGUAGES).map(([code, name]) => '<option value="' + code + '"' + (P.get().language === code ? " selected" : "") + '>' + name + '</option>').join("");
    host.innerHTML =
      panel("appearance", "Apparence",
        group("theme", "Thème", [["system", "Système"], ["light", "Clair"], ["dark", "Sombre"]]) +
        group("contrast", "Contraste", [["normal", "Normal"], ["high", "Renforcé"]]) +
        group("text", "Taille du texte", [["small", "Petite"], ["normal", "Normale"], ["large", "Grande"]]) +
        group("motion", "Animations", [["on", "Activées"], ["off", "Désactivées"]]) +
        '<p class="subtle">Si ton appareil demande de réduire les animations, elles restent désactivées.</p>' +
        button("background", "Choisir le fond")) +
      panel("language", "Langue",
        '<label class="setting-select">Langue de l’interface<select id="prefLanguage" data-no-i18n>' + languages + '</select></label>' +
        '<p class="subtle">Le tuteur IA et les textes générés utilisent aussi cette langue, sauf si tu en demandes une autre.</p>' +
        (P.get().language === "fr" ? "" : '<p class="setting-note">Les titres et énoncés des exercices sont traduits. Les cours, indices, corrections, flashcards et l’intérieur du laboratoire restent en français.</p>')) +
      panel("account", "Compte",
        (signed
          ? '<p><b>Connecté</b> <span data-no-i18n></span></p><div class="setting-actions">' + button("account", "Gérer mon compte") + button("signout", "Se déconnecter") + '</div>'
          : '<p><b>Mode invité</b></p><p class="subtle">Tes réglages et ta progression restent sur cet appareil.</p><div class="setting-actions">' + button("account", "Se connecter ou créer un compte", "primary") + '</div>')) +
      panel("notifications", "Notifications",
        '<p class="subtle">MathEvo n’envoie pas encore de notifications : il n’y a donc rien à régler.</p>') +
      panel("data", "Sauvegarde et données",
        '<p class="subtle">' + (signed ? "Tes réglages sont enregistrés sur cet appareil et dans ton compte." : "Tes réglages sont enregistrés sur cet appareil.") + ' La progression n’est pas synchronisée entre appareils.</p>' +
        '<p class="setting-status" role="status">' + status + '</p>' +
        '<div class="setting-actions">' + button("export", "Exporter ma progression") + button("reset", "Réinitialiser ma progression") + '</div>');
    const email = host.querySelector('[data-setting="account"] [data-no-i18n]');
    if (email) email.textContent = account.email || "";
    host.querySelectorAll('input[type="radio"]').forEach(input => input.onchange = () => change({ [input.name.slice(5)]: input.value }));
    $("#prefLanguage").onchange = event => change({ language: event.target.value });
    const actions = {
      background: () => $("#themeOpen")?.click(),
      account: () => $("#accountOpen")?.click(),
      signout: () => { if (confirm("Te déconnecter de ton compte sur cet appareil ?")) $("#accountSignOut")?.click(); },
      export: () => $("#exportData")?.click(),
      reset: () => $("#resetData")?.click()
    };
    host.querySelectorAll("[data-action]").forEach(b => b.onclick = actions[b.dataset.action]);
  }

  function change(patch) {
    if (!P.set(patch)) {
      status = "Enregistrement impossible sur cet appareil : le réglage sera perdu à la fermeture.";
      render();
    }
  }

  // Le compte reçoit les réglages après une courte pause ; en cas d'échec, ils restent sur l'appareil.
  let timer = null;
  function pushToAccount(prefs) {
    clearTimeout(timer);
    if (!window.Maths2Account?.accessToken || !window.Maths2Account.savePreferences) return;
    timer = setTimeout(async () => {
      try {
        await window.Maths2Account.savePreferences(prefs);
        status = "Réglages enregistrés dans ton compte.";
      } catch (error) {
        status = "Réglages gardés sur cet appareil : l’enregistrement dans ton compte a échoué.";
        const toast = $("#toast");
        if (toast) { toast.textContent = status; toast.classList.add("show"); setTimeout(() => toast.classList.remove("show"), 3500); }
      }
      render();
    }, 700);
  }

  P.onChange((prefs, origin) => {
    status = "";
    const focused = document.activeElement?.closest?.("#settingsRoot") ? [document.activeElement.name || document.activeElement.id, document.activeElement.value] : null;
    render();
    if (focused) (host.querySelector('[name="' + focused[0] + '"][value="' + focused[1] + '"]') || document.getElementById(focused[0]))?.focus();
    if (origin === "user") pushToAccount(prefs);
  });
  // À la connexion, le réglage le plus récent l'emporte.
  document.addEventListener("maths2:preferences", event => {
    const remote = event.detail, local = P.get();
    if (remote && Number(remote.updatedAt) > local.updatedAt) P.set(remote, "account");
    else if (local.updatedAt && (!remote || local.updatedAt > Number(remote.updatedAt || 0))) pushToAccount(local);
  });
  document.addEventListener("maths2:subscription-updated", render);
  render();
})();
