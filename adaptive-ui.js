/* Affichage du parcours adaptatif : tableau de bord, maîtrise, saisie de résultats et bilans Proof.
   Aucune donnée n'est calculée ici : tout vient de adaptive-engine/. */
(() => {
  "use strict";
  const A = window.MathEvoAdapter, P = window.MathEvoProof;
  const LEVEL_ORDER = ["secure", "proficient", "developing", "emerging", "unassessed"];
  const SCORE_OPTIONS = [["1", "Réussi seul"], ["0.5", "Partiel ou avec aide"], ["0", "Non réussi"]];
  const chip = (ctx, level) => '<span class="ad-chip ad-' + level + '">' + ctx.esc(A.MASTERY_LABELS[level]) + '</span>';
  const percent = value => Math.round(value * 100) + " %";
  const shortDate = t => new Date(t).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
  const duration = seconds => seconds < 90 ? seconds + " s" : Math.round(seconds / 60) + " min";
  // Détail du calcul affiché à l'étudiant : chaque priorité vient de raisons lisibles.
  const factorList = (ctx, rec) => '<ul class="ad-factors">' + rec.factors.map(f => '<li>' + ctx.esc(f.label) +
    (f.errorTags ? ' (' + ctx.esc(f.errorTags.map(t => A.ERROR_LABELS[t] || t).join(", ")) + ')' : '') + '</li>').join("") + '</ul>';
  const ADJUSTMENTS = {
    up: " Deux réussites autonomes de suite : la difficulté augmente.",
    down: " Deux échecs de suite : la difficulté baisse.",
    hold: " Une erreur isolée ne fait pas baisser la difficulté : tu gardes le niveau, avec plus d'accompagnement.",
    prerequisites: " Pas d'exercice avancé pour l'instant : des prérequis restent à acquérir."
  };
  const errorChecks = (ctx, name, selected) => '<div class="ad-error-types">' + Object.entries(A.ERROR_LABELS).map(([key, label]) =>
    '<label><input type="checkbox" name="' + name + '" value="' + key + '"' + (selected?.includes(key) ? " checked" : "") + '> ' + ctx.esc(label) + '</label>').join("") + '</div>';
  const checkedValues = (host, name) => [...host.querySelectorAll('input[name="' + name + '"]:checked')].map(i => i.value);

  function renderDaily(ctx, rec) {
    const title = document.getElementById("dailyTitle"), text = document.getElementById("dailyDescription");
    const meta = document.getElementById("dailyMeta"), why = document.getElementById("dailyWhy"), button = document.getElementById("dailyStart");
    if (!title || !text || !button) return;
    if (!rec) {
      title.textContent = "Rien d'urgent pour le moment";
      text.textContent = "Tu as fait les exercices utiles disponibles aujourd'hui. Reviens plus tard ou choisis librement une notion.";
      if (meta) meta.innerHTML = "";
      if (why) why.innerHTML = "";
      button.textContent = "Choisir un exercice →";
      button.onclick = () => ctx.go("exercises");
      return;
    }
    title.textContent = (rec.type === "spaced-review" ? "Réviser : " : rec.type === "prerequisite-repair" ? "Consolider un prérequis : " : "Travailler : ") + rec.topic.title;
    text.textContent = rec.reason + (rec.target ? " Notion visée : " + rec.target.title + "." : "");
    if (meta) meta.innerHTML = '<span>◈ ' + ctx.esc(rec.exercise.title) + '</span><span>' + ctx.esc(rec.exercise.difficulty) + '</span><span>' + ctx.esc(rec.questionType + (rec.isProof ? " · démonstration" : "")) + '</span><span>' + ctx.esc(rec.support.label) + '</span>';
    if (why) why.innerHTML = '<p><b>Pourquoi cet exercice ?</b></p>' + factorList(ctx, rec) + '<p>' + ctx.esc(rec.evidenceText) +
      (ADJUSTMENTS[rec.adjustment] || "") +
      (rec.repeated ? " Tu as déjà tenté cet exercice : refais-le sans relire la correction." : "") +
      '</p><p><b>Ensuite :</b> ' + ctx.esc(rec.nextStep) + '</p>';
    button.textContent = "Commencer cet exercice →";
    button.onclick = () => ctx.openExercise(rec.exercise.id);
  }

  function statusCard(ctx, adaptive, scoped) {
    const counts = Object.fromEntries(LEVEL_ORDER.map(l => [l, scoped.filter(x => x.mastery.level === l).length]));
    const evaluated = scoped.length - counts.unassessed;
    const bar = '<div class="ad-stack" role="img" aria-label="' + ctx.esc(LEVEL_ORDER.map(l => A.MASTERY_LABELS[l] + " : " + counts[l]).join(", ")) + '">' +
      LEVEL_ORDER.filter(l => counts[l]).map(l => '<i class="ad-' + l + '" style="flex:' + counts[l] + '"></i>').join("") + '</div>';
    const chapters = new Map();
    scoped.forEach(x => {
      const key = x.topic.chapter || x.topic.category;
      if (!chapters.has(key)) chapters.set(key, []);
      chapters.get(key).push(x);
    });
    return '<article class="panel ad-card"><div class="eyebrow">OÙ J’EN SUIS</div><h3>' + evaluated + ' notion(s) évaluée(s) sur ' + scoped.length + '</h3>' + bar +
      '<ul class="ad-legend">' + LEVEL_ORDER.map(l => '<li><i class="ad-' + l + '"></i>' + ctx.esc(A.MASTERY_LABELS[l]) + ' <b>' + counts[l] + '</b></li>').join("") + '</ul>' +
      '<details class="ad-details"><summary>Maîtrise par chapitre</summary>' + [...chapters].map(([name, items]) =>
        '<div class="ad-chapter"><b>' + ctx.esc(name) + '</b>' + items.map(x => '<button type="button" class="ad-row" data-ad-course="' + ctx.esc(x.topic.id) + '"><span>' + ctx.esc(x.topic.title) + '</span>' + chip(ctx, x.mastery.level) + '</button>').join("") + '</div>').join("") +
      '</details></article>';
  }

  function gapsCard(ctx, adaptive, all) {
    const byId = Object.fromEntries(all.map(x => [x.topic.id, x]));
    const fragile = A.priorityGaps(adaptive, ctx.topics).slice(0, 4);
    const errors = A.recurringErrors(adaptive, Date.now());
    let body = "";
    if (fragile.length) {
      body += fragile.map(x => {
        const missing = (x.topic.prerequisites || []).map(id => byId[id]).filter(p => p && !["proficient", "secure"].includes(p.mastery.level));
        return '<div class="ad-gap"><button type="button" class="ad-row" data-ad-course="' + ctx.esc(x.topic.id) + '"><span>' + ctx.esc(x.topic.title) + '</span>' + chip(ctx, "emerging") + '</button><small>' +
          (x.blocks ? '<b>Compétence bloquante :</b> ' + x.blocks + ' notion(s) en dépendent. ' : '') + ctx.esc(A.describeEvidence(x.mastery)) + (missing.length ? ' Prérequis à vérifier : ' + ctx.esc(missing.map(p => p.topic.title).join(", ")) + '.' : '') + '</small></div>';
      }).join("");
    }
    if (errors.length) {
      body += '<h4>Erreurs récurrentes (60 jours)</h4><ul class="ad-errors">' + errors.map(e => '<li><b>' + ctx.esc(A.ERROR_LABELS[e.type]) + '</b> · ' + e.count + ' fois, surtout en ' +
        ctx.esc(byId[Object.entries(e.topics).sort((a, b) => b[1] - a[1])[0][0]]?.topic.title || "") + '</li>').join("") + '</ul>';
    }
    if (!body) body = '<p class="subtle">' + (adaptive.events.length ? "Aucune notion fragile ni erreur répétée repérée dans tes tentatives enregistrées." : "Pas encore de données : évalue quelques exercices ou fais le diagnostic.") + '</p>';
    return '<article class="panel ad-card"><div class="eyebrow">MES LACUNES</div><h3>Ce qui bloque aujourd’hui</h3>' + body + '</article>';
  }

  function progressCard(ctx, adaptive, dueCount) {
    const weeks = A.weeklyResults(adaptive, Date.now(), 8);
    const filled = weeks.filter(w => w.attempts);
    const kept = A.retention(adaptive);
    const date = t => new Date(t).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
    let chart = '<p class="subtle">La courbe apparaîtra après des tentatives sur au moins deux semaines différentes.</p>';
    if (filled.length >= 2) {
      chart = '<p class="subtle">Part des tentatives réussies seul, par période de 7 jours.</p><ol class="ad-weeks">' + weeks.map(w =>
        '<li title="' + ctx.esc("Depuis le " + date(w.start) + " : " + (w.attempts ? w.autonomous + "/" + w.attempts : "aucune tentative")) + '"><span class="ad-week-value">' + (w.attempts ? w.autonomous + "/" + w.attempts : "–") + '</span><span class="ad-week-track"><i style="height:' + (w.rate === null ? 0 : Math.max(3, w.rate * 100)) + '%"></i></span><small>' + ctx.esc(date(w.start)) + '</small></li>').join("") + '</ol>';
    }
    const retentionText = kept.attempts >= 3
      ? '<b>' + percent(kept.rate) + '</b> de réussite autonome après au moins 3 jours (' + kept.autonomous + ' sur ' + kept.attempts + ').'
      : 'Rétention : pas encore assez de tentatives espacées d’au moins 3 jours (' + kept.attempts + ' sur 3 nécessaires).';
    return '<article class="panel ad-card"><div class="eyebrow">MA PROGRESSION DURABLE</div><h3>Est-ce que je retiens ?</h3><p class="ad-retention">' + retentionText + '</p>' + chart +
      '<p class="subtle">' + dueCount + ' révision(s) à faire aujourd’hui.</p></article>';
  }

  function reviewsCard(ctx) {
    const plan = A.reviewPlan(ctx.getReviews(), ctx.topics, Date.now(), 7);
    const list = (items, label) => items.length ? '<h4>' + label + '</h4>' + items.slice(0, 5).map(x =>
      '<button type="button" class="ad-row" data-ad-course="' + ctx.esc(x.topic.id) + '"><span>' + ctx.esc(x.topic.title) + '</span><small>' + ctx.esc(shortDate(x.review.due)) + '</small></button>').join("") +
      (items.length > 5 ? '<p class="subtle">et ' + (items.length - 5) + ' autre(s).</p>' : '') : '';
    return '<article class="panel ad-card" data-ad-card="reviews"><div class="eyebrow">MES RÉVISIONS</div><h3>' + plan.due.length + ' à faire, ' + plan.upcoming.length + ' dans les 7 jours</h3>' +
      (list(plan.due, "À faire maintenant") + list(plan.upcoming, "À venir") || '<p class="subtle">Les révisions se programment après tes premières évaluations.</p>') + '</article>';
  }

  function goalsCard(ctx, adaptive) {
    const goals = adaptive.goals || { topics: [], date: "" };
    const rows = A.goalProgress(adaptive, ctx.topics).map(g => '<div class="ad-goal"><div class="ad-goal-head"><button type="button" class="ad-row" data-ad-course="' + ctx.esc(g.topic.id) + '"><span>' + ctx.esc(g.topic.title) + '</span>' + chip(ctx, g.mastery.level) + '</button>' +
      '<button type="button" class="text-btn" data-ad-goal-remove="' + ctx.esc(g.topic.id) + '" aria-label="' + ctx.esc("Retirer l'objectif " + g.topic.title) + '">Retirer</button></div><small>' + g.done + ' étape(s) acquise(s) sur ' + g.total + ' (prérequis compris).' +
      (g.next ? ' Prochaine : ' + ctx.esc(g.next.title) + '.' : ' Objectif atteint.') + '</small></div>').join("");
    const choices = ctx.topics.filter(t => !goals.topics.includes(t.id)).map(t => '<option value="' + ctx.esc(t.id) + '">' + ctx.esc(t.title + " · " + t.level) + '</option>').join("");
    return '<article class="panel ad-card" data-ad-card="goals"><div class="eyebrow">MES OBJECTIFS</div><h3>Ce que je vise</h3>' + (rows || '<p class="subtle">Choisis une notion à maîtriser : les recommandations suivront son chemin de prérequis.</p>') +
      (goals.topics.length < A.MAX_GOALS ? '<label class="ad-level">Ajouter un objectif<select id="adGoalAdd"><option value="">Choisir une notion…</option>' + choices + '</select></label>' : '') +
      '<label class="ad-level">Échéance (facultative)<input type="date" id="adGoalDate" value="' + ctx.esc(goals.date) + '"></label></article>';
  }

  function nextCard(ctx) {
    const queue = ctx.nextQueue(4);
    return '<article class="panel ad-card" data-ad-card="next"><div class="eyebrow">ENSUITE</div><h3>Ma file de travail</h3>' + (queue.length ? '<ol class="ad-queue">' + queue.map(rec =>
      '<li><button type="button" class="ad-row" data-ad-exercise="' + ctx.esc(rec.exercise.id) + '"><span>' + ctx.esc(rec.topic.title) + '<small>' + ctx.esc(rec.questionType + " · " + rec.exercise.difficulty) + '</small></span><i>→</i></button><details class="ad-details"><summary>Pourquoi ?</summary>' + factorList(ctx, rec) + '</details></li>').join("") + '</ol>'
      : '<p class="subtle">Rien d’autre à proposer aujourd’hui.</p>') + '</article>';
  }

  function renderCockpit(ctx) {
    const host = document.getElementById("adaptiveCockpit");
    const adaptive = ctx.getAdaptive();
    if (!host || !adaptive) return;
    const wasOpen = !!host.querySelector(".ad-details[open]");
    const all = A.overview(adaptive, ctx.topics);
    const scope = new Set(A.scopeForLevel(ctx.topics, adaptive.level));
    const scoped = all.filter(x => scope.has(x.topic.id));
    const header = '<div class="section-heading ad-heading"><div><div class="eyebrow">PARCOURS ADAPTATIF</div><h2>Ton niveau, d’après tes tentatives</h2></div><label class="ad-level">Mon niveau<select id="adLevel"><option value="">Tous les niveaux</option>' +
      A.LEARNER_LEVELS.map(l => '<option' + (adaptive.level === l ? " selected" : "") + '>' + l + '</option>').join("") + '</select></label></div>';
    const cards = adaptive.enabled
      ? '<div class="ad-grid">' + statusCard(ctx, adaptive, scoped) + gapsCard(ctx, adaptive, all) + progressCard(ctx, adaptive, ctx.dueCount()) + nextCard(ctx) + reviewsCard(ctx) + goalsCard(ctx, adaptive) + '</div>'
      : '<p class="panel subtle">Le profil adaptatif est désactivé : tes nouvelles réponses ne sont pas analysées.</p>';
    host.innerHTML = header + cards + '<div class="ad-privacy"><label><input type="checkbox" id="adEnabled"' + (adaptive.enabled ? " checked" : "") + '> Enrichir mon profil avec mes réponses (conservé sur cet appareil)</label>' +
      '<button type="button" class="text-btn" id="adErase">Effacer mon suivi pédagogique</button><small>Niveaux calculés à partir de tes auto-évaluations et des bilans que tu confirmes : ce ne sont pas des notes certifiées.</small></div>';
    if (wasOpen) host.querySelector(".ad-details")?.setAttribute("open", "");
    host.querySelector("#adLevel").onchange = event => ctx.updateAdaptive({ level: event.target.value });
    host.querySelector("#adEnabled").onchange = event => ctx.updateAdaptive({ enabled: event.target.checked });
    host.querySelector("#adErase").onclick = () => {
      if (confirm("Effacer tout ton suivi (tentatives, réussites, diagnostic, bilans Proof, révisions programmées) ? Tes notes, brouillons et sujets sont conservés. Action définitive.")) ctx.eraseAdaptive();
    };
    host.querySelectorAll("[data-ad-course]").forEach(b => b.onclick = () => ctx.openCourse(b.dataset.adCourse));
    host.querySelectorAll("[data-ad-exercise]").forEach(b => b.onclick = () => ctx.openExercise(b.dataset.adExercise));
    const setGoals = patch => ctx.updateAdaptive({ goals: A.sanitizeGoals({ ...adaptive.goals, ...patch }, ctx.topics) });
    const add = host.querySelector("#adGoalAdd");
    if (add) add.onchange = () => { if (add.value) setGoals({ topics: [...(adaptive.goals?.topics || []), add.value] }); };
    const date = host.querySelector("#adGoalDate");
    if (date) date.onchange = () => setGoals({ date: date.value });
    host.querySelectorAll("[data-ad-goal-remove]").forEach(b => b.onclick = () => setGoals({ topics: adaptive.goals.topics.filter(id => id !== b.dataset.adGoalRemove) }));
  }

  // Fiche détaillée d'une compétence.
  function profileDetails(ctx, x) {
    const m = x.mastery, e = m.evidence, review = ctx.getReviews()[x.topic.id];
    if (!e.total && !e.recallCount) return "";
    const errors = Object.entries(e.errorCounts).sort((a, b) => b[1] - a[1]).map(([type, n]) =>
      (A.ERROR_LABELS[type] || type) + " : " + n + (e.recurringErrors.includes(type) ? " (récurrente)" : "")).join(" · ");
    const rows = [
      ["Niveau estimé", m.score === null ? "–" : percent(m.score) + " (indicatif)" + (m.isolatedSuccess ? " · réussite isolée" : "")],
      ["Réussites", e.correct + ", dont " + e.independentCorrect + " seul"],
      ["Erreurs", String(e.failures)],
      ["Types d’erreurs", errors || "aucun signalé"],
      ["Temps médian", e.medianDurationSec === null ? "non mesuré" : duration(e.medianDurationSec) + " sur " + e.timedCount + " exercice(s)"],
      ["Confiance dans l’estimation", A.CONFIDENCE_LABELS[m.confidence]],
      ["Dernier travail", e.lastWorkedAt ? shortDate(e.lastWorkedAt) : "–"],
      ["Stabilité", review?.stability ? "environ " + Math.round(review.stability) + " j" : "pas encore estimée"],
      ["Prochaine révision", review ? shortDate(review.due) : "–"]
    ];
    return '<dl class="ad-profile">' + rows.map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + ctx.esc(v) + '</dd></div>').join("") + '</dl>';
  }

  function renderMasteryList(ctx) {
    const host = document.getElementById("masteryList");
    const adaptive = ctx.getAdaptive();
    if (!host || !adaptive) return;
    host.innerHTML = A.overview(adaptive, ctx.topics).map(x =>
      '<details class="ad-mastery"><summary><span><b>' + ctx.esc(x.topic.title) + '</b><small>' + ctx.esc(x.topic.category) + ' · ' + ctx.esc(x.topic.level) + '</small></span>' + chip(ctx, x.mastery.level) + '</summary><p>' +
      ctx.esc(A.describeEvidence(x.mastery)) + (x.mastery.evidence.recallCount ? " " + x.mastery.evidence.recallCount + " rappel(s) en révision (ils ne comptent pas comme preuve de maîtrise)." : "") +
      '</p>' + profileDetails(ctx, x) + '<p><b>Prochaine étape :</b> ' + ctx.esc(A.nextStep(x.mastery)) + '</p></details>').join("");
  }

  // Après une tentative non réussie seul : l'étudiant qualifie lui-même ce qui a bloqué.
  function askErrorTypes(ctx, host, onSave) {
    if (!host) return;
    host.hidden = false;
    host.innerHTML = '<b>Qu’est-ce qui a bloqué ?</b><small>Facultatif. Sert à repérer tes erreurs récurrentes.</small>' + errorChecks(ctx, "blocker", []) + '<button type="button" class="btn ghost">Enregistrer</button>';
    host.querySelector("button").onclick = () => {
      const types = checkedValues(host, "blocker");
      if (!types.length) { ctx.toast("Coche au moins une cause, ou ignore ce panneau."); return; }
      onSave(types);
      host.innerHTML = '<small>✓ Cause enregistrée dans ton profil.</small>';
    };
  }

  // Résultat d'un examen ou d'une colle, saisi par l'étudiant à partir de la correction.
  function renderResultForm(ctx, hostId, source, activity) {
    const host = document.getElementById(hostId);
    if (!host) return;
    host.hidden = !activity || activity.source === "demo";
    if (host.hidden) { host.innerHTML = ""; return; }
    const options = '<option value="">Choisir une notion…</option>' + ctx.topics.map(t => '<option value="' + ctx.esc(t.id) + '">' + ctx.esc(t.title + " · " + t.level) + '</option>').join("");
    const row = index => '<fieldset class="ad-result-row"><legend>Notion ' + (index + 1) + '</legend><select data-result-topic aria-label="Notion évaluée">' + options + '</select><select data-result-score aria-label="Résultat">' +
      SCORE_OPTIONS.map(([v, l]) => '<option value="' + v + '">' + l + '</option>').join("") + '</select>' + errorChecks(ctx, "result-" + index, []) + '</fieldset>';
    const saved = ctx.getAdaptive().events.filter(e => e.source === source && e.itemId === activity.id);
    host.innerHTML = '<div class="eyebrow">ALIMENTER MON PARCOURS</div><h3>Reporter mon résultat</h3><p class="subtle">Après correction (enseignant, corrigé officiel ou bilan IA), indique honnêtement ton résultat pour chaque notion évaluée.</p>' +
      (saved.length ? '<p class="ad-saved">✓ Déjà enregistré pour ' + saved.length + ' notion(s). Un nouvel envoi sur la même notion remplace le précédent.</p>' : '') +
      '<div data-result-rows>' + row(0) + '</div><div class="ad-result-actions"><button type="button" class="btn ghost" data-result-add>+ Notion</button><button type="button" class="btn primary" data-result-save>Enregistrer le résultat</button></div>';
    const rows = host.querySelector("[data-result-rows]");
    host.querySelector("[data-result-add]").onclick = () => { if (rows.children.length < 6) rows.insertAdjacentHTML("beforeend", row(rows.children.length)); };
    host.querySelector("[data-result-save]").onclick = () => {
      if (!ctx.getAdaptive().enabled) { ctx.toast("Active le profil adaptatif sur la vue d’ensemble pour enregistrer ce résultat."); return; }
      const results = [...rows.children].map((fieldset, index) => ({
        topic: fieldset.querySelector("[data-result-topic]").value,
        score: Number(fieldset.querySelector("[data-result-score]").value),
        errorTags: checkedValues(fieldset, "result-" + index)
      })).filter(r => r.topic);
      if (!results.length) { ctx.toast("Choisis au moins une notion."); return; }
      results.forEach(r => ctx.record({ topic: r.topic, itemId: activity.id, score: r.score, errorTags: r.errorTags, source }, { replace: true }));
      ctx.persist();
      ctx.toast("Résultat enregistré : ton parcours est mis à jour.");
      renderResultForm(ctx, hostId, source, activity);
    };
  }

  const VERDICT_LABELS = { valide: "Démonstration jugée valide", incomplete: "Démonstration jugée incomplète", erronee: "Une erreur a été identifiée", indeterminee: "Analyse non concluante" };

  // Bilan progressif : transcription et première erreur d'abord, indices puis correction à la demande.
  function renderProofReport(ctx, host, review) {
    if (!host || !review) return;
    const when = new Date(review.createdAt).toLocaleString("fr-FR");
    const report = P.parseReport(review.reply);
    if (!report.structured) {
      host.innerHTML = '<div class="eyebrow">DERNIER BILAN MATHEVO PROOF</div><p class="ad-warning">' + ctx.esc(P.assess(report).reason) + '</p><details><summary>Afficher la réponse (elle peut contenir la solution)</summary><div class="proof-report-body">' + ctx.richText(review.reply) + '</div></details><small>' + ctx.esc(when) + '</small>';
      ctx.typeset(host);
      return;
    }
    const verdict = P.assess(report, review.lines?.length), s = report.sections, p = report.profile;
    const lineRows = [...report.lines].sort((a, b) => a.number - b.number).map(l => '<li class="proof-line proof-' + ctx.esc(l.status) + (verdict.usable && verdict.firstError === l.number ? ' proof-first' : '') + '"><div class="proof-line-head"><b>L' + l.number + '</b><span class="proof-line-status">' + ctx.esc(P.STATUS_LABELS[l.status] || l.status) + '</span>' + (P.CRITERIA_LABELS[l.criterion] ? '<span class="proof-line-criterion">' + ctx.esc(P.CRITERIA_LABELS[l.criterion]) + '</span>' : '') + '</div><div class="proof-line-text">' + ctx.richText(review.lines?.[l.number - 1] || "") + '</div>' + (l.justification ? '<div class="proof-line-why">' + ctx.richText(l.justification) + '</div>' : '') + '</li>').join("");
    const block = (title, text) => text ? '<section class="ad-proof-section"><h4>' + title + '</h4><div>' + ctx.richText(text) + '</div></section>' : "";
    const showError = verdict.usable && p.verdict !== "valide" && !!s.EXPLICATION;
    let confirmBox;
    if (review.status === "recorded") confirmBox = '<p class="ad-saved">✓ Bilan ajouté à ton profil.</p>';
    else if (review.status === "rejected") confirmBox = '<p class="subtle">Bilan écarté : il n’a pas modifié ton profil.</p>';
    else if (!verdict.usable) confirmBox = "";
    else confirmBox = '<div class="ad-confirm"><b>Ce bilan te semble-t-il juste ?</b><small>L’IA peut se tromper. Rien n’entre dans ton profil sans ta confirmation.</small>' + (verdict.reason ? '<p class="ad-warning">' + ctx.esc(verdict.reason) + '</p>' : '') +
      (verdict.score < 1 ? errorChecks(ctx, "proof-error", verdict.errorTypes) : '') + '<div><button type="button" class="btn primary" data-proof-accept>Ajouter à mon profil</button><button type="button" class="btn ghost" data-proof-reject>Ce bilan est faux ou douteux</button></div></div>';
    host.innerHTML = '<div class="eyebrow">DERNIER BILAN MATHEVO PROOF · BÊTA</div><h3>' + ctx.esc(verdict.usable ? VERDICT_LABELS[p.verdict] : "Analyse non retenue") + '</h3><p class="subtle">Confiance déclarée par l’IA : ' + ctx.esc(p.confidence) + '. L’application vérifie la cohérence de la réponse, pas la justesse mathématique de l’IA.</p>' +
      (verdict.usable ? "" : '<p class="ad-warning">' + ctx.esc(verdict.reason) + '</p>') +
      '<ol class="proof-lines" aria-label="Analyse ligne par ligne">' + lineRows + '</ol>' +
      (showError ? block("Pourquoi la ligne " + (verdict.usable && verdict.firstError ? verdict.firstError : "signalée") + " pose problème", s.EXPLICATION) : '') +
      block("Rédaction mathématique", s.REDACTION) +
      '<div class="ad-hints" data-proof-hints></div><div class="ad-proof-actions">' + (s.INDICE_1 ? '<button type="button" class="btn ghost" data-proof-hint>Afficher un indice</button>' : '') +
      '<button type="button" class="btn ghost" data-proof-solution>Révéler la correction</button><button type="button" class="btn ghost" data-proof-misread>L’IA a mal lu ma copie</button></div><div data-proof-correction hidden></div>' + confirmBox + '<small>' + ctx.esc(when) + '</small>';
    const hints = [s.INDICE_1, s.INDICE_2].filter(Boolean);
    let shown = 0;
    const hintButton = host.querySelector("[data-proof-hint]");
    if (hintButton) hintButton.onclick = () => {
      const area = host.querySelector("[data-proof-hints]");
      area.insertAdjacentHTML("beforeend", '<div class="hint-box"><b>Indice ' + (shown + 1) + '/' + hints.length + '</b><div>' + ctx.richText(hints[shown]) + '</div></div>');
      shown++;
      hintButton.textContent = "Afficher l’indice suivant";
      hintButton.hidden = shown >= hints.length;
      ctx.markAssisted(review.exerciseId, "hint");
      ctx.typeset(area);
    };
    host.querySelector("[data-proof-solution]").onclick = event => {
      const area = host.querySelector("[data-proof-correction]");
      area.hidden = false;
      area.innerHTML = block("Correction proposée", s.CORRECTION);
      event.target.hidden = true;
      ctx.markAssisted(review.exerciseId, "solution");
      ctx.typeset(area);
    };
    host.querySelector("[data-proof-misread]").onclick = () => ctx.misreadProof(review);
    const accept = host.querySelector("[data-proof-accept]");
    if (accept) accept.onclick = () => {
      if (!ctx.getAdaptive().enabled) { ctx.toast("Le profil adaptatif est désactivé sur la vue d’ensemble."); return; }
      ctx.confirmProof(review, verdict.score, verdict.score < 1 ? checkedValues(host, "proof-error") : []);
      renderProofReport(ctx, host, review);
    };
    const reject = host.querySelector("[data-proof-reject]");
    if (reject) reject.onclick = () => { review.status = "rejected"; ctx.persist(); renderProofReport(ctx, host, review); };
    ctx.typeset(host);
  }

  window.MathEvoAdaptiveUI = Object.freeze({ renderDaily, renderCockpit, renderMasteryList, askErrorTypes, renderResultForm, renderProofReport });
})();
