const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const root = path.resolve(__dirname, "..");
const context = vm.createContext({ window: {}, console });
for (const file of ["data.js", "curriculum.js", "course-revisions.js", "exercise-revisions.js", "content-extra.js"]) {
  vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), context, { filename: file });
}

const topics = context.window.TOPICS || [];
const exercises = context.window.EXERCISES || [];
const flashcards = context.window.FLASHCARDS || [];
const unique = (items, label) => {
  const values = items.map(x => x.id);
  assert.equal(new Set(values).size, values.length, label + " : identifiants dupliqués");
};

assert.ok(topics.length >= 26, "Le catalogue doit contenir au moins 26 notions.");
assert.ok(exercises.length >= 117, "Le catalogue doit contenir au moins 117 exercices.");
assert.ok(flashcards.length >= 64, "Le catalogue doit contenir au moins 64 flashcards.");
unique(topics, "Notions");
unique(exercises, "Exercices");

const topicIds = new Set(topics.map(t => t.id));
for (const t of topics) {
  assert.ok(t.title && t.summary, "Notion sans titre ou résumé : " + t.id);
  assert.ok(t.definitions?.length, "Définitions manquantes : " + t.id);
  assert.ok(t.properties?.length, "Propriétés manquantes : " + t.id);
  assert.ok(t.example, "Exemple manquant : " + t.id);
  assert.ok(t.lessonSections?.length >= 3, "Cours insuffisamment structuré : " + t.id);
  for (const section of t.lessonSections) {
    assert.ok(section.title && section.body && section.body.trim().length >= 80, "Section de cours trop courte ou incomplète : " + t.id);
  }
  assert.ok(t.methods?.length, "Méthodes manquantes : " + t.id);
  assert.ok(t.commonErrors?.length, "Erreurs classiques manquantes : " + t.id);
  assert.ok(t.theorems?.length, "Théorèmes manquants : " + t.id);
  for (const prerequisite of t.prerequisites || []) {
    assert.ok(topicIds.has(prerequisite), "Prérequis inconnu " + prerequisite + " pour " + t.id);
  }
  for (const theorem of t.theorems || []) {
    assert.ok(theorem.title && theorem.statement && theorem.proof, "Théorème incomplet : " + t.id);
  }
}

for (const t of topics) {
  assert.ok(exercises.some(e => e.topic === t.id), "Aucun exercice associé à la notion : " + t.id);
}
assert.ok(exercises.filter(e => e.level === "L2").length >= 5, "Le parcours L2 doit proposer au moins cinq exercices.");
assert.ok(topics.some(t => t.level === "Prépa") && exercises.some(e => topics.find(t => t.id === e.topic)?.level === "Prépa"), "Le parcours approfondissement doit contenir cours et exercices.");

for (const e of exercises) {
  assert.ok(topicIds.has(e.topic), "Exercice sans notion associée : " + e.id);
  assert.ok(e.title && e.question, "Énoncé incomplet : " + e.id);
  assert.ok(e.answer && e.answer.trim(), "Correction manquante : " + e.id);
  assert.ok(e.solutionSteps?.length, "Correction non découpée : " + e.id);
  assert.ok(e.solutionSteps.every(step => typeof step === "string" && step.trim().length > 0), "Étape de correction vide : " + e.id);
  assert.ok(e.hints?.length >= 2, "Moins de deux indices : " + e.id);
}

const htmlFiles = ["app.html", "app-notebook.html", "index.html", "landing.html", "privacy.html", "legal.html"];
for (const file of htmlFiles) {
  const html = fs.readFileSync(path.join(root, file), "utf8");
  for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const ref = match[1];
    if (!ref || ref.startsWith("#") || /^(?:https?:|data:|mailto:|tel:|javascript:)/i.test(ref)) continue;
    const local = decodeURIComponent(ref.split("?")[0].split("#")[0]);
    if (!local) continue;
    assert.ok(fs.existsSync(path.join(root, local)), file + " référence une ressource absente : " + ref);
  }
}

const modules = ["prefs.js", "i18n.js", "settings.js", "app.js", "math-render.js", "videos.js", "course-pages.js", "transitions.js", "lab-loader.js", "tutor-tools.js", "skills.js", "skills-ui.js"];
const appScript = modules.map(name => fs.readFileSync(path.join(root, name), "utf8")).join("\n");
assert.ok(appScript.includes("async function sendChat(){"), "Le tuteur doit conserver son gestionnaire de requête asynchrone.");
assert.ok(appScript.includes("function openTutorWithContext(message,context=null){"), "Les cours et exercices doivent pouvoir ouvrir le tuteur contextuel.");
assert.ok(appScript.includes('$$("#tutorModes .mode").forEach'), "Le changement de mode du tuteur doit cibler tous les boutons.");
assert.ok(appScript.includes("function scheduleCardReview(card,quality){") && appScript.includes("state.cardReviews[key]="), "Chaque flashcard doit conserver son propre calendrier de révision.");
assert.ok(appScript.includes('go("home",{history:false});typeset(document.body);'), "L'application doit s'ouvrir sur la vue d'ensemble.");
assert.ok(appScript.includes('listHost.hidden=!!activeTopic') && appScript.includes('course-detail-open'), "La fiche d'un cours doit s'afficher seule après sélection.");
assert.ok(appScript.includes('id="courseBackList"'), "La fiche de cours doit proposer un retour à la liste.");
assert.ok(appScript.includes('<b>Correction rédigée</b>'), "Les corrections doivent être présentées sans étiquettes Étape 1, Étape 2, etc.");
assert.ok(!appScript.includes('<b>Étape ${i+1}</b>'), "Le rendu des corrections ne doit plus générer de numérotation par étapes.");
assert.ok(appScript.includes('$("#courseDetail [data-course-anchor]").forEach'), "Le sommaire des cours doit utiliser une sélection multiple.");
assert.ok(appScript.includes('typeset($("#courseDetail"))'), "Les formules LaTeX des fiches cours doivent être composées.");

// Garde-fous : sélection multiple écrite avec $() et fonctions redéclarées (la dernière écrase la première).
const scripts = [...modules, "account.js", "store.js", "adaptive-ui.js", "lab/math.js", "lab/plot.js", "lab/shell.js", "lab/analysis.js", "lab/algebra.js"];
for (const name of scripts) {
  const source = fs.readFileSync(path.join(root, name), "utf8");
  assert.ok(!/(^|[^$])\$\((?:"[^"]*"|'[^']*')\)\.forEach/.test(source), name + " : utiliser $$() pour parcourir plusieurs éléments.");
  const declared = [...source.matchAll(/^(?:async )?function ([A-Za-z0-9_]+)\(/gm)].map(m => m[1]);
  assert.deepEqual(declared.filter((n, i) => declared.indexOf(n) !== i), [], name + " : fonctions déclarées deux fois.");
}
// Les copies supprimées ne doivent pas réapparaître.
for (const copy of ["app-notebook-tools.js", "style-notebook-tools.css", "ai-config.js", "supabase-schema.sql"]) {
  assert.ok(!fs.existsSync(path.join(root, copy)), copy + " : fichier en double ou inutilisé.");
}
const appHtml = fs.readFileSync(path.join(root, "app.html"), "utf8");
const order = ["adaptive-engine/params.js", "adaptive-engine/graph.js", "adaptive-engine/engine.js", "adaptive-engine/mathevo-adapter.js", "adaptive-engine/proof.js", "adaptive-ui.js", "store.js", "lab/math.js", "tutor.js", "tutor-tools.js", "skills.js", "skills-ui.js", "math-render.js", "videos.js", "lab-loader.js", "app.js", "account.js"].map(name => appHtml.indexOf('src="' + name + "?"));
assert.ok(order.every((at, i) => at > 0 && (i === 0 || at > order[i - 1])), "app.html : scripts absents ou mal ordonnés.");
const ids = [...appHtml.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], "app.html : identifiants dupliqués.");
// Chaque fichier préchargé hors ligne existe et correspond à la version demandée par la page.
const core = JSON.parse(fs.readFileSync(path.join(root, "sw.js"), "utf8").match(/const CORE = (\[[^\]]*\]);/)[1]);
for (const entry of core) {
  const local = entry.replace(/^\.\//, "").split("?")[0];
  if (local) assert.ok(fs.existsSync(path.join(root, local)), "sw.js : ressource absente " + entry);
  if (entry.includes("?") && !local.startsWith("lab/")) assert.ok([appHtml, fs.readFileSync(path.join(root, "index.html"), "utf8")].some(page => page.includes('"' + entry.replace(/^\.\//, "") + '"')), "sw.js : version différente des pages " + entry);
}

// Chaque renvoi d'une section vers un théorème existe ; les cas corrigés restent affichés au bon endroit.
for (const t of topics) for (const section of t.lessonSections || []) {
  if (section.theorem !== undefined) assert.ok(t.theorems?.[section.theorem], t.id + " : renvoi vers un théorème inexistant (" + section.title + ")");
}
const shown = (id, sectionStart) => { const t = topics.find(x => x.id === id); return t.theorems[t.lessonSections.find(s => s.title.startsWith(sectionStart)).theorem]?.title; };
assert.equal(shown("continuity", "Le théorème des valeurs intermédiaires"), "Théorème des valeurs intermédiaires");
assert.equal(shown("continuity", "Sur un segment"), "Théorème des bornes atteintes");
assert.equal(shown("integrals", "Primitives"), "Théorème fondamental de l'analyse");
assert.equal(shown("taylor", "Formule de Taylor-Young"), "Formule de Taylor-Young en 0");

// Démonstrations en étapes titrées, formules équilibrées, contre-exemples présents.
for (const t of topics) {
  assert.ok(t.counterExamples?.length, "Contre-exemple manquant : " + t.id);
  for (const theorem of t.theorems) {
    const steps = theorem.proof.split(/\n\s*\n/);
    assert.ok(steps.length >= 2 && steps.every(step => /^\*\*[^*]+\.\*\*/.test(step)), "Démonstration sans étapes titrées : " + t.id + " / " + theorem.title);
    assert.ok(steps.every(step => (step.match(/\$/g) || []).length % 2 === 0), "Formule non fermée : " + t.id + " / " + theorem.title);
  }
}

// L'offre ne doit pas vendre une fonction désactivée.
const config = fs.readFileSync(path.join(root, "config.js"), "utf8");
if (/progressSyncEnabled:false/.test(config)) {
  for (const file of ["app.html", "index.html"]) {
    const offers = fs.readFileSync(path.join(root, file), "utf8").match(/<article[^>]*(premium|featured)[^>]*>[\s\S]*?<\/article>/g) || [];
    assert.ok(offers.length, file + " : offre Premium introuvable");
    for (const offer of offers) assert.ok(!/synchronisation/i.test(offer), file + " : l'offre Premium promet la synchronisation, qui est désactivée.");
  }
}

// Diagnostic ciblé : chaque chapitre, étape, cours et expérience cités existent.
const skills = require(path.join(root, "skills.js"));
const questionIds = [];
for (const [chapter, steps] of Object.entries(skills.CHAPTERS)) {
  assert.ok(topicIds.has(chapter), "Diagnostic sur une notion inconnue : " + chapter);
  for (const step of steps) {
    assert.ok(step.title && step.remedy && step.questions.length >= 2, chapter + " : étape incomplète " + step.id);
    for (const q of step.questions) {
      questionIds.push(q.id);
      assert.equal(q.choices.filter(c => c.correct).length, 1, q.id + " : une seule bonne réponse");
      assert.equal(new Set(q.choices.map(c => c.text)).size, q.choices.length, q.id + " : réponses en double");
      for (const c of q.choices) assert.ok(c.note && (c.correct || ["calcul", "raisonnement", "cours", "definition", "hypothese", "rigueur"].includes(c.error)), q.id + " : explication ou type d'erreur manquant");
    }
  }
}
assert.equal(new Set(questionIds).size, questionIds.length, "Identifiants de questions en double");

// Labo : identifiants uniques, fiches complètes, et chaque lien depuis un cours mène à une expérience.
const labContext = vm.createContext({ console });
for (const name of ["math", "plot", "shell", "analysis", "algebra"]) vm.runInContext(fs.readFileSync(path.join(root, "lab", name + ".js"), "utf8"), labContext, { filename: name });
const experiences = labContext.MathEvoLab.experiences;
unique(experiences, "Expériences du labo");
assert.ok(experiences.length >= 25, "Le labo doit proposer au moins 25 expériences.");
for (const e of experiences) assert.ok(e.title && e.desc && e.question && e.insight && e.chapter && e.controls.length && e.draw && e.info, "Fiche d'expérience incomplète : " + e.id);
const links = appScript.match(/const visualByTopic=(\{[^}]*\});/)[1];
for (const [topicId, experienceId] of Object.entries(vm.runInContext("(" + links + ")", labContext))) {
  assert.ok(topicIds.has(topicId) && experiences.some(e => e.id === experienceId), "Lien cours → labo invalide : " + topicId + " → " + experienceId);
}
const loaderVersion = fs.readFileSync(path.join(root, "lab-loader.js"), "utf8").match(/const VERSION="([\w-]+)"/)[1];
for (const name of ["math", "plot", "shell", "analysis", "algebra"]) assert.ok(core.includes("./lab/" + name + ".js?v=" + loaderVersion), "sw.js : version du labo différente du chargeur (" + name + ")");

const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.webmanifest"), "utf8"));
assert.equal(manifest.start_url, "./app.html", "La PWA doit ouvrir directement l'espace de travail.");
assert.ok(fs.existsSync(path.join(root, manifest.start_url.replace(/^\.\//, ""))), "URL de démarrage PWA absente.");

// Chaque vidéo existe, est visible dans le labo, et chaque lien depuis un cours ou une expérience est valide.
const videos = require(path.join(root, "videos.js"));
for (const key of Object.keys(videos.VIDEOS)) {
  assert.ok(fs.existsSync(path.join(root, videos.src(key))), "Vidéo Manim manquante : " + videos.src(key));
  assert.ok(experiences.some(e => e.video === key), "Vidéo absente du labo : " + key);
}
for (const e of experiences) if (e.video) assert.ok(videos.VIDEOS[e.video], "Vidéo inconnue dans le labo : " + e.video);
for (const [topicId, key] of Object.entries(videos.BY_TOPIC)) assert.ok(topicIds.has(topicId) && videos.VIDEOS[key], "Lien cours → vidéo invalide : " + topicId);
assert.ok(!appHtml.includes("view-animations") && !appHtml.includes('data-view="animations"'), "L'ancienne page Animations ne doit pas réapparaître.");

console.log("Mathevo quality gate: OK");
console.log(topics.length + " notions · " + exercises.length + " exercices · " + flashcards.length + " flashcards");
console.log("Cours structurés, prérequis, corrections, ressources locales et manifeste PWA vérifiés.");
