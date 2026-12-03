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
  const KEYS = ["maths4_studio_v1", "maths4_studio_v1__illisible", "maths4_studio_v1__avant_remplacement", "maths2_profile_v1", "maths2_sync_v1", "mathevo_prefs_v1"];
  const original = KEYS.map(k => [k, localStorage.getItem(k)]);
  const frame = document.getElementById("app"), results = [], errors = [], aiCalls = [];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  let w, d, aiReply = "Réponse fictive.", aiFails = false, aiStatus = 200, aiError = "";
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
      return aiFails ? Promise.reject(new Error("panne simulée")) : Promise.resolve(new w.Response(JSON.stringify(aiStatus === 200 ? { reply: aiReply } : { error: aiError }), { status: aiStatus }));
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
  const only = new URLSearchParams(location.search).get("only");
  async function test(name, fn) {
    if (only && !name.startsWith(only)) return;
    const before = errors.length;
    try {
      await fn();
      // Avis du navigateur quand une transition visuelle entre deux pages est abandonnée par un rechargement rapide du test.
      const added = errors.slice(before).filter(message => !/Transition was skipped/.test(message));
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
      for (const name of ["courses", "exercises", "tutor", "visuals", "review", "progress", "home"]) {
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
      premium(); aiReply = "Réponse fictive."; await nav("tutor"); q("#clearChat").click(); aiCalls.length = 0;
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
    await test("phase 5 : la recommandation affiche ses raisons et son accompagnement", async () => {
      await boot(); await nav("home");
      check(qq("#dailyWhy .ad-factors li").length >= 1, "aucune raison affichée"); check(qq("#dailyMeta span").length === 4, "type et accompagnement absents");
      for (const name of ["next", "reviews", "goals"]) check(q('[data-ad-card="' + name + '"]'), "carte absente : " + name);
    });
    await test("phase 5 : ajouter puis retirer un objectif, avec échéance", async () => {
      const add = q("#adGoalAdd"); add.value = "eigenvalues"; add.dispatchEvent(new w.Event("change")); await wait(400);
      check(state().adaptive.goals.topics[0] === "eigenvalues" && q(".ad-goal").textContent.includes("prérequis"), "objectif non enregistré");
      const date = q("#adGoalDate"); date.value = "2030-01-01"; date.dispatchEvent(new w.Event("change")); await wait(400);
      await boot(); check(state().adaptive.goals.date === "2030-01-01" && q("#adGoalDate").value === "2030-01-01", "échéance perdue au rechargement");
      q("[data-ad-goal-remove]").click(); await wait(400); check(!state().adaptive.goals.topics.length, "objectif non retiré");
    });
    await test("phase 5 : la file de travail ouvre l'exercice annoncé", async () => {
      const button = q('[data-ad-card="next"] [data-ad-exercise]'); check(button, "file vide"); button.click(); await wait(500);
      check(view() === "exercises" && q("#selfAnswer") && q(".ad-support"), "exercice ou accompagnement absent");
    });
    await test("phase 5 : le temps affiché est mesuré et enregistré avec la tentative", async () => {
      await wait(11000); q('.rating-btn[data-score="0"]').click(); await wait(300);
      const event = state().adaptive.events.at(-1); check(event.durationSec >= 10 && event.durationSec <= 30, "durée : " + event.durationSec);
    });
    await test("phase 5 : fiche de compétence avec erreurs, temps, stabilité et prochaine révision", async () => {
      const box = q("#errorTypePanel"); box.querySelector('input[value="hypothese"]').click(); box.querySelector("button").click(); await wait(300);
      check(state().adaptive.events.at(-1).errorTags.includes("hypothese"), "cause non enregistrée");
      await nav("progress"); const worked = w.TOPICS.find(t => t.id === state().adaptive.events.at(-1).competencyId).title; const card = qq("#masteryList .ad-mastery").find(x => x.querySelector("summary b").textContent === worked)?.querySelector(".ad-profile"); check(card, "fiche absente : " + worked);
      for (const text of ["Hypothèse oubliée", "Temps médian", "Stabilité", "Prochaine révision", "Confiance"]) check(card.textContent.includes(text), "manque : " + text);
    });
    await test("phase 5 : en autonomie, le premier indice demande une confirmation", async () => {
      await boot(); const s = state(), now = Date.now(), pick = w.EXERCISES.filter(e => e.topic === "limits" && e.difficulty !== "Avancé").slice(0, 2);
      s.adaptive.events = pick.map((e, i) => ({ competencyId: "limits", itemId: e.id, correct: true, independent: true, hintLevel: 0, errorTags: [], source: "exercise", difficulty: e.difficulty, timestamp: new Date(now - 1000 + i).toISOString() }));
      localStorage.setItem("maths4_studio_v1", JSON.stringify(s)); await boot(); await openExercise();
      const other = w.EXERCISES.find(e => e.topic === "limits" && e.difficulty === "Facile" && !pick.includes(e));
      q("#exerciseBack").click(); await wait(200); await nav("courses"); await nav("progress"); await nav("home");
      q('[data-ad-course="limits"]')?.click(); await wait(400); q("#courseDetail [data-ex], #courseDetail #topicPractice")?.click();
      if (!q(".ad-support-autonomy")) { await nav("exercises"); q('#exerciseList [data-ex="' + (other || pick[0]).id + '"]')?.click(); await wait(400); }
      check(q(".ad-support-autonomy, .ad-support-transfer"), "mode autonomie non affiché : " + q(".ad-support")?.textContent);
      q("#hintBtn").click(); await wait(100); check(q("#hintBox").hidden, "indice affiché sans confirmation");
      q("#hintBtn").click(); await wait(200); check(!q("#hintBox").hidden, "indice inaccessible");
      s.adaptive.events = []; await boot();
    });
    await test("phase 5 : tableau de bord et fiches sans débordement à 375 px", async () => {
      await boot("", 375); await nav("home"); qq("#adaptiveCockpit details").forEach(x => x.open = true); await wait(200);
      check(d.documentElement.scrollWidth - d.documentElement.clientWidth <= 1, "accueil déborde");
      await nav("progress"); qq("#masteryList details").forEach(x => x.open = true); await wait(200);
      check(d.documentElement.scrollWidth - d.documentElement.clientWidth <= 1, "progression déborde"); await boot();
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

    /* ---------- Labo visuel ---------- */
    let lab;
    async function openLab() {
      await nav("visuals");
      for (let n = 0; n < 60 && !w.MathEvoLabInstance; n++) await wait(100);
      lab = w.MathEvoLabInstance; check(lab, "labo non chargé"); await wait(200);
      // Le navigateur suspend requestAnimationFrame dans un panneau masqué : on le remplace pour tester l'animation.
      w.requestAnimationFrame = callback => w.setTimeout(() => callback(w.performance.now()), 16);
      w.cancelAnimationFrame = id => w.clearTimeout(id);
    }
    const picture = () => { lab.flush(); return lab.canvas.toDataURL() + "|" + q("#labInfo").dataset.html + "|" + q("#labStatus").textContent; };
    const readable = () => q("#labInfo").textContent + " " + q("#labStatus").textContent + " " + (q("#labInfo").dataset.html || "");
    const badText = () => /NaN|undefined|Infinity|\[object/.test(readable());
    const input = (element, value, type) => { element.value = value; element.dispatchEvent(new w.Event(type || "input", { bubbles: true })); };
    const control = key => q('[data-control="' + key + '"]');
    const definition = key => lab.current.controls.find(c => c.key === key);
    // Contrôles qui n'agissent que dans une situation précise : on l'installe avant de les tester.
    const prerequisites = { "taylor.radius": { kind: "log" }, "fourier.A": { kind: "exponential" }, "series.p": { kind: "riemann" }, "limit.epsilon": {}, "explorer.b": {}, "eigen.lines": {} };

    await test("labo : catalogue, onglets, recherche et chargement à la demande", async () => {
      await boot(); check(!w.MathEvoLab, "le labo est chargé avant d'être ouvert");
      await openLab(); const analysis = qq(".lab-card").length; q('[data-lab-category="Algèbre"]').click(); await wait(100); const algebra = qq(".lab-card").length;
      check(analysis === 15 && algebra === 10, "cartes : " + analysis + " + " + algebra);
      input(q(".lab-search"), "gram"); check(qq(".lab-card").filter(c => !c.hidden).length === 1, "recherche");
    });

    await test("labo : les 25 expériences s'ouvrent, dessinent et affichent des formules valides", async () => {
      await openLab(); const problems = [];
      for (const item of lab.list()) {
        if (!lab.open(item.id)) { problems.push(item.id + " introuvable"); continue; }
        lab.flush(); await wait(120);
        const c = lab.canvas, pixels = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, colors = new Set();
        for (let k = 0; k < pixels.length; k += 4 * 97) colors.add((pixels[k] >> 4) + "," + (pixels[k + 1] >> 4) + "," + (pixels[k + 2] >> 4));
        if (colors.size < 4) problems.push(item.id + " : dessin vide");
        if (badText()) problems.push(item.id + " : valeur invalide affichée");
        if (q("#labRoot mjx-merror, #labRoot [data-mjx-error]")) problems.push(item.id + " : formule en erreur");
        const copy = q("#labInfo").cloneNode(true); copy.querySelectorAll("mjx-container").forEach(n => n.remove());
        if (/\\[a-zA-Z]{2,}/.test(copy.textContent)) problems.push(item.id + " : LaTeX brut " + copy.textContent.match(/.{0,20}\\[a-zA-Z]{2,}.{0,20}/)[0]);
      }
      check(!problems.length, problems.slice(0, 8).join(" ; "));
    });

    await test("labo : chaque contrôle modifie réellement la représentation", async () => {
      await openLab(); const dead = []; let tested = 0;
      for (const item of lab.list()) {
        lab.open(item.id);
        for (const c of lab.current.controls) {
          lab.open(item.id); w.confirm = () => true;
          for (const [key, value] of Object.entries(prerequisites[item.id + "." + c.key] || {})) { lab.set(key, value); }
          const box = control(c.key); if (!box || box.hidden) { dead.push(item.id + "." + c.key + " masqué"); continue; }
          const before = picture();
          if (c.type === "range") { const current = Number(lab.state[c.key]); const target = Math.abs(c.max - current) > Math.abs(current - c.min) ? c.max : c.min; input(box.querySelector("input"), target); }
          else if (c.type === "select") { const select = box.querySelector("select"); const other = [...select.options].map(o => o.value).find(v => v !== select.value); input(select, other, "change"); }
          else if (c.type === "toggle") box.querySelector("input").click();
          else if (c.type === "text") input(box.querySelector("input"), "x^2-1");
          else if (c.type === "matrix") input(box.querySelectorAll("input")[0], "-3");
          tested++;
          if (picture() === before) dead.push(item.id + "." + c.key);
          if (c.type === "matrix") {
            for (let index = 1; index < 4; index++) { const previous = picture(); input(box.querySelectorAll("input")[index], String(-3 - index)); tested++; if (picture() === previous) dead.push(item.id + "." + c.key + "[" + index + "]"); }
            const presets = box.querySelector("[data-preset]");
            if (presets) { const previous = picture(); input(presets, "2", "change"); tested++; if (picture() === previous) dead.push(item.id + ".exemples"); }
          }
        }
      }
      w.labControlsTested = tested;
      check(!dead.length, dead.length + " contrôle(s) sans effet : " + dead.slice(0, 12).join(", "));
      check(tested > 90, "trop peu de contrôles testés : " + tested);
    });

    await test("labo : valeurs extrêmes, toutes les options et cas dégénérés sans valeur invalide", async () => {
      await openLab(); const problems = [];
      const verify = label => { picture(); if (badText()) problems.push(label + " : " + readable().match(/.{0,40}(NaN|undefined|Infinity|\[object).{0,20}/)[0]); };
      for (const item of lab.list()) {
        lab.open(item.id); const selects = lab.current.controls.filter(c => c.type === "select");
        const variants = [null].concat(selects.flatMap(c => c.options.map(o => [c.key, o[0]])));
        for (const variant of variants) {
          lab.open(item.id); if (variant) input(control(variant[0]).querySelector("select"), variant[1], "change");
          for (const c of lab.current.controls.filter(c => c.type === "range")) for (const edge of [c.min, c.max, c.min <= 0 && c.max >= 0 ? 0 : c.min]) {
            if (control(c.key).hidden) continue; input(control(c.key).querySelector("input"), edge); verify(item.id + " " + (variant ? variant.join("=") : "") + " " + c.key + "=" + edge);
          }
        }
        const matrix = lab.list() && lab.current.controls.find(c => c.type === "matrix");
        if (matrix) for (const values of [[0, 0, 0, 0], [1, 0, 0, 1], [1, 1, 0, 1], [0, -1, 1, 0], [1, 2, 2, 4], [9, 9, 9, 9], [-9, 0, 0, -9]]) { lab.set(matrix.key, values); verify(item.id + " A=" + values); }
        for (const key of ["u", "v", "v1", "v2", "x"]) if (Array.isArray(lab.state[key])) { lab.open(item.id); lab.set(key, [0, 0]); verify(item.id + " " + key + "=0"); }
      }
      check(!problems.length, [...new Set(problems)].slice(0, 8).join(" ; "));
    });

    const fire = (target, type, x, y, id, pointerType) => { const r = target.getBoundingClientRect(); target.dispatchEvent(new w.PointerEvent(type, { bubbles: true, cancelable: true, pointerId: id || 1, pointerType: pointerType || "touch", button: 0, clientX: r.left + x, clientY: r.top + y })); };
    await test("labo : chaque point manipulable se déplace au doigt (pointeur simulé)", async () => {
      await openLab(); const stuck = []; let tested = 0;
      for (const item of lab.list()) {
        lab.open(item.id); if (lab.current.three) continue;
        const ids = lab.handles().map(h => h.id);
        for (const id of ids) {
          lab.open(item.id); lab.flush();
          const h = lab.handles().find(x => x.id === id), start = lab.plot.screen(h.x, h.y), before = JSON.stringify(lab.state, (k, v) => k === "cache" || k === "intersections" ? undefined : v);
          // Deux points superposés : le premier de la liste est saisi, ce qui reste un déplacement.
          const view = JSON.stringify(lab.plot.getView());
          fire(lab.canvas, "pointerdown", start[0], start[1]); fire(lab.canvas, "pointermove", start[0] + 45, start[1] - 35); fire(lab.canvas, "pointerup", start[0] + 45, start[1] - 35);
          lab.flush(); tested++;
          const after = JSON.stringify(lab.state, (k, v) => k === "cache" || k === "intersections" ? undefined : v);
          if (after === before || JSON.stringify(lab.plot.getView()) !== view) stuck.push(item.id + "." + id);
        }
      }
      w.labHandlesTested = tested;
      check(!stuck.length, "points immobiles ou vue déplacée à la place : " + stuck.join(", ")); check(tested >= 25, "points testés : " + tested);
    });

    await test("labo : au doigt, saisir un point bloque le défilement, toucher le fond ne le bloque pas", async () => {
      await openLab(); lab.open("derivative"); lab.flush();
      const touch = (x, y) => { const r = lab.canvas.getBoundingClientRect(); const t = new w.Touch({ identifier: 1, target: lab.canvas, clientX: r.left + x, clientY: r.top + y }); const e = new w.TouchEvent("touchstart", { bubbles: true, cancelable: true, touches: [t] }); lab.canvas.dispatchEvent(e); return e.defaultPrevented; };
      const h = lab.handles()[0], p = lab.plot.screen(h.x, h.y);
      check(touch(p[0], p[1]) === true, "le point ne retient pas le geste"); check(touch(8, 8) === false, "le fond bloque la page");
      check(lab.canvas.style.touchAction === "pan-y", "touch-action 2D");
    });

    await test("labo : zoom, pincement, déplacement et recentrage en 2D", async () => {
      await openLab(); lab.open("integral"); lab.flush();
      const span = () => lab.plot.getView().spanX, initial = span(), size = lab.plot.size();
      q('[data-view-action="in"]').click(); check(span() < initial, "zoom avant"); q('[data-view-action="out"]').click(); q('[data-view-action="out"]').click(); check(span() > initial, "zoom arrière"); q('[data-view-action="reset"]').click(); check(Math.abs(span() - initial) < 1e-9, "recentrage");
      lab.canvas.dispatchEvent(new w.WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY: -200, clientX: lab.canvas.getBoundingClientRect().left + 100, clientY: lab.canvas.getBoundingClientRect().top + 100 })); check(span() < initial, "molette"); q('[data-view-action="reset"]').click();
      fire(lab.canvas, "pointerdown", 100, 100, 1); fire(lab.canvas, "pointerdown", 200, 100, 2); fire(lab.canvas, "pointermove", 320, 100, 2); fire(lab.canvas, "pointerup", 100, 100, 1); fire(lab.canvas, "pointerup", 320, 100, 2);
      check(span() < initial * 0.8, "pincement : " + span()); q('[data-view-action="reset"]').click();
      const cx = lab.plot.getView().cx; fire(lab.canvas, "pointerdown", size.width - 30, 25, 3, "mouse"); fire(lab.canvas, "pointermove", size.width - 110, 25, 3, "mouse"); fire(lab.canvas, "pointerup", size.width - 110, 25, 3, "mouse");
      check(lab.plot.getView().cx > cx, "déplacement du fond");
    });

    await test("labo : rotation et zoom 3D au doigt et aux boutons", async () => {
      await openLab();
      for (const id of ["surface3d", "complex3d"]) {
        lab.open(id); lab.flush(); const before = picture(), camera = lab.plot.getView();
        fire(lab.canvas, "pointerdown", 100, 100); fire(lab.canvas, "pointermove", 180, 130); fire(lab.canvas, "pointerup", 180, 130);
        check(lab.plot.getView().azimuth !== camera.azimuth && picture() !== before, id + " : rotation");
        const z = lab.plot.getView().zoom; fire(lab.canvas, "pointerdown", 100, 100, 1); fire(lab.canvas, "pointerdown", 200, 100, 2); fire(lab.canvas, "pointermove", 300, 100, 2); fire(lab.canvas, "pointerup", 100, 100, 1); fire(lab.canvas, "pointerup", 300, 100, 2);
        check(lab.plot.getView().zoom > z, id + " : pincement");
        for (const action of ["left", "up", "in"]) { const p = picture(); q('[data-view-action="' + action + '"]').click(); check(picture() !== p, id + " bouton " + action); }
        q('[data-view-action="reset"]').click(); check(Math.abs(lab.plot.getView().azimuth - camera.azimuth) < 1e-9, id + " recentrage");
        check(lab.canvas.style.touchAction === "none", "touch-action 3D");
      }
    });

    await test("labo : les animations démarrent, se mettent en pause et s'arrêtent en quittant", async () => {
      await openLab(); const failed = [];
      for (const item of lab.list()) {
        lab.open(item.id); const button = q("[data-play]"); if (!button) continue;
        const key = button.dataset.play, start = lab.state[key]; button.click(); await wait(1500);
        if (lab.state[key] === start) failed.push(item.id + " immobile");
        button.click(); const paused = lab.state[key]; await wait(200); if (lab.state[key] !== paused) failed.push(item.id + " pause inopérante");
      }
      lab.open("sequence"); q("[data-play]").click(); await nav("home"); check(!lab.animating(), "animation active après avoir quitté le labo");
      check(!failed.length, failed.join(", "));
    });

    await test("labo : précision du tracé et valeurs affichées", async () => {
      await openLab();
      const colored = (x, y, rgb) => { const [px, py] = lab.plot.screen(x, y), ratio = lab.canvas.width / lab.plot.size().width, r = Math.ceil(3 * ratio); const data = lab.canvas.getContext("2d").getImageData(Math.round(px * ratio) - r, Math.round(py * ratio) - r, 2 * r + 1, 2 * r + 1).data; for (let k = 0; k < data.length; k += 4) if (Math.abs(data[k] - rgb[0]) < 45 && Math.abs(data[k + 1] - rgb[1]) < 45 && Math.abs(data[k + 2] - rgb[2]) < 45) return true; return false; };
      const blue = [108, 178, 255];
      lab.open("derivative"); lab.set("tangent", false); lab.set("h", 0); lab.set("a", -2);
      for (const x of [-1.3, -0.6, 0.9, 1.7]) check(colored(x, x * x, blue), "x² absent en " + x);
      check(!colored(1.7, 1.7 * 1.7 + 0.5, blue), "tracé trop épais");
      lab.open("integral"); lab.set("method", "midpoint"); lab.set("n", 120); check(readable().includes("2{,}666667") || readable().includes("2,666667"), "intégrale de x² sur [0,2]");
      lab.open("kernel"); check(readable().includes("1+1=2"), "théorème du rang");
      lab.open("diagonalization"); lab.set("power", 3); check(/14&13/.test(readable().replace(/\s|amp;/g, "")), "A³ attendue [[14,13],[13,14]]"); check(q(".lab-video video source").getAttribute("src").includes("diagonalization_journey"), "vidéo Manim absente");
      lab.open("sequence"); lab.set("epsilon", 0.1); lab.set("rank", 11); check(q("#labStatus").dataset.ok === "1", "N=11 doit convenir"); lab.set("rank", 10); check(q("#labStatus").dataset.ok === "0", "N=10 ne doit pas convenir");
      lab.open("explorer"); input(control("f").querySelector("input"), "sin("); lab.flush(); check(q("#labStatus").dataset.ok === "0", "erreur de saisie non signalée");
      lab.open("trig"); input(control("angle").querySelector("input"), 150); lab.flush(); check(control("remarkable").querySelector("select").value === "150", "menu des angles non synchronisé"); input(control("angle").querySelector("input"), 151); lab.flush(); check(control("remarkable").querySelector("select").value === "", "angle quelconque mal indiqué");
    });

    await test("labo : performance de dessin de chaque expérience", async () => {
      await openLab(); const times = [];
      for (const item of lab.list()) {
        lab.open(item.id); lab.flush(); let total = 0;
        for (let n = 0; n < 8; n++) { lab.flush(); total += lab.lastDrawTime; }
        times.push({ id: item.id, ms: total / 8 });
      }
      times.sort((a, b) => b.ms - a.ms); window.labTimes = times; w.labTimes = times;
      check(times[0].ms < 60, "dessin trop lent : " + times.slice(0, 4).map(t => t.id + " " + t.ms.toFixed(1) + " ms").join(", "));
    });

    await test("labo : 25 expériences sans débordement à 375 px", async () => {
      await boot("", 375); await openLab(); const wide = [];
      for (const item of lab.list()) {
        lab.open(item.id); lab.flush(); await wait(150);
        const extra = d.documentElement.scrollWidth - d.documentElement.clientWidth; if (extra > 1) wide.push(item.id + " +" + extra);
        if (lab.canvas.getBoundingClientRect().width > 375) wide.push(item.id + " graphique trop large");
      }
      check(!wide.length, wide.join(", "));
    });

    await test("cours : chaque lien vers le labo ouvre la bonne expérience", async () => {
      await boot();
      await nav("courses"); q('#courseThemes [data-course-category="Analyse"]').click(); await wait(150); q('[data-course-level="L1"]').click(); await wait(150);
      q('[data-topic="limits"]').click(); await wait(500); check(q("#topicVisual"), "bouton absent"); q("#topicVisual").click();
      for (let n = 0; n < 50 && !w.MathEvoLabInstance?.current; n++) await wait(100);
      check(view() === "visuals" && w.MathEvoLabInstance.current?.id === "limit", "expérience ouverte : " + w.MathEvoLabInstance?.current?.id);
    });

    await test("vidéos : l'onglet Animations a disparu et l'ancien lien mène au labo", async () => {
      await boot("#animations"); check(!q('.nav-link[data-view="animations"]') && !q("#view-animations"), "ancienne page présente");
      check(view() === "visuals", "ancien lien : " + view());
    });
    await test("vidéos : chacune des 7 expériences concernées affiche la sienne, lisible", async () => {
      await boot(); await openLab(); const expected = { sequence: "epsilon_n", derivative: "derivative_tangent", integral: "riemann", complex3d: "euler", fourier: "fourier", schmidt: "gram", diagonalization: "diagonalization" };
      const problems = [];
      for (const item of lab.list()) {
        lab.open(item.id); const source = q(".lab-video source")?.getAttribute("src") || "";
        if (!expected[item.id]) { if (source) problems.push(item.id + " : vidéo inattendue"); continue; }
        if (!source.includes(expected[item.id])) { problems.push(item.id + " : " + source); continue; }
        const video = q(".lab-video video"); if (video.preload !== "none") problems.push(item.id + " : chargement anticipé");
        video.preload = "metadata"; video.load();
        for (let n = 0; n < 60 && !video.duration; n++) await wait(100);
        if (!(video.duration > 5) || !video.videoWidth) problems.push(item.id + " : vidéo illisible");
        await wait(200); if (q(".lab-video mjx-merror, .lab-video [data-mjx-error]") || !q(".lab-video mjx-container")) problems.push(item.id + " : formule non composée");
      }
      check(!problems.length, problems.join(" ; "));
    });
    await test("vidéos : dans les bons cours, avec vitesse réglable et pause en quittant", async () => {
      await boot(); const links = w.MathEvoVideos.BY_TOPIC, problems = [];
      for (const t of w.TOPICS) {
        await nav("courses"); const search = q("#courseSearch"); search.value = t.title; search.dispatchEvent(new w.Event("input")); await wait(60);
        q('[data-topic="' + t.id + '"]').click(); await wait(links[t.id] ? 500 : 80);
        const found = q("#courseDetail .video-block")?.dataset.video;
        if (found !== links[t.id]) problems.push(t.id + " : " + found + " au lieu de " + links[t.id]);
        if (found && (q("#courseDetail .course-video mjx-merror") || !q("#courseDetail .course-video .video-equation mjx-container"))) problems.push(t.id + " : formule");
      }
      check(!problems.length, problems.join(" ; "));
      const input = q("#courseSearch"); input.value = "Dérivation"; input.dispatchEvent(new w.Event("input")); await wait(100); q('[data-topic="derivative"]').click(); await wait(500);
      const video = q("#courseDetail video"); q('#courseDetail [data-video-rate="0.5"]').click(); check(video.playbackRate === 0.5, "vitesse inchangée");
      video.preload = "auto"; video.load(); for (let n = 0; n < 60 && video.readyState < 2; n++) await wait(100);
      check(video.playbackRate === 0.5, "vitesse perdue au chargement"); video.muted = true; await video.play(); await wait(300); check(!video.paused, "lecture impossible");
      await nav("home"); await wait(200); check(video.paused, "lecture non interrompue");
    });
    /* ---------- Mission produit : tuteur, diagnostic, tableau de bord ---------- */
    const send = async text => { q("#chatInput").value = text; q("#sendChat").click(); await wait(700); };
    const openCourse = async id => { await nav("courses"); const title = w.TOPICS.find(t => t.id === id).title; const search = q("#courseSearch"); search.value = title; search.dispatchEvent(new w.Event("input")); await wait(120); q('[data-topic="' + id + '"]').click(); await wait(500); };
    // Répond à toutes les questions d'un diagnostic ; « failStep » : numéro d'étape à rater.
    async function runDiagnostic(host, failStep) {
      for (let n = 0; n < 12 && q(host + " .skill-choice:not(:disabled)"); n++) {
        const step = Number(q(host + " .eyebrow").textContent.match(/ÉTAPE (\d+)/)?.[1]);
        q(host + (step === failStep ? " .skill-choice:not([data-correct])" : " .skill-choice[data-correct]")).click(); await wait(120);
        check(!q(host + " .skill-feedback").hidden, "pas d'explication");
        q(host + " [data-skill-next]").click(); await wait(200);
      }
    }

    await test("mission : le tableau de bord répond à trois questions", async () => {
      await boot(); check(qq(".summary-card").length === 3 && !q(".stats-grid"), "résumé absent");
      check(q('[data-summary="next"] h3').textContent.length > 3, "pas de prochaine action");
      q("#summaryStart").click(); await wait(500); check(view() === "exercises" && q("#selfAnswer"), "exercice non ouvert");
    });
    await test("mission : invité, le tuteur explique la connexion sans perdre le message ni appeler l'IA", async () => {
      await boot(); await nav("tutor"); check(!q("#tutorGate").hidden, "aucune annonce"); aiCalls.length = 0;
      await send("question invité"); check(aiCalls.length === 0, "appel sans connexion");
      check(q('.chat-problem[data-problem="auth"] [data-problem-account]'), "message de connexion absent");
      check(q("#chatInput").value === "question invité", "message perdu");
    });
    await test("mission : refus pour crédits, message clair, saisie conservée, historique propre et réessai", async () => {
      premium(); aiCalls.length = 0; aiStatus = 400; aiError = "Tu n'as pas assez de crédits."; await send("question A");
      check(q('.chat-problem[data-problem="credits"]'), "refus non reconnu"); check(q(".chat-problem").textContent.includes("Aucun paiement"), "rassurance absente");
      check(q("#chatInput").value === "question A" && !qq("#chat .chat-message.user").length, "saisie non restaurée");
      check(!/worker|cors|cloudflare/i.test(q(".chat-problem p").textContent), "jargon technique");
      aiStatus = 200; aiReply = "Réponse après réessai."; q("[data-problem-retry]").click(); await wait(800);
      check(aiCalls.length === 2 && aiCalls[1].messages.length === 1 && aiCalls[1].messages[0].text === "question A", "historique pollué : " + JSON.stringify(aiCalls[1]?.messages));
      check(!q(".chat-problem") && q("#chat").textContent.includes("Réponse après réessai"), "réessai sans effet");
    });
    await test("mission : après un examen, une autre question n'écrase pas le sujet", async () => {
      q("#clearChat").click(); aiReply = "SUJET-EXAMEN-UNIQUE"; w.location.hash = "exams"; await wait(400); q("#startIntelligentExam").click(); await wait(900);
      check(state().activeExam.subjectText === "SUJET-EXAMEN-UNIQUE", "sujet non enregistré");
      await nav("tutor"); aiReply = "Réponse ordinaire."; aiCalls.length = 0; await send("peux-tu m'aider sur les limites ?");
      check(state().activeExam.subjectText === "SUJET-EXAMEN-UNIQUE", "sujet écrasé");
      check(!aiCalls[0].context && view() === "tutor" && !JSON.stringify(aiCalls[0].messages).includes("SUJET-EXAMEN"), "contexte d'examen resté actif");
    });
    await test("mission : verdict séparé et calculs de l'IA contrôlés", async () => {
      q("#clearChat").click(); aiReply = "VERDICT | resultat: juste | raisonnement: incomplet\nIl manque une hypothèse.\nCONTROLE | derivee | sin(x^2) | cos(x^2)\nCONTROLE | egal | (x+1)^2 | x^2+2x+1"; await send("voici ma preuve");
      check(q(".tutor-verdict.is-open"), "verdict absent"); check(qq(".check-contradiction").length === 1 && qq(".check-ok").length === 1, "contrôles : " + q(".tutor-checks")?.textContent);
      check(!q("#chat .chat-message.assistant .chat-message-content").textContent.includes("CONTROLE |"), "lignes techniques visibles");
    });
    await test("mission : la langue des explications est transmise et mémorisée", async () => {
      const select = q("#tutorLanguage"); select.value = "en"; select.dispatchEvent(new w.Event("change")); aiReply = "Answer."; aiCalls.length = 0; await send("explain limits");
      check(aiCalls[0].text.includes("Réponds en anglais"), "consigne absente"); check(state().prefs.aiLanguage === "en", "non mémorisée");
      select.value = "auto"; select.dispatchEvent(new w.Event("change"));
    });
    await test("mission : diagnostic de diagonalisation, blocage localisé et remédiation", async () => {
      await boot(); premium(); await openCourse("eigenvalues"); q("#topicDiagnose").click(); await wait(700); check(q("#courseSkill .skill-card mjx-container") && !q("#courseSkill mjx-merror"), "formules non composées");
      await runDiagnostic("#courseSkill", 2);
      check(q("#courseSkill h3").textContent.includes("polynôme caractéristique"), "blocage : " + q("#courseSkill h3")?.textContent);
      check(q("#courseSkill [data-skill-course]") && q("#courseSkill [data-skill-lab]") && q("#courseSkill .skill-remedy"), "remédiation absente");
      const events = state().adaptive.events.filter(e => e.itemId.startsWith("q:eig-pol"));
      check(events.length >= 2 && events.slice(-2).every(e => e.source === "recall" && !e.correct && e.errorTags.length), "réponses non enregistrées");
      q("#courseSkill [data-skill-exercise]").click(); await wait(600); check(view() === "exercises" && q("#selfAnswer"), "pas d'exercice de vérification");
    });
    await test("mission : une réussite non comprise est comptée « avec aide »", async () => {
      q('.rating-btn[data-score="2"]').click(); await wait(300);
      const recorded = state().adaptive.events.filter(e => e.source === "exercise").at(-1); check(recorded.independent === true, "enregistrement initial");
      check(q("#skillPanel .skill-choice"), "question de compréhension absente");
      q("#skillPanel .skill-choice:not([data-correct])").click(); await wait(300);
      const after = state().adaptive.events.filter(e => e.source === "exercise").at(-1);
      check(after.itemId === recorded.itemId && after.independent === false && !state().solved.includes(after.itemId), "réussite restée complète");
    });
    await test("mission : le contexte de l'exercice suit, démarche comprise, et peut être retiré", async () => {
      const field = q("#selfAnswer"); field.value = "mon début de raisonnement"; field.dispatchEvent(new w.Event("input"));
      q("#askTutor").click(); await wait(400); check(view() === "tutor" && !q("#tutorContext").hidden && q("#tutorContext").textContent.includes("ta démarche est incluse"), "contexte invisible");
      aiReply = "Indice."; aiCalls.length = 0; q("#sendChat").click(); await wait(700);
      check(aiCalls[0].context.draft === "mon début de raisonnement" && aiCalls[0].context.question && aiCalls[0].context.topic === "eigenvalues", "contexte incomplet");
      q("#tutorContext [data-context-remove]").click(); aiCalls.length = 0; await send("question libre"); check(!aiCalls[0].context && q("#tutorContext").hidden, "contexte non retiré");
    });
    await test("mission : révisions de compréhension jusqu'au bilan", async () => {
      await nav("review"); q('[data-review-category="Algèbre"]').click(); await wait(150); q('[data-review-level="L1"]').click(); await wait(150);
      q('[data-review-mode="comprehension"]').click(); await wait(300);
      for (let n = 0; n < 10 && q("#reviewCard .skill-choice:not(:disabled)"); n++) { q("#reviewCard .skill-choice[data-correct]").click(); await wait(80); q("#reviewCard [data-skill-next]").click(); await wait(150); }
      check(q("#reviewCard").textContent.includes("8 réponse(s) juste(s) sur 8"), "bilan : " + q("#reviewCard").textContent.slice(0, 120));
    });
    await test("mission : tuteur, diagnostic et tableau de bord sans débordement à 375 px", async () => {
      await boot("", 375); premium(); const wide = [];
      const measure = name => { const extra = d.documentElement.scrollWidth - d.documentElement.clientWidth; if (extra > 1) wide.push(name + " +" + extra); };
      await nav("home"); measure("accueil");
      await nav("tutor"); aiReply = "VERDICT | resultat: faux | raisonnement: invalide\nTexte.\nCONTROLE | egal | (x+1)^2+sin(x)+exp(x)+ln(x)+sqrt(x)+x^2+x^3+x^4 | x^2+1+x+x+x+x+x+x+x+x+x+x+x+x+x"; await send("test mobile"); measure("tuteur");
      for (const id of ["eigenvalues", "limits", "derivative", "integrals", "linear-maps", "vector-spaces"]) {
        await openCourse(id); q("#topicDiagnose").click(); await wait(500); q("#courseSkill .skill-choice:not([data-correct])").click(); await wait(300); measure("diagnostic " + id);
        if (q("#courseSkill mjx-merror")) wide.push(id + " : formule en erreur");
      }
      check(!wide.length, wide.join(", ")); await boot();
    });
    /* ---------- Paramètres ---------- */
    const html = () => d.documentElement;
    const pick = async (name, value) => { const input = q('input[name="pref-' + name + '"][value="' + value + '"]'); input.click(); await wait(150); };
    const setLanguage = async code => { const select = q("#prefLanguage"); select.value = code; select.dispatchEvent(new w.Event("change")); await wait(400); };
    const prefs = () => JSON.parse(localStorage.getItem("mathevo_prefs_v1"));

    await test("paramètres : accessibles depuis le menu et le profil", async () => {
      await boot(); await nav("settings"); check(view() === "settings" && qq(".setting-panel").length === 5, "page absente");
      await nav("home"); q("button.profile").click(); await wait(300); check(view() === "settings", "profil inopérant");
    });
    await test("paramètres : thème, contraste, taille et animations s'appliquent et persistent", async () => {
      await nav("settings"); await pick("theme", "light"); check(html().dataset.theme === "light" && w.getComputedStyle(html()).filter.includes("invert"), "thème clair");
      await pick("contrast", "high"); await pick("text", "large"); await pick("motion", "off");
      check(w.getComputedStyle(q("#view-settings")).zoom === "1.15", "taille : " + w.getComputedStyle(q("#view-settings")).zoom);
      check(w.getComputedStyle(q(".setting-option")).transitionDuration === "0s" && w.MathEvoPrefs.scrollBehavior() === "auto", "animations actives");
      await boot("#settings");
      check(html().dataset.theme === "light" && html().dataset.contrast === "high" && html().dataset.text === "large" && html().dataset.motion === "off", "perdu au rechargement");
      check(q('input[name="pref-theme"][value="light"]').checked, "choix non coché");
      await pick("theme", "system"); check(["light", "dark"].includes(html().dataset.theme), "thème système");
      await pick("theme", "dark"); await pick("contrast", "normal"); await pick("text", "normal"); await pick("motion", "on");
      check(w.getComputedStyle(html()).filter === "none", "filtre resté actif");
      const head = d.head.innerHTML; check(head.indexOf("prefs.js") < head.indexOf("style.css"), "préférences appliquées après le style");
    });
    await test("paramètres : cinq langues traduites, retour exact au français, choix conservé", async () => {
      await boot("#settings"); const french = () => qq(".nav-link").map(b => b.textContent.trim()).join("|") + q("#view-settings h1").textContent;
      const original = french(), problems = [];
      for (const [code, word] of [["en", "Settings"], ["es", "Ajustes"], ["pt", "Configurações"], ["de", "Einstellungen"], ["it", "Impostazioni"]]) {
        await setLanguage(code);
        if (q("#view-settings h1").textContent !== word || html().lang !== code) problems.push(code + " : " + q("#view-settings h1").textContent);
        const index = w.MathEvoI18n.buildIndex(w.MathEvoLocales), walker = d.createTreeWalker(q("#view-settings"), 4);
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          const text = n.nodeValue.trim();
          if (w.MathEvoLocales.some(row => row[0] === text && row[w.MathEvoI18n.ORDER.indexOf(code) + 1] !== text)) problems.push(code + " non traduit : " + text);
        }
      }
      await setLanguage("en"); await boot("#home");
      check(q('.nav-link[data-view="courses"]').textContent.includes("Courses") && q('[data-summary="known"] .eyebrow').textContent === "WHAT I HAVE MASTERED", "accueil non traduit après rechargement");
      check(q("#crumb").textContent === "Overview", "fil d'Ariane : " + q("#crumb").textContent);
      await nav("settings"); await setLanguage("fr"); check(french() === original, "retour au français inexact : " + french());
      check(!problems.length, problems.slice(0, 6).join(" ; "));
    });
    await test("paramètres : le tuteur suit la langue de l'interface et ses erreurs sont traduites", async () => {
      await nav("settings"); await setLanguage("es"); premium(); await nav("tutor"); q("#clearChat").click(); aiReply = "Respuesta."; aiCalls.length = 0;
      q("#chatInput").value = "ayuda con límites"; q("#sendChat").click(); await wait(700); check(aiCalls[0].text.includes("Réponds en espagnol"), "langue non transmise");
      aiStatus = 500; aiError = ""; q("#chatInput").value = "otra"; q("#sendChat").click(); await wait(700); aiStatus = 200;
      check(q(".chat-problem b").textContent === "Tutor temporalmente averiado", "erreur : " + q(".chat-problem b")?.textContent);
      await nav("settings"); await setLanguage("fr");
    });
    await test("paramètres : invité puis connecté, enregistrement sur le compte et échec géré", async () => {
      await boot("#settings"); check(q('[data-setting="account"]').textContent.includes("Mode invité") && !q('[data-action="signout"]'), "invité");
      const saved = []; let fail = false;
      w.Maths2Account = { isPremium: false, accessToken: "jeton-fictif", email: "eleve@example.test", scheduleSync() {}, savePreferences: async p => { if (fail) throw new Error("panne"); saved.push(p); } };
      d.dispatchEvent(new w.CustomEvent("maths2:subscription-updated")); await wait(200);
      check(q('[data-setting="account"]').textContent.includes("eleve@example.test") && q('[data-action="signout"]'), "état connecté");
      await pick("text", "small"); await wait(1100); check(saved.length === 1 && saved[0].text === "small" && !JSON.stringify(saved[0]).includes("jeton"), "non enregistré sur le compte");
      fail = true; await pick("text", "normal"); await wait(1100); check(q(".setting-status").textContent.includes("a échoué") && prefs().text === "normal", "échec mal géré");
      d.dispatchEvent(new w.CustomEvent("maths2:preferences", { detail: { theme: "light", language: "fr", updatedAt: Date.now() + 5000 } })); await wait(200);
      check(html().dataset.theme === "light", "réglage du compte ignoré"); await pick("theme", "dark");
    });
    await test("paramètres : anglais et allemand en grand texte sans débordement à 375 px", async () => {
      const wide = [];
      for (const code of ["en", "de"]) {
        localStorage.setItem("mathevo_prefs_v1", JSON.stringify({ language: code, text: "large", theme: "dark" }));
        await boot("", 375);
        const measure = name => { const extra = d.documentElement.scrollWidth - d.documentElement.clientWidth; if (extra > 2) wide.push(code + " " + name + " +" + extra); };
        for (const name of ["home", "settings", "tutor", "courses", "exercises", "review", "progress"]) { await nav(name); await wait(200); measure(name); }
        q("#accountOpen").click(); await wait(200); const dialog = q("#accountModal .account-dialog"); if (dialog.scrollWidth - dialog.clientWidth > 2) wide.push(code + " compte"); q("#accountClose").click();
      }
      localStorage.setItem("mathevo_prefs_v1", JSON.stringify({ language: "fr" })); await boot();
      check(!wide.length, wide.join(", "));
    });
    await test("exercices : classés par thème pour chaque niveau, domaine et difficulté", async () => {
      await boot(); premium(); w.document.dispatchEvent(new w.CustomEvent("maths2:subscription-updated"));
      const problems = []; let lists = 0, themed = 0;
      const ids = new Map(w.EXERCISES.map(e => [e.id, e.topic]));
      for (const [level, track] of [["Terminale"], ["L1"], ["Prépa", "Sup"], ["Prépa", "Spé"]]) {
        for (const category of ["Analyse", "Algèbre"]) {
          await nav("home"); await nav("exercises");
          for (let n = 0; n < 6 && !q("[data-ex-level]")?.offsetParent; n++) { (qq("[data-ex-back-levels],[data-ex-back-categories],#exerciseBackThemes").find(b => b.offsetParent))?.click(); await wait(120); }
          q('[data-ex-level="' + level + '"]')?.click(); await wait(120);
          if (track) { q('[data-ex-track="' + track + '"]')?.click(); await wait(120); }
          q('[data-ex-category="' + category + '"]')?.click(); await wait(120);
          q('[data-study-action="exercises"]')?.click(); await wait(150);
          for (const diff of ["Facile", "Intermédiaire", "Avancé"]) {
            const select = q("#exerciseDifficulty"); const card = q('[data-ex-diff="' + diff + '"]');
            if (card?.offsetParent) card.click(); else { select.value = diff; select.dispatchEvent(new w.Event("change")); }
            await wait(150); lists++;
            const items = qq("#exerciseList [data-ex]"), sections = qq("#exerciseList .exercise-theme"), label = [level, track, category, diff].filter(Boolean).join(" ");
            if (!items.length) continue;
            themed++;
            const names = sections.map(s => s.dataset.themeTopic);
            if (new Set(names).size !== names.length) problems.push(label + " : thème répété");
            if (sections.reduce((n, s) => n + s.querySelectorAll("[data-ex]").length, 0) !== items.length) problems.push(label + " : exercice hors thème");
            for (const section of sections) for (const item of section.querySelectorAll("[data-ex]")) if (ids.get(item.dataset.ex) !== section.dataset.themeTopic) problems.push(label + " : " + item.dataset.ex + " mal classé");
            const position = id => names.indexOf(id);
            for (const [before, after] of [["limits", "continuity"], ["continuity", "derivative"], ["derivative", "integrals"], ["vector-spaces", "linear-maps"], ["linear-maps", "eigenvalues"]]) if (position(before) >= 0 && position(after) >= 0 && position(before) > position(after)) problems.push(label + " : ordre " + before + "/" + after);
          }
        }
      }
      check(themed >= 12, "trop peu de listes vérifiées : " + themed + " / " + lists);
      check(!problems.length, problems.slice(0, 6).join(" ; "));
    });
    await test("exercices : liste classée sans débordement à 375 px, exercice ouvrable", async () => {
      await boot("", 375); await openExercise(); q("#exerciseBack").click(); await wait(300);
      check(q("#exerciseList .exercise-theme-title"), "aucun titre de thème");
      check(d.documentElement.scrollWidth - d.documentElement.clientWidth <= 1, "débordement");
      q("#exerciseList [data-ex]").click(); await wait(300); check(q("#selfAnswer"), "exercice non ouvert"); await boot();
    });
    await test("exercices : thèmes repliés au départ, dépliés au clic, ouverts par la recherche", async () => {
      await boot(); await openExercise(); q("#exerciseBack").click(); await wait(200); await boot();
      await nav("exercises");
      for (let n = 0; n < 6 && !q('[data-ex-level="L1"]')?.offsetParent; n++) { qq("[data-ex-back-levels],[data-ex-back-categories],#exerciseBackThemes").find(b => b.offsetParent)?.click(); await wait(150); }
      q('[data-ex-level="L1"]').click(); await wait(150); q('[data-ex-category="Analyse"]').click(); await wait(150); q('[data-study-action="exercises"]').click(); await wait(200); q('[data-ex-diff="Facile"]').click(); await wait(300);
      const themes = () => qq("#exerciseList details.exercise-theme"), shown = () => qq("#exerciseList .exercise-item").filter(item => item.checkVisibility()).length;
      check(themes().length > 1 && themes().every(t => !t.open), "thèmes déjà ouverts");
      check(qq("#exerciseList details:not([open])").length === themes().length, "état initial");
      themes()[0].querySelector("summary").click(); await wait(200); check(themes()[0].open && !themes()[1].open, "clic sans effet");
      const count = themes()[0].querySelectorAll("[data-ex]").length; check(shown() === count, "exercices visibles : " + shown() + "/" + count);
      themes()[0].querySelector("[data-ex]").click(); await wait(300); check(q("#selfAnswer") && themes()[0].open, "thème refermé après ouverture d'un exercice");
      themes()[0].querySelector("summary").click(); await wait(200); check(!themes()[0].open, "impossible de replier");
      const search = q("#exerciseSearch"); search.value = "continuité"; search.dispatchEvent(new w.Event("input")); await wait(300);
      check(themes().length && themes().every(t => t.open), "résultats de recherche cachés"); search.value = ""; search.dispatchEvent(new w.Event("input")); await wait(300);
      check(themes().every(t => !t.open), "recherche mémorisée à tort");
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
        for (const name of ["home", "courses", "exercises", "tutor", "visuals", "review", "progress"]) { await nav(name); await wait(250); measure(name); }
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
