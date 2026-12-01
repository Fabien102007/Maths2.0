/* Parcours de non-régression. Usage : servir le dépôt en local puis ouvrir /tests/e2e.html.
   Les appels à l'IA et au serveur de compte sont remplacés par des réponses fictives. */
(async () => {
  "use strict";
  const summary = document.getElementById("summary"), list = document.getElementById("results");
  // Ces tests effacent la progression : jamais ailleurs qu'en local.
  if (!["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) {
    summary.textContent = "Refusé : ces tests ne s'exécutent que sur un serveur local.";
    return;
  }
  const KEYS = ["maths4_studio_v1", "maths4_studio_v1__illisible", "maths4_studio_v1__avant_remplacement", "maths2_profile_v1", "maths2_sync_v1"];
  const original = KEYS.map(k => [k, localStorage.getItem(k)]);
  const frame = document.getElementById("app"), results = [], errors = [], aiCalls = [];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  let w, d, aiReply = "Réponse fictive.", aiFails = false;
  const q = s => d.querySelector(s), qq = s => [...d.querySelectorAll(s)];
  const state = () => JSON.parse(localStorage.getItem("maths4_studio_v1") || "{}");
  const view = () => q(".view.active")?.id.replace("view-", "");
  const nav = async name => { q('.nav-link[data-view="' + name + '"]').click(); await wait(200); };
  const check = (condition, message) => { if (!condition) throw new Error(message); };

  async function boot(hash = "", width = 1200) {
    frame.style.width = width + "px";
    await new Promise(resolve => { frame.onload = resolve; frame.src = "../app.html?run=" + Math.random() + hash; });
    w = frame.contentWindow; d = frame.contentDocument;
    w.addEventListener("error", e => errors.push(e.message));
    w.addEventListener("unhandledrejection", e => errors.push(String(e.reason)));
    const realError = w.console.error.bind(w.console);
    w.console.error = (...args) => { errors.push(args.map(String).join(" ")); realError(...args); };
    w.confirm = () => true;
    const realFetch = w.fetch.bind(w);
    w.fetch = (url, options) => {
      if (!String(url).includes("workers.dev")) return realFetch(url, options);
      aiCalls.push(JSON.parse(options?.body || "{}"));
      return aiFails ? Promise.reject(new Error("panne simulée")) : Promise.resolve(new w.Response(JSON.stringify({ reply: aiReply }), { status: 200 }));
    };
    await wait(900);
    const welcome = q("#welcomeModal"); if (welcome) welcome.hidden = true;
  }
  const premium = () => { w.Maths2Account = { isPremium: true, accessToken: "jeton-fictif", scheduleSync() {} }; };
  async function openExercise() {
    await nav("home"); q("#dailyStart").click(); await wait(500);
    // Sans profil adaptatif, le bouton ouvre la liste : on choisit alors un exercice comme un élève.
    if (!q("#selfAnswer")) {
      for (const selector of ["[data-ex-back-levels]", "[data-ex-level='L1']", "[data-ex-category='Analyse']", "[data-study-action='exercises']", "[data-ex-diff='Facile']", "#exerciseList [data-ex]"]) {
        q(selector)?.click(); await wait(200);
      }
      await wait(300);
    }
    check(q("#selfAnswer"), "aucun exercice ouvert");
  }
  async function attachProofPhoto() {
    const canvas = d.createElement("canvas"); canvas.width = 40; canvas.height = 40;
    const blob = await new Promise(r => canvas.toBlob(r, "image/png"));
    const transfer = new w.DataTransfer(); transfer.items.add(new w.File([blob], "copie.png", { type: "image/png" }));
    q("#proofPhoto").files = transfer.files; q("#proofPhoto").dispatchEvent(new w.Event("change")); await wait(500);
  }
  async function test(name, fn) {
    const before = errors.length;
    try {
      await fn();
      const added = errors.slice(before);
      check(!added.length, "erreurs de console : " + added.slice(0, 3).join(" | "));
      results.push({ name, ok: true });
    } catch (error) { results.push({ name, ok: false, detail: error.message }); }
    const item = document.createElement("li"), last = results.at(-1);
    item.className = last.ok ? "ok" : "ko";
    item.textContent = (last.ok ? "✓ " : "✗ ") + name + (last.detail ? " — " + last.detail : "");
    list.append(item);
  }

  KEYS.forEach(k => localStorage.removeItem(k));
  localStorage.setItem("maths2_profile_v1", JSON.stringify({ firstName: "Test", guest: true }));
  try {
    await test("démarrage sans erreur", async () => { await boot(); check(view() === "home", "vue " + view()); check(q("#dailyTitle").textContent.length > 5, "recommandation vide"); });

    await test("navigation : toutes les vues et adresse à jour", async () => {
      for (const name of ["courses", "exercises", "tutor", "visuals", "animations", "review", "progress", "home"]) {
        await nav(name); check(view() === name, name + " non affichée"); check(w.location.hash === "#" + name, "adresse " + w.location.hash);
      }
    });
    await test("navigation : Précédent et Suivant", async () => {
      await nav("courses"); await nav("review");
      w.history.back(); await wait(500); check(view() === "courses", "après Précédent : " + view());
      w.history.forward(); await wait(500); check(view() === "review", "après Suivant : " + view());
    });
    await test("navigation : un lien direct ouvre la vue", async () => { await boot("#progress"); check(view() === "progress", "vue " + view()); });

    await test("exercice : réponse, indice, correction et enregistrement", async () => {
      await openExercise();
      q("#hintBtn").click(); q("#solutionBtn").click(); await wait(200);
      q('.rating-btn[data-score="2"]').click(); await wait(200);
      const event = state().adaptive.events.at(-1);
      check(event.source === "exercise" && event.independent === false, "une réponse aidée doit être enregistrée comme aidée");
    });
    await test("brouillon : conservé même si la page est quittée aussitôt", async () => {
      await openExercise();
      const field = q("#selfAnswer"), id = state().adaptive && null;
      field.value = "brouillon-urgent"; field.dispatchEvent(new w.Event("input"));
      await boot();
      check(Object.values(state().drafts || {}).includes("brouillon-urgent"), "brouillon perdu" + (id || ""));
    });
    await test("le sélecteur de difficulté change la liste", async () => {
      await openExercise(); q("#exerciseBack").click(); await wait(200);
      const select = q("#exerciseDifficulty"); select.value = "Intermédiaire"; select.dispatchEvent(new w.Event("change")); await wait(300);
      const shown = qq("#exerciseList .difficulty").map(e => e.textContent);
      check(shown.length && shown.every(t => t === "Intermédiaire"), "liste : " + shown.join(","));
    });
    await test("exercices avancés verrouillés sans Premium", async () => {
      const select = q("#exerciseDifficulty"); select.value = "Avancé"; select.dispatchEvent(new w.Event("change")); await wait(300);
      check(q("#premiumUnlock"), "verrou absent"); check(!q("#exerciseList .exercise-item"), "exercices visibles");
    });

    await test("une photo de preuve ne part pas avec le tuteur", async () => {
      await openExercise(); premium(); await attachProofPhoto(); aiCalls.length = 0;
      await nav("tutor"); q("#chatInput").value = "question générale"; q("#sendChat").click(); await wait(500);
      check(aiCalls.length === 1 && !aiCalls[0].image, "image jointe au tuteur");
    });
    await test("une preuve part avec sa photo et sans l'historique", async () => {
      await openExercise(); await attachProofPhoto(); aiCalls.length = 0;
      q("#sendProofReview").click(); await wait(900);
      check(aiCalls.length === 1, "aucun envoi"); check(String(aiCalls[0].image).startsWith("data:image/"), "photo absente");
      check(aiCalls[0].messages.length === 1, "historique joint : " + aiCalls[0].messages.length);
    });
    await test("une photo jointe au tuteur ne part pas avec un examen", async () => {
      await nav("tutor"); const canvasPhoto = "x";
      const canvas = d.createElement("canvas"); canvas.width = 20; canvas.height = 20;
      const blob = await new Promise(r => canvas.toBlob(r, "image/png"));
      const transfer = new w.DataTransfer(); transfer.items.add(new w.File([blob], canvasPhoto + ".png", { type: "image/png" }));
      q("#tutorImage").files = transfer.files; q("#tutorImage").dispatchEvent(new w.Event("change")); await wait(500);
      aiCalls.length = 0; q("#startIntelligentExam").click(); await wait(900);
      check(aiCalls.length === 1 && !aiCalls[0].image, "photo envoyée avec la génération d'examen");
    });
    await test("panne IA : message d'erreur et bouton réactivé", async () => {
      aiFails = true; const before = errors.length;
      await nav("tutor"); q("#chatInput").value = "test"; q("#sendChat").click(); await wait(500);
      aiFails = false; errors.length = before;
      check(!q("#sendChat").disabled, "bouton bloqué"); check(q("#tutorStatus").textContent.includes("Échec"), "pas de message");
    });

    await test("deux onglets : une modification extérieure n'est pas écrasée", async () => {
      await boot();
      const external = state(); external.drafts = { ...(external.drafts || {}), "m4-1": "écrit-ailleurs" };
      localStorage.setItem("maths4_studio_v1", JSON.stringify(external));
      await wait(500); await nav("review"); await nav("home"); q("#adLevel").value = "L1"; q("#adLevel").dispatchEvent(new w.Event("change")); await wait(300);
      check(state().drafts["m4-1"] === "écrit-ailleurs", "modification de l'autre onglet perdue");
    });
    await test("profil désactivé : aucune tentative analysée", async () => {
      q("#adEnabled").click(); await wait(300);
      const events = state().adaptive.events.length, attempts = JSON.stringify(state().attempts);
      await openExercise(); q('.rating-btn[data-score="0"]').click(); await wait(200);
      check(state().adaptive.events.length === events && JSON.stringify(state().attempts) === attempts, "tentative enregistrée");
      await nav("home"); q("#adEnabled").click(); await wait(300);
    });
    await test("effacement du suivi complet, notes conservées", async () => {
      await openExercise(); const note = q("#exerciseNotebook .notebook-text"); note.value = "note-gardée"; note.dispatchEvent(new w.Event("input"));
      q('.rating-btn[data-score="1"]').click(); await wait(600); await nav("home"); q("#adErase").click(); await wait(400);
      const s = state();
      check(!s.adaptive.events.length && !Object.keys(s.attempts).length && !s.proofReviews.length && !s.diagnostic, "suivi restant");
      check(JSON.stringify(s.notes).includes("note-gardée"), "note effacée");
      check(localStorage.getItem("maths4_studio_v1__avant_remplacement") === null, "copie du suivi conservée");
    });

    await test("labo : les 14 visualisations et la diagonalisation s'affichent", async () => {
      await nav("visuals");
      const select = q("#labType"); q("#visualLibrary").hidden = true; q("#visualDetail").hidden = false; q("#diagSpecialLab").hidden = true; q("#genericVisualLab").hidden = false;
      const ids = [...select.options].map(o => o.value); check(ids.length === 14, "nombre : " + ids.length);
      for (const id of ids) { select.value = id; select.onchange(); await wait(180); check(q("#labCanvas").width > 0, id); }
      for (const tab of qq("[data-diag-tab]")) { tab.click(); await wait(100); }
    });
    await test("labo : parcours par les cartes et retour", async () => {
      await boot(); await nav("visuals");
      q('#visualThemes [data-visual-category="Analyse"]').click(); await wait(200);
      q("[data-visual-level]").click(); await wait(200); q("[data-visual-chapter]").click(); await wait(200); q("[data-visual-id]").click(); await wait(300);
      check(!q("#visualDetail").hidden, "détail non affiché"); q("#visualBackCards").click(); await wait(200);
      check(q("#visualDetail").hidden, "retour inopérant");
    });
    await test("cours : une fiche s'ouvre et mène à sa visualisation", async () => {
      await nav("courses"); q('#courseThemes [data-course-category="Analyse"]').click(); await wait(150); q('[data-course-level="L1"]').click(); await wait(150);
      q('[data-topic="limits"]').click(); await wait(500); check(q("#topicVisual"), "bouton absent"); q("#topicVisual").click(); await wait(400);
      check(view() === "visuals" && !q("#visualDetail").hidden, "visualisation non ouverte");
    });
    await test("révisions : une carte mémoire se retourne et s'évalue", async () => {
      await nav("review"); q('[data-review-category="Analyse"]').click(); await wait(150); q('[data-review-level="L1"]').click(); await wait(150);
      q('[data-review-mode="memorisation"]').click(); await wait(300); const before = state().reviewCount || 0;
      q("#flipCard").click(); q('#reviewCard [data-quality="3"]').click(); await wait(300); check(state().reviewCount === before + 1, "révision non comptée");
    });

    await test("sauvegarde illisible : copie conservée et application utilisable", async () => {
      frame.src = "about:blank"; await wait(300);
      localStorage.setItem("maths4_studio_v1", "{abîmé");
      await boot(); check(view() === "home", "application bloquée");
      check(localStorage.getItem("maths4_studio_v1__illisible") === "{abîmé", "copie absente");
    });

    for (const width of [375, 768]) {
      await test("affichage " + width + " px : aucune vue ne déborde", async () => {
        await boot("", width); const wide = [];
        const measure = name => { const extra = d.documentElement.scrollWidth - d.documentElement.clientWidth; if (extra > 1) wide.push(name + " +" + extra); };
        for (const name of ["home", "courses", "exercises", "tutor", "visuals", "animations", "review", "progress"]) { await nav(name); await wait(250); measure(name); }
        for (const name of ["exams", "colles"]) { w.location.hash = name; await wait(500); check(view() === name, name); measure(name); }
        await openExercise(); q("#solutionBtn").click(); await wait(600); measure("correction");
        check(!wide.length, wide.join(", "));
      });
    }
    await test("menu mobile : ouverture, choix d'une vue, fermeture", async () => {
      await boot("", 375); q("#mobileMenu").click(); await wait(200); check(q("#sidebar").classList.contains("open"), "menu fermé");
      await nav("review"); check(!q("#sidebar").classList.contains("open") && view() === "review", "menu resté ouvert");
    });
  } finally {
    frame.src = "about:blank";
    await wait(300);
    original.forEach(([k, v]) => v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v));
    const failed = results.filter(r => !r.ok);
    summary.textContent = results.length - failed.length + " réussis sur " + results.length + (failed.length ? " — " + failed.length + " échec(s)" : "");
    window.e2eReport = { total: results.length, failed };
  }
})();
