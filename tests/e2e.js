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
    const fakeAnalysis = ["## LIGNES", "L1 | juste | aucun |", "L2 | fausse | calcul | Le calcul de cette ligne est faux (réponse fictive).", "## PREMIERE_ERREUR", "L2", "## EXPLICATION", "Explication fictive.", "## INDICE_1", "Indice fictif ?", "## INDICE_2", "Autre indice.", "## CORRECTION", "SOLUTION-FICTIVE", "## REDACTION", "Remarque.", "## PROFIL", '{"verdict":"erronee","confiance":"haute","types_erreur":["calcul"]}'].join("\n");
    const edit = value => { const area = q("#proofTranscript"); area.value = value; area.dispatchEvent(new w.Event("input")); };
    await test("Proof étape 1 : la photo part seule, pour retranscription, sans historique", async () => {
      await openExercise(); await attachProofPhoto(); aiCalls.length = 0;
      aiReply = "## TRANSCRIPTION\nL1 : Soit $x>0$.\nL2 : alors [ambigu : 2x ou 2z] $>0$";
      q("#sendProofReview").click(); await wait(900);
      check(aiCalls.length === 1, "envois : " + aiCalls.length); check(String(aiCalls[0].image).startsWith("data:image/"), "photo absente");
      check(aiCalls[0].messages.length === 1, "historique joint"); check(aiCalls[0].text.includes("N'évalue rien"), "consigne de retranscription absente");
      check(!q("#proofConfirm").hidden && q("#proofTranscript").value.includes("[ambigu"), "retranscription non affichée");
      check(q("#proofConfirm .proof-photo"), "photo non affichée pour comparaison");
    });
    await test("Proof : impossible d'analyser avec un doute de lecture ou sans confirmation", async () => {
      q("#proofCertify").click(); await wait(150); check(q("#proofAnalyse").disabled, "analyse possible malgré le doute");
      edit("Soit $x>0$.\nalors $2x<0$"); await wait(150); check(q("#proofAnalyse").disabled, "confirmation non redemandée après modification");
      q("#proofCertify").click(); await wait(150); check(!q("#proofAnalyse").disabled, "bouton bloqué");
    });
    await test("Proof : la retranscription en cours survit à un rechargement", async () => {
      await boot(); premium(); await openExercise();
      const saved = Object.keys(state().proofDrafts || {}); check(saved.length === 1, "brouillon perdu");
      check(!JSON.stringify(state().proofDrafts).includes("data:image"), "photo enregistrée");
    });
    await test("Proof étape 2 : seul le texte confirmé est analysé, ligne par ligne", async () => {
      const id = Object.keys(state().proofDrafts)[0];
      if (!q("#proofTranscript")) { q("#exerciseBack").click(); await wait(200); q('#exerciseList [data-ex="' + id + '"]')?.click(); await wait(500); }
      check(q("#proofTranscript"), "panneau absent"); aiCalls.length = 0; aiReply = fakeAnalysis;
      const events = state().adaptive.events.length;
      q("#proofCertify").click(); await wait(150); q("#proofAnalyse").click(); await wait(1200);
      check(aiCalls.length === 1 && !aiCalls[0].image, "image jointe à l'analyse"); check(aiCalls[0].text.includes("L2 : alors $2x<0$"), "texte confirmé absent");
      check(qq("#proofReport .proof-line").length === 2, "analyse par ligne absente"); check(q("#proofReport .proof-first b").textContent === "L2", "première erreur non mise en évidence");
      check(!q("#proofReport").textContent.includes("SOLUTION-FICTIVE"), "correction visible trop tôt");
      check(state().adaptive.events.length === events, "profil modifié sans confirmation");
    });
    await test("Proof : indices puis correction à la demande, puis confirmation", async () => {
      q("#proofReport [data-proof-hint]").click(); q("#proofReport [data-proof-solution]").click(); await wait(300);
      check(q("#proofReport").textContent.includes("SOLUTION-FICTIVE"), "correction absente");
      const events = state().adaptive.events.length; q("#proofReport [data-proof-accept]").click(); await wait(300);
      check(state().adaptive.events.length >= events && state().adaptive.events.at(-1).source === "proof", "non enregistré");
    });
    await test("Proof : « l'IA a mal lu » ramène au texte sans toucher au profil", async () => {
      const events = JSON.stringify(state().adaptive.events); q("#proofReport [data-proof-misread]").click(); await wait(500);
      check(q("#proofTranscript")?.value.includes("2x<0"), "texte non repris"); check(JSON.stringify(state().adaptive.events) === events, "profil modifié");
      q("#proofDiscard").click(); await wait(200); check(q("#proofConfirm").hidden, "abandon inopérant");
    });
    await test("Proof : réponse contradictoire affichée comme non retenue", async () => {
      q("#selfAnswer").value = "ligne un\nligne deux"; q("#selfAnswer").dispatchEvent(new w.Event("input")); aiCalls.length = 0;
      q("#sendProofReview").click(); await wait(300); check(aiCalls.length === 0, "texte envoyé avant confirmation");
      aiReply = fakeAnalysis.replace('"erronee"', '"valide"'); q("#proofCertify").click(); await wait(150); q("#proofAnalyse").click(); await wait(1200);
      check(q("#proofReport").textContent.includes("Analyse non retenue") && !q("#proofReport [data-proof-accept]"), "verdict contradictoire accepté");
    });
    await test("tuteur : niveau, paliers d'indices et solution sur demande", async () => {
      aiReply = "Réponse fictive."; await nav("tutor"); q("#clearChat").click(); aiCalls.length = 0;
      q("#chatInput").value = "je ne comprends pas la continuité"; q("#sendChat").click(); await wait(600);
      check(aiCalls[0].text.includes("Palier 0") && aiCalls[0].text.includes("Extrait du cours MathEvo « Continuité »"), "consignes initiales");
      q("#tutorHint").click(); await wait(600); check(aiCalls[1].text.includes("Palier 1"), "palier 1");
      q("#tutorHint").click(); await wait(600); check(aiCalls[2].text.includes("Palier 2"), "palier 2");
      w.confirm = () => false; q("#tutorSolution").click(); await wait(300); check(aiCalls.length === 3, "solution envoyée sans confirmation");
      w.confirm = () => true; q("#tutorSolution").click(); await wait(600); check(aiCalls[3].text.includes("demande explicitement la solution"), "solution");
      q("#chatInput").value = "autre question"; q("#sendChat").click(); await wait(600); check(!aiCalls[4].text.includes("demande explicitement la solution"), "mode solution resté actif");
    });
    await test("cours : les 26 fiches affichent démonstrations en étapes et contre-exemples sans formule cassée", async () => {
      await boot(); const problems = [];
      for (const t of w.TOPICS) {
        await nav("courses"); const input = q("#courseSearch"); input.value = t.title; input.dispatchEvent(new w.Event("input")); await wait(60);
        const item = q('[data-topic="' + t.id + '"]'); if (!item) { problems.push(t.id + " introuvable"); continue; }
        item.click(); await wait(450);
        const detail = q("#courseDetail"); qq("#courseDetail details").forEach(x => x.open = true);
        const cards = qq("#courseDetail .theorem-card").length, expected = t.theorems.length;
        if (cards !== expected) problems.push(t.id + " : " + cards + "/" + expected + " théorèmes");
        if (qq("#courseDetail ol.proof-steps").length !== expected) problems.push(t.id + " : étapes");
        if (!detail.querySelector(".lesson-counter")) problems.push(t.id + " : contre-exemples");
        if (detail.querySelector("mjx-merror, [data-mjx-error]")) problems.push(t.id + " : formule en erreur");
        const copy = detail.cloneNode(true); copy.querySelectorAll("mjx-container").forEach(n => n.remove());
        if (/\\[a-zA-Z]{2,}|\$/.test(copy.textContent)) problems.push(t.id + " : LaTeX brut « " + copy.textContent.match(/.{0,20}(\\[a-zA-Z]{2,}|\$).{0,20}/)[0] + " »");
      }
      check(!problems.length, problems.slice(0, 8).join(" ; "));
    });
    await test("nouveaux exercices : énoncé, indices et correction rendus", async () => {
      const problems = []; await boot(); premium();
      for (const e of w.EXERCISES.filter(x => x.id.startsWith("adv-"))) {
        await nav("courses"); const input = q("#courseSearch"); const t = w.TOPICS.find(x => x.id === e.topic); input.value = t.title; input.dispatchEvent(new w.Event("input")); await wait(40);
        q('[data-topic="' + t.id + '"]').click(); await wait(150); q("#topicExercise").click(); await wait(200);
        q("#exerciseBack")?.click(); await wait(100);
        const select = q("#exerciseDifficulty"); select.value = "Avancé"; select.dispatchEvent(new w.Event("change")); await wait(150);
        const button = q('#exerciseList [data-ex="' + e.id + '"]'); if (!button) { problems.push(e.id + " absent de la liste"); continue; }
        button.click(); await wait(450); q("#hintBtn").click(); q("#hintBtn").click(); q("#solutionBtn").click(); await wait(500);
        const box = q("#exerciseDetail");
        if (box.querySelector("mjx-merror, [data-mjx-error]")) problems.push(e.id + " : formule en erreur");
        const copy = box.cloneNode(true); copy.querySelectorAll("mjx-container, textarea").forEach(n => n.remove());
        const left = copy.querySelector(".question-box").textContent + copy.querySelector("#solutionBox").textContent;
        if (/\\[a-zA-Z]{2,}|\$/.test(left)) problems.push(e.id + " : LaTeX brut");
      }
      check(!problems.length, problems.slice(0, 8).join(" ; "));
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
    await test("affichage 375 px : les 26 fiches de cours, démonstrations ouvertes, ne débordent pas", async () => {
      await boot("", 375); const wide = [];
      for (const t of w.TOPICS) {
        await nav("courses"); const input = q("#courseSearch"); input.value = t.title; input.dispatchEvent(new w.Event("input")); await wait(60);
        q('[data-topic="' + t.id + '"]').click(); await wait(350); qq("#courseDetail details").forEach(x => x.open = true); await wait(300);
        const extra = d.documentElement.scrollWidth - d.documentElement.clientWidth; if (extra > 1) wide.push(t.id + " +" + extra);
      }
      check(!wide.length, wide.join(", "));
    });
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
